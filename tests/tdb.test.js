'use strict';
/* Suite automatisée KVES Stat (données et phrases secrètes 100 % synthétiques ; n'accède jamais à stats-data).
   Couvre les calculs de tdb.js, KS-1 à KS-4, et les scénarios synthétiques de chiffrement/déchiffrement. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const pw = require(process.env.PLAYWRIGHT_PATH || 'playwright');

const ROOT = path.join(__dirname, '..');
const MIME = {
  '.html': 'text/html;charset=utf-8',
  '.js': 'text/javascript;charset=utf-8',
  '.css': 'text/css;charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json'
};

let ok = 0, ko = 0;
function T(name, cond, extra) {
  if (cond) { ok++; console.log('OK  ' + name); }
  else { ko++; console.error('FAIL ' + name + (extra !== undefined ? ' -> ' + JSON.stringify(extra) : '')); }
}

function encryptStats(obj, passphrase) {
  const iter = 600000;
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(passphrase, salt, iter, 32, 'sha256');
  const ci = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([ci.update(JSON.stringify(obj), 'utf8'), ci.final(), ci.getAuthTag()]);
  return { v: 1, kdf: 'PBKDF2-SHA256', iter, salt: salt.toString('base64'), iv: iv.toString('base64'), ct: ct.toString('base64') };
}

function day(offset) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}

function makeFixture({ todayAuto = 10, todayCm = 10, todayCross = 5, crossHasRefs7 = true } = {}) {
  const d0 = day(0), d20 = day(20);
  const cross = {
    path: 'auto-manag-vers-coach-mass', path_id: 3, event: true, count: todayCross,
    stats: [{ day: d0, daily: todayCross, hourly: [] }],
    refs30: [{ name: 'tiktok-demo', count: todayCross }],
    refs90: [{ name: 'tiktok-demo', count: todayCross }],
    refs: [{ name: 'tiktok-demo', count: todayCross }]
  };
  if (crossHasRefs7) cross.refs7 = [{ name: 'tiktok-demo', count: todayCross }];

  return {
    updated: new Date().toISOString(),
    from: day(90) + 'T00:00:00Z',
    total: todayAuto + todayCm,
    hits: [
      {
        path: '/KVES-Auto-Manag-Vitrine/', path_id: 1, event: false, count: todayAuto,
        stats: [{ day: d0, daily: todayAuto, hourly: Array(24).fill(0).map((_, i) => i === 18 ? todayAuto : 0) }],
        refs7: [{ name: 'tiktok-demo', count: 12 }, { name: 'test-essai', count: 8 }, { name: 'kves-coach-mass-vitrine', count: 4 }],
        refs30: [{ name: 'tiktok-demo', count: 12 }, { name: 'test-essai', count: 8 }],
        refs90: [{ name: 'tiktok-demo', count: 12 }, { name: 'test-essai', count: 8 }],
        refs: [{ name: 'tiktok-demo', count: 12 }, { name: 'test-essai', count: 8 }],
        lists: { locations: [{ id: 'MA', name: 'Morocco', count: todayAuto }], sizes: [{ id: 'phone', name: 'Phone', count: todayAuto }] }
      },
      {
        path: '/KVES-Coach-Mass-Vitrine/', path_id: 2, event: false, count: todayCm,
        stats: [{ day: d0, daily: todayCm, hourly: Array(24).fill(0).map((_, i) => i === 19 ? todayCm : 0) }],
        refs7: [{ name: 'instagram', count: 10 }, { name: 'tiktok-demo', count: 10 }],
        refs30: [{ name: 'instagram', count: 10 }, { name: 'tiktok-demo', count: 10 }],
        refs90: [{ name: 'instagram', count: 10 }, { name: 'tiktok-demo', count: 10 }],
        refs: [{ name: 'instagram', count: 10 }, { name: 'tiktok-demo', count: 10 }],
        lists: { locations: [{ id: 'MA', name: 'Morocco', count: todayCm }], sizes: [{ id: 'phone', name: 'Phone', count: todayCm }] }
      },
      cross,
      // Contact ancien (20 j) sans refs7 : ne doit PAS apparaître en vue 7 j
      {
        path: 'auto-manag-whatsapp', path_id: 4, event: true, count: 4,
        stats: [{ day: d20, daily: 4, hourly: [] }],
        refs90: [{ name: 'tiktok-demo', count: 4 }],
        refs: [{ name: 'tiktok-demo', count: 4 }]
      },
      // Vidéo ancienne sans refs7 : ne doit PAS apparaître en vue 7 j
      {
        path: 'auto-manag-appli', path_id: 5, event: true, count: 6,
        stats: [{ day: d20, daily: 6, hourly: [] }],
        refs90: [{ name: 'youtube-ancienne-video', count: 6 }],
        refs: [{ name: 'youtube-ancienne-video', count: 6 }]
      }
    ]
  };
}

(async () => {
  const TEST_PW = 'kves-synthetique-test-2026!';
  const OTHER_PW = 'autre-phrase-synthetique-999!';
  const d0 = day(0);
  const f1 = makeFixture({ todayAuto: 10, todayCm: 10, todayCross: 5, crossHasRefs7: true });
  const fMissingCross = makeFixture({ todayAuto: 10, todayCm: 10, todayCross: 5, crossHasRefs7: false });
  const fUpdated = makeFixture({ todayAuto: 30, todayCm: 20, todayCross: 5, crossHasRefs7: true });

  const enc1 = encryptStats(f1, TEST_PW);
  const encMissingCross = encryptStats(fMissingCross, TEST_PW);
  const encRotated = encryptStats(fUpdated, OTHER_PW);
  const encFresh = encryptStats(fUpdated, TEST_PW);

  let mode = 'enc1';
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    if (u === '/data.json') {
      if (mode === 'error') { res.writeHead(500); return res.end('err'); }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      if (mode === 'plain') return res.end(JSON.stringify(fUpdated));
      if (mode === 'rotated') return res.end(JSON.stringify(encRotated));
      if (mode === 'fresh') return res.end(JSON.stringify(encFresh));
      if (mode === 'missingCross') return res.end(JSON.stringify(encMissingCross));
      return res.end(JSON.stringify(enc1));
    }
    if (u === '/objectifs.json') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ visites_par_mois: 100, contacts_par_mois: 10 }));
    }
    const fp = path.join(ROOT, u === '/' ? 'tableau-de-bord.html' : path.normalize(u));
    if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(fp).pipe(res);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + srv.address().port + '/tableau-de-bord.html';

  const br = await pw.chromium.launch();
  const errs = [];
  try {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', acceptDownloads: true });
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errs.push(e.message));
    // Bloquer tout accès externe (jamais stats-data/data.json réel)
    await pg.route('https://raw.githubusercontent.com/**', r => r.abort());
    await pg.goto(url, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('#verrou:not([hidden])');

    // Chiffrement : mauvaise phrase refusée
    await pg.fill('#vpw', 'mauvaise-phrase-test');
    await pg.click('#verrou button[type="submit"]');
    await pg.waitForFunction(() => /incorrecte/i.test(document.querySelector('#vmsg').textContent));
    T('chiffrement : mauvaise phrase refusée', /incorrecte/i.test(await pg.textContent('#vmsg')));

    // Chiffrement : bonne phrase ouvre le tableau sans stocker en localStorage
    await pg.fill('#vpw', TEST_PW);
    await pg.click('#verrou button[type="submit"]');
    await pg.waitForSelector('#onglets:not([hidden])');
    T('chiffrement : phrase valide ouvre le tableau, localStorage propre', await pg.evaluate(() => !localStorage.getItem('kves-stats-pw')));

    // KS-2 : pied de page exact + ?ref=test exclu des sources mais compté dans les totaux journaliers
    const ks2 = await pg.evaluate(() => ({
      footer: document.querySelector('footer p')?.textContent || '',
      heroDesc: document.querySelector('#hero .hero-desc')?.textContent || ''
    }));
    T('KS-2 : pied de page précise les vues filtrées et non filtrées',
      /exclus des tableaux par source, contacts par canal et vidéos/.test(ks2.footer) &&
      /restent comptés dans les totaux journaliers/.test(ks2.footer), ks2.footer);
    T('KS-4 : hero affiche total net dédupliqué 15 (10 + 10 - 5)', /15\s+visite/.test(ks2.heroDesc), ks2.heroDesc);

    // KS-4 : tableau quotidien (brut vs Total net)
    await pg.click('#jours details summary');
    const dailyTbl = await pg.evaluate(() => ({
      headers: [...document.querySelectorAll('#jours thead th')].map(th => th.textContent.trim()),
      firstRow: [...document.querySelectorAll('#jours tbody tr:first-child td')].map(td => td.textContent.trim()),
      note: document.querySelector('#jours details p.note')?.textContent || ''
    }));
    T('KS-4 : tableau quotidien contient colonnes (brut) et Total net = 15',
      dailyTbl.headers.includes('Auto-Manag (brut)') && dailyTbl.headers.includes('Coach-Mass (brut)') &&
      dailyTbl.headers.includes('Total net') && dailyTbl.firstRow[0] === '10' &&
      dailyTbl.firstRow[1] === '10' && dailyTbl.firstRow[2] === '15' && /bruts.*Total net/.test(dailyTbl.note), dailyTbl);

    // KS-1 + KS-4 sur onglet Provenance en vue 7 j (refs7 présent sur cross, absent sur whatsapp)
    await pg.selectOption('#sel-range', '7');
    await pg.click('#tab-provenance');
    await pg.waitForSelector('#sources:not([hidden])');
    const prov7 = await pg.evaluate(() => ({
      text: document.querySelector('#sources').innerText,
      rows: [...document.querySelectorAll('#sources tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ').trim()),
      cmpRows: [...document.querySelectorAll('#compare tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ').trim()),
      cmpNote: document.querySelector('#compare .note')?.textContent || ''
    }));
    T('KS-1 : vue 7 j sans repli 90 j sur contacts par canal (TikTok 17 0, pas 4)',
      prov7.rows.some(r => r === 'TikTok 17 0') && /données par canal incomplètes/.test(prov7.text) &&
      /90 jours ne sont pas mélangées/.test(prov7.text), prov7);
    T('KS-2 : ?ref=test-essai absent des sources', !/test-essai|test/i.test(prov7.rows.join(' ')), prov7.rows);
    T('KS-4 : compareCarte distingue brut (10 / 10) et total net dédupliqué (15)',
      prov7.cmpRows.some(r => r === 'Visites (brut) 10 10') && /total net dédupliqué de 15/.test(prov7.cmpNote) &&
      /somme brute : 20/.test(prov7.cmpNote), prov7);

    // KS-1 sur onglet Vidéos en vue 7 j : aucune vidéo ancienne de 90 j
    await pg.click('#tab-videos');
    const vid7 = await pg.textContent('#videos');
    T('KS-1 : vue 7 j vidéos exclut refs90 anciennes et signale les données incomplètes',
      !/ancienne video/i.test(vid7) && /90 jours ne sont pas mélangées/.test(vid7), vid7);

    // Vérifier vue 90 j : les 4 contacts anciens réapparaissent correctement
    await pg.selectOption('#sel-range', '90');
    await pg.click('#tab-provenance');
    const prov90 = await pg.evaluate(() => [...document.querySelectorAll('#sources tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ').trim()));
    T('KS-1 : vue 90 j affiche bien les 4 contacts TikTok', prov90.some(r => r === 'TikTok 17 4'), prov90);
    await pg.selectOption('#sel-range', '7');

    // KS-4 : Export CSV (brut vs Total net)
    await pg.click('#tab-outils');
    const [dl] = await Promise.all([
      pg.waitForEvent('download'),
      pg.click('button.reglage-btn:has-text("Excel")')
    ]);
    const csvLines = fs.readFileSync(await dl.path(), 'utf8').replace(/^\ufeff/, '').trim().split(/\r?\n/);
    T('KS-4 : CSV contient Auto-Manag (brut);Coach-Mass (brut);Total net et ligne 10;10;15',
      csvLines[0] === 'Jour;Auto-Manag (brut);Coach-Mass (brut);Total net;Contacts;Vers application' &&
      csvLines[1] === `${d0};10;10;15;0;0`, csvLines.slice(0, 2));

    // Revenir sur Résumé pour KS-3
    await pg.click('#tab-resume');

    // KS-3a : erreur réseau -> bandeau visible, .vieux actif, anciennes données conservées
    mode = 'error';
    await pg.click('#actu');
    await pg.waitForFunction(() => !document.querySelector('#actu-msg').hidden && /réseau/i.test(document.querySelector('#actu-msg').textContent));
    T('KS-3 : erreur réseau signalée clairement et chiffres conservés',
      (await pg.$eval('#actu', b => b.classList.contains('vieux'))) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    // KS-3b : payload non chiffré refusé tant que verrouillé
    mode = 'plain';
    await pg.click('#actu');
    await pg.waitForFunction(() => /pas chiffré/i.test(document.querySelector('#actu-msg').textContent));
    T('KS-3 : fichier non chiffré refusé en parcours verrouillé (anciennes données gardées)',
      (await pg.$eval('#actu', b => b.classList.contains('vieux'))) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    // KS-3c : échec déchiffrement (phrase changée) -> alerte sans divulgation de secret
    mode = 'rotated';
    await pg.click('#actu');
    await pg.waitForFunction(() => /Échec du déchiffrement/i.test(document.querySelector('#actu-msg').textContent));
    const msgRot = await pg.textContent('#actu-msg');
    T('KS-3 : échec de déchiffrement signalé sans exposer de phrase secrète',
      !msgRot.includes(TEST_PW) && !msgRot.includes(OTHER_PW) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')), msgRot);

    // KS-3d : reprise valide chiffrée -> message effacé et chiffres mis à jour (30 + 20 - 5 = 45)
    mode = 'fresh';
    await pg.click('#actu');
    await pg.waitForFunction(() => document.querySelector('#actu-msg').hidden && /45\s+visite/.test(document.querySelector('#hero .hero-desc').textContent));
    T('KS-3 : reprise chiffrée valide efface l’alerte et actualise à 45 visites nettes', true);

    // KS-1 cas refs7 absent sur l'événement de passage inter-vitrine
    mode = 'missingCross';
    await ctx.close();
    const ctx2 = await br.newContext({ viewport: { width: 1280, height: 900 } });
    const pg2 = await ctx2.newPage();
    pg2.on('pageerror', e => errs.push(e.message));
    await pg2.route('https://raw.githubusercontent.com/**', r => r.abort());
    await pg2.goto(url, { waitUntil: 'domcontentloaded' });
    await pg2.waitForSelector('#verrou:not([hidden])');
    await pg2.fill('#vpw', TEST_PW);
    await pg2.click('#verrou button[type="submit"]');
    await pg2.waitForSelector('#onglets:not([hidden])');
    await pg2.selectOption('#sel-range', '7');
    await pg2.click('#tab-provenance');
    const missTxt = await pg2.textContent('#sources');
    T('KS-1 : refs7 absent sur passage inter-vitrine signale données incomplètes sans soustraction 90 j',
      /données par canal incomplètes/.test(missTxt) && /90 jours ne sont pas mélangées/.test(missTxt));
    T('ergonomie : aucun débordement horizontal sur PC 1280×900', await pg2.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await ctx2.close();

    T('aucune erreur JS', errs.length === 0, errs);
  } finally {
    await br.close();
    srv.close();
  }
  console.log(ok + ' OK, ' + ko + ' échec(s)');
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
