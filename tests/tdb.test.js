'use strict';
/* Suite automatisée KVES Stat (données et phrases secrètes 100 % synthétiques ; n'accède jamais à stats-data).
   Couvre les calculs de tdb.js, KS-1 à KS-4, les scénarios synthétiques de chiffrement/déchiffrement
   et tous les cas de repli source principale / copie locale (KS-3) et pied de page (KS-2). */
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

function makeFixture({ todayAuto = 10, todayCm = 10, todayCross = 5, crossHasRefs7 = true, updatedOffsetMs = 0 } = {}) {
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
    updated: new Date(Date.now() + updatedOffsetMs).toISOString(),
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
      {
        path: 'auto-manag-whatsapp', path_id: 4, event: true, count: 4,
        stats: [{ day: d20, daily: 4, hourly: [] }],
        refs90: [{ name: 'tiktok-demo', count: 4 }],
        refs: [{ name: 'tiktok-demo', count: 4 }]
      },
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
  const f1 = makeFixture({ todayAuto: 10, todayCm: 10, todayCross: 5, crossHasRefs7: true, updatedOffsetMs: -60000 });
  const fOlder = makeFixture({ todayAuto: 4, todayCm: 3, todayCross: 0, crossHasRefs7: true, updatedOffsetMs: -864e5 * 5 });
  const fMissingCross = makeFixture({ todayAuto: 10, todayCm: 10, todayCross: 5, crossHasRefs7: false, updatedOffsetMs: -60000 });
  const fNewer = makeFixture({ todayAuto: 30, todayCm: 20, todayCross: 5, crossHasRefs7: true, updatedOffsetMs: 60000 });
  const fIncomplete = { updated: new Date(Date.now() + 120000).toISOString() }; // hits manquant
  const fInvalidUpdated = makeFixture({ todayAuto: 70, todayCm: 30, todayCross: 0, crossHasRefs7: true });
  fInvalidUpdated.updated = '2026-02-30T12:00:00Z';
  const fConflict = makeFixture({ todayAuto: 80, todayCm: 20, todayCross: 5, crossHasRefs7: true });
  fConflict.updated = f1.updated; // même timestamp, contenus différents
  const fSameReordered = { hits: f1.hits.map(x => ({ ...x })), total: f1.total, from: f1.from, updated: f1.updated };
  const fInvalidDays = makeFixture({ todayAuto: 11, todayCm: 10, todayCross: 5, crossHasRefs7: true, updatedOffsetMs: 30000 });
  fInvalidDays.hits[0].stats.push(
    { day: '2026-02-30', daily: 500, hourly: [] },
    { day: 'pas-une-date', daily: 400, hourly: [] },
    { day: '2026-13-01', daily: 300, hourly: [] },
    { day: '', daily: 200, hourly: [] },
    { day: null, daily: 100, hourly: [] }
  );
  fInvalidDays.hits[3].stats.push({ day: '2026-02-30', daily: 99, hourly: [] });

  const enc1 = encryptStats(f1, TEST_PW);
  const encOlderSame = encryptStats(fOlder, TEST_PW);
  const encOlderOther = encryptStats(fOlder, OTHER_PW);
  const encMissingCross = encryptStats(fMissingCross, TEST_PW);
  const encRotated = encryptStats(fNewer, OTHER_PW);
  const encNewer = encryptStats(fNewer, TEST_PW);
  const encIncomplete = encryptStats(fIncomplete, TEST_PW);
  const encInvalidUpdated = encryptStats(fInvalidUpdated, TEST_PW);
  const encConflict = encryptStats(fConflict, TEST_PW);
  const encSameReordered = encryptStats(fSameReordered, TEST_PW);
  const encInvalidDays = encryptStats(fInvalidDays, TEST_PW);
  const encSaltChanged = { ...enc1, salt: crypto.randomBytes(16).toString('base64') };
  const encIvChanged = { ...enc1, iv: crypto.randomBytes(12).toString('base64') };
  const encIterChanged = { ...enc1, iter: 600001 };

  let primaryMode = 'ok-enc1';
  let localMode = 'none';

  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    if (u === '/data.json') {
      if (localMode === 'none') { res.writeHead(404); return res.end('not found'); }
      if (localMode === 'error') { res.writeHead(500); return res.end('err'); }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      if (localMode === 'older-same') return res.end(JSON.stringify(encOlderSame));
      if (localMode === 'older-other') return res.end(JSON.stringify(encOlderOther));
      if (localMode === 'conflict') return res.end(JSON.stringify(encConflict));
      if (localMode === 'iter-changed') return res.end(JSON.stringify(encIterChanged));
      if (localMode === 'newer') return res.end(JSON.stringify(encNewer));
      if (localMode === 'plain') return res.end(JSON.stringify(fNewer));
      if (localMode === 'incomplete') return res.end(JSON.stringify(encIncomplete));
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
    // Intercepter la source principale (aucun accès réel à stats-data/data.json)
    await pg.route('https://raw.githubusercontent.com/**', r => {
      if (primaryMode === '503') return r.fulfill({ status: 503, body: 'unavailable' });
      const bodyMap = {
        'ok-enc1': enc1,
        'ok-saltChanged': encSaltChanged,
        'ok-ivChanged': encIvChanged,
        'ok-iterChanged': encIterChanged,
        'ok-plain': fNewer,
        'ok-rotated': encRotated,
        'ok-incomplete': encIncomplete,
        'ok-invalidUpdated': encInvalidUpdated,
        'ok-conflict': encConflict,
        'ok-sameReordered': encSameReordered,
        'ok-invalidDays': encInvalidDays,
        'ok-newer': encNewer,
        'ok-missingCross': encMissingCross
      };
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(bodyMap[primaryMode] || enc1) });
    });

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

    // KS-2 : pied de page complet et exact
    const ks2 = await pg.evaluate(() => ({
      footer: document.querySelector('footer p')?.textContent || '',
      heroDesc: document.querySelector('#hero .hero-desc')?.textContent || ''
    }));
    T('KS-2 : pied de page cite les vues filtrées et non filtrées (dont meilleur moment, pays et appareils)',
      /exclus des tableaux par source, contacts par canal et vidéos/.test(ks2.footer) &&
      /totaux journaliers, courbes, comparaisons, objectifs/.test(ks2.footer) &&
      /Le meilleur moment pour publier/.test(ks2.footer) &&
      /Pays et appareils/.test(ks2.footer), ks2.footer);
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

    // KS-1 + KS-4 sur onglet Provenance en vue 7 j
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
      prov7.cmpRows.some(r => r === 'Visites (brut) 10 10') && /total sans compter deux fois la même personne : 15/.test(prov7.cmpNote) &&
      /somme brute : 20/.test(prov7.cmpNote), prov7);

    // KS-1 sur onglet Vidéos en vue 7 j
    await pg.click('#tab-videos');
    const vid7 = await pg.textContent('#videos');
    T('KS-1 : vue 7 j vidéos exclut refs90 anciennes et signale les données incomplètes',
      !/ancienne video/i.test(vid7) && /90 jours ne sont pas mélangées/.test(vid7), vid7);

    // Vue 90 j : les 4 contacts anciens réapparaissent correctement
    await pg.selectOption('#sel-range', '90');
    await pg.click('#tab-provenance');
    const prov90 = await pg.evaluate(() => [...document.querySelectorAll('#sources tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ').trim()));
    T('KS-1 : vue 90 j affiche bien les 4 contacts TikTok', prov90.some(r => r === 'TikTok 17 4'), prov90);
    await pg.selectOption('#sel-range', '7');

    // KS-4 : Export CSV
    await pg.click('#tab-outils');
    const [dl] = await Promise.all([
      pg.waitForEvent('download'),
      pg.click('button.reglage-btn:has-text("Excel")')
    ]);
    const csvLines = fs.readFileSync(await dl.path(), 'utf8').replace(/^\ufeff/, '').trim().split(/\r?\n/);
    T('KS-4 : CSV contient Auto-Manag (brut);Coach-Mass (brut);Total net et ligne 10;10;15',
      csvLines[0] === 'Jour;Auto-Manag (brut);Coach-Mass (brut);Total net;Contacts;Vers l’application' &&
      csvLines[1] === `${d0};10;10;15;0;0`, csvLines.slice(0, 2));

    // Revenir sur Résumé pour la matrice complète KS-3
    await pg.click('#tab-resume');

    // KS-3 (1) : source principale 503 + SANS copie locale -> erreur réseau, chiffres conservés
    primaryMode = '503'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => !document.querySelector('#actu-msg').hidden && /erreur réseau/i.test(document.querySelector('#actu-msg').textContent));
    T('KS-3 : principale 503 sans copie locale -> erreur réseau et 15 visites conservées',
      (await pg.$eval('#actu', b => b.classList.contains('vieux'))) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    // KS-3 (2) : source principale 503 + copie locale plus ANCIENNE (même phrase) -> ignorée, 15 visites conservées
    primaryMode = '503'; localMode = 'older-same';
    await pg.click('#actu');
    await pg.waitForFunction(() => /copie locale plus ancienne ignorée/i.test(document.querySelector('#actu-msg').textContent));
    T('KS-3 : principale 503 + copie locale ancienne (même phrase) -> chiffres récents (15) conservés et alerte explicite',
      (await pg.$eval('#actu', b => b.classList.contains('vieux'))) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    // KS-3 (3) : source principale 503 + copie locale plus ANCIENNE (autre phrase) -> erreur réseau/indisponibilité, pas « Clé modifiée »
    primaryMode = '503'; localMode = 'older-other';
    await pg.click('#actu');
    await pg.waitForFunction(() => /Source principale indisponible.*n’a pas pu être déchiffrée/i.test(document.querySelector('#actu-msg').textContent));
    const majTxtOther = await pg.textContent('#maj');
    const msgOther = await pg.textContent('#actu-msg');
    T('KS-3 : principale 503 + locale autre phrase -> ne dit pas Clé modifiée et garde 15 visites',
      !/Clé modifiée/i.test(majTxtOther) && !msgOther.includes(TEST_PW) && !msgOther.includes(OTHER_PW) &&
      /15\s+visite/.test(await pg.textContent('#hero .hero-desc')), { majTxtOther, msgOther });

    // KS-3 (4) : source principale 503 + copie locale en clair -> refusée, chiffres conservés
    primaryMode = '503'; localMode = 'plain';
    await pg.click('#actu');
    await pg.waitForFunction(() => /pas chiffré/i.test(document.querySelector('#actu-msg').textContent));
    T('KS-3 : principale 503 + fichier local non chiffré -> refusé et 15 visites conservées',
      /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    // KS-3 (5) : source principale OK + données déchiffrées mais incomplètes -> libellé exact « Données incomplètes »
    primaryMode = 'ok-incomplete'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => /Données incomplètes/.test(document.querySelector('#actu-msg').textContent));
    const majInc = await pg.textContent('#maj');
    T('KS-3 : données déchiffrées incomplètes -> libellé exact « Données incomplètes » (pas Clé modifiée) et 15 conservées',
      /Données incomplètes/.test(majInc) && !/Clé modifiée/i.test(majInc) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')), majInc);

    // KS-3 (6) : source principale OK + phrase changée -> erreur déchiffrement distincte, sans secret
    primaryMode = 'ok-rotated'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => /Échec du déchiffrement/i.test(document.querySelector('#actu-msg').textContent));
    const majRot = await pg.textContent('#maj');
    const msgRot = await pg.textContent('#actu-msg');
    T('KS-3 : principale OK + autre phrase -> Clé modifiée sans exposer de phrase secrète',
      /Clé modifiée/i.test(majRot) && !msgRot.includes(TEST_PW) && !msgRot.includes(OTHER_PW) &&
      /15\s+visite/.test(await pg.textContent('#hero .hero-desc')), { majRot, msgRot });

    // Dates invalides : updated calendaire impossible (2026-02-30) -> refusé « Données incomplètes »
    primaryMode = 'ok-invalidUpdated'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => /Données incomplètes/.test(document.querySelector('#actu-msg').textContent));
    const majInvU = await pg.textContent('#maj');
    T('Dates : updated invalide (2026-02-30) refusé avec « Données incomplètes » et 15 visites conservées',
      /Données incomplètes/.test(majInvU) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')), majInvU);

    // Conflit timestamp égal + contenus différents (source principale OK)
    primaryMode = 'ok-conflict'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => /Deux versions des chiffres portent la même date/i.test(document.querySelector('#actu-msg').textContent));
    const majConf = await pg.textContent('#maj');
    T('Conflit : même timestamp et contenus différents (principale) -> état Conflit et 15 visites conservées',
      /^Conflit\s*:/.test(majConf) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')), majConf);

    // Conflit timestamp égal + contenus différents (copie locale de repli, principale 503)
    primaryMode = '503'; localMode = 'conflict';
    await pg.click('#actu');
    await pg.waitForFunction(() => /Source principale indisponible ; deux versions des chiffres portent la même date/i.test(document.querySelector('#actu-msg').textContent));
    T('Conflit : même timestamp et contenus différents (repli local) -> signalé et 15 visites conservées',
      /^Conflit\s*:/.test(await pg.textContent('#maj')) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    // E.ct === CT avec métadonnées cryptographiques modifiées (horodatage égal) : salt, iv, iter
    primaryMode = 'ok-saltChanged'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => /le fichier des chiffres a changé de façon inattendue/i.test(document.querySelector('#actu-msg').textContent));
    T('Crypto : E.ct === CT + salt modifié (horodatage égal) -> signalé et 15 visites conservées',
      /^Conflit\s*:/.test(await pg.textContent('#maj')) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    primaryMode = 'ok-enc1'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => document.querySelector('#actu-msg').hidden);

    primaryMode = 'ok-ivChanged'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => /le fichier des chiffres a changé de façon inattendue/i.test(document.querySelector('#actu-msg').textContent));
    T('Crypto : E.ct === CT + iv modifié (horodatage égal) -> signalé et 15 visites conservées',
      /^Conflit\s*:/.test(await pg.textContent('#maj')) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    primaryMode = 'ok-enc1'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => document.querySelector('#actu-msg').hidden);

    primaryMode = 'ok-iterChanged'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => /le fichier des chiffres a changé de façon inattendue/i.test(document.querySelector('#actu-msg').textContent));
    T('Crypto : E.ct === CT + iter modifié (horodatage égal) -> signalé sans PBKDF2 et 15 visites conservées',
      /^Conflit\s*:/.test(await pg.textContent('#maj')) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    primaryMode = '503'; localMode = 'iter-changed';
    await pg.click('#actu');
    await pg.waitForFunction(() => /Source principale indisponible ; le fichier des chiffres a changé de façon inattendue/i.test(document.querySelector('#actu-msg').textContent));
    T('Crypto : E.ct === CT + iter modifié en repli local (principale 503) -> signalé et 15 visites conservées',
      /^Conflit\s*:/.test(await pg.textContent('#maj')) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    primaryMode = 'ok-enc1'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => document.querySelector('#actu-msg').hidden);
    T('Crypto : retour de l’enveloppe d’origine intacte efface l’alerte', !/Conflit/i.test(await pg.textContent('#maj')));

    // Même timestamp + contenu canonique identique (clés réordonnées, nouveau chiffré) -> aucun faux conflit
    primaryMode = 'ok-sameReordered'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => document.querySelector('#actu-msg').hidden && !/Lecture/.test(document.querySelector('#maj').textContent));
    T('Conflit : même timestamp et contenu identique (clés réordonnées) -> aucun faux conflit',
      !/Conflit/i.test(await pg.textContent('#maj')) && /15\s+visite/.test(await pg.textContent('#hero .hero-desc')));

    // Dates invalides dans x.stats -> ignorées de tous les calculs (pas de NaN, totaux exacts : 11+10-5 = 16)
    primaryMode = 'ok-invalidDays'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => document.querySelector('#actu-msg').hidden && /16\s+visite/.test(document.querySelector('#hero .hero-desc').textContent));
    const invDaysHero = await pg.textContent('#hero .hero-desc');
    const invDaysObj = await pg.textContent('#objectif');
    const invDaysQuand = await pg.textContent('#quand');
    T('Dates : entrées x.stats invalides (2026-02-30, pas-une-date, 2026-13-01, vide, null) exclues des calculs',
      /16\s+visite/.test(invDaysHero) && !/NaN/.test(invDaysHero + invDaysObj + invDaysQuand) &&
      !/516|416|316|1\s*516|103/.test(invDaysHero), { invDaysHero, invDaysObj });

    // KS-3 (7) : source principale 503 + copie locale PLUS RÉCENTE -> affichée avec avertissement explicite
    primaryMode = '503'; localMode = 'newer';
    await pg.click('#actu');
    await pg.waitForFunction(() => /copie locale plus récente affichée/i.test(document.querySelector('#actu-msg').textContent) && /45\s+visite/.test(document.querySelector('#hero .hero-desc').textContent));
    T('KS-3 : principale 503 + copie locale plus récente -> 45 visites affichées avec alerte de repli',
      /Copie locale/i.test(await pg.textContent('#maj')));

    // Reprise source principale valide -> alerte effacée
    primaryMode = 'ok-newer'; localMode = 'none';
    await pg.click('#actu');
    await pg.waitForFunction(() => document.querySelector('#actu-msg').hidden);
    T('KS-3 : reprise source principale efface l’alerte', true);

    // KS-1 : refs7 absent sur passage inter-vitrine (PC 1280×900)
    await ctx.close();
    primaryMode = 'ok-missingCross'; localMode = 'none';
    const ctx2 = await br.newContext({ viewport: { width: 1280, height: 900 } });
    const pg2 = await ctx2.newPage();
    pg2.on('pageerror', e => errs.push(e.message));
    await pg2.route('https://raw.githubusercontent.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(encMissingCross) }));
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
