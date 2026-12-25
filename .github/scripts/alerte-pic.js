// © KVES · alerte de pic de visites (utilisé par alerte-pic.yml, chaque heure).
// Pic = au moins SEUIL_MIN visites sur les 3 dernières heures ET 4 fois plus que d'habitude.
// Une seule alerte par pic : on n'alerte pas si le pic était déjà là une heure plus tôt.
// Écrit mail.txt seulement s'il y a un pic.
'use strict';
const fs = require('fs');
const B = 'https://kvesservicisesandtech.goatcounter.com/api/v0', T = process.env.GC_TOKEN, A = process.env.MAIL_TO;
const SEUIL_MIN = 8, FACTEUR = 4, H = 36e5;
if (!T || !A) { console.error('Secrets manquants : GOATCOUNTER_TOKEN, GMAIL_USER.'); process.exit(1); }
const pause = ms => new Promise(r => setTimeout(r, ms));
async function get(p) {
  for (let i = 0; i < 3; i++) {
    await pause(i === 0 ? 700 : 1500 * (i + 1));
    const r = await fetch(B + p, { headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' } });
    if (r.ok) return r.json();
    if (![404, 429, 500, 502, 503, 504].includes(r.status) || i === 2) {
      if (r.status === 404) { console.warn('GoatCounter 404 persistant sur ' + p + ' (fenêtre ignorée).'); return { hits: [], refs: [] }; }
      throw new Error('GoatCounter ' + r.status + ' sur ' + p);
    }
  }
}
const t = d => d.toISOString().slice(0, 19) + 'Z', q = (a, b) => `start=${t(a)}&end=${t(b)}&limit=100`;
const visites = l => (l || []).filter(h => !h.event).reduce((s, h) => s + (h.count || 0), 0);
const RS = [[/whatsapp-?(pro|business)|w4b/, 'WhatsApp Business'], [/whatsapp|wa\.me/, 'WhatsApp'], [/facebook|fb\.(me|com)|^fb$/, 'Facebook'], [/instagram/, 'Instagram'], [/linkedin|lnkd\.in/, 'LinkedIn'], [/snapchat|^snap$/, 'Snapchat'], [/tiktok/, 'TikTok'], [/youtube|youtu\.be/, 'YouTube'], [/(^|\.|\/)threads\.(net|com)/, 'Threads'], [/twitter|(^|\.|\/)t\.co($|\/)|(^|\.|\/)x\.com/, 'X']];
// étiquette « réseau » ou « réseau-nom-de-la-vidéo » (?ref=), à lire avant la trace laissée par le site d'origine
const ETIQ = /^(whatsapp-pro|google-profil|facebook|instagram|tiktok|youtube|whatsapp|snapchat|linkedin|threads|x)(-|$)/;
const NOMS = { 'whatsapp-pro': 'WhatsApp Business', 'google-profil': 'Fiche Google', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', whatsapp: 'WhatsApp', snapchat: 'Snapchat', linkedin: 'LinkedIn', threads: 'Threads', x: 'X' };
const AUTRES = { 'app-qr': 'Appli : QR code', 'app-partage': 'Appli : lien partagé' };
const nomSource = n => { if (!n) return 'Accès direct'; const e = ETIQ.exec(n); if (e) return NOMS[e[1]]; if (AUTRES[n]) return AUTRES[n]; for (const [re, nom] of RS) if (re.test(n)) return nom; if (/^qr/.test(n)) return 'QR code'; if (/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|qwant)\./.test(n)) return 'Recherche'; return n.replace(/^www\./, ''); };
(async () => {
  const now = new Date(); now.setUTCMinutes(0, 0, 0); now.setTime(now.getTime() + H); // jusqu'à la fin de l'heure en cours
  const cur = (await get('/stats/hits?' + q(new Date(now - 3 * H), now))).hits || [];
  const nCur = visites(cur);
  const nPrev = visites((await get('/stats/hits?' + q(new Date(now - 4 * H), new Date(now - H)))).hits);
  const nBase = visites((await get('/stats/hits?' + q(new Date(now - 7 * 24 * H), new Date(now - 3 * H)))).hits);
  const habitude = nBase / (7 * 24 / 3 - 1), seuil = Math.max(SEUIL_MIN, Math.ceil(FACTEUR * habitude));
  console.log(`3 dernières heures : ${nCur} visites (heure d'avant : ${nPrev}), habitude ${habitude.toFixed(1)}, seuil ${seuil}`);
  if (nCur < seuil || nPrev >= seuil) { console.log('Pas de nouveau pic.'); return; }
  const src = new Map(), par = [];
  for (const h of cur.filter(h => !h.event && h.count)) {
    par.push(`- ${/coach-mass/i.test(h.path) ? 'Coach-Mass KVES' : /auto-manag/i.test(h.path) ? 'Auto Manag KVES' : h.path} : ${h.count}`);
    const r = await get(`/stats/hits/${h.path_id}?` + q(new Date(now - 3 * H), now));
    for (const x of r.refs || []) { const n = (x.name || '').trim().toLowerCase(); if (/^test|kves-(auto-manag|coach-mass)-vitrine/.test(n)) continue; const k = nomSource(n); src.set(k, (src.get(k) || 0) + x.count); }
  }
  const top = [...src].sort((a, b) => b[1] - a[1])[0];
  const corps = ['Bonjour,', '', `Pic de visites : ${nCur} visites ces 3 dernières heures (d'habitude environ ${Math.max(1, Math.round(habitude))}).`, '', ...par, '',
    top ? `Ils viennent surtout de : ${top[0]} (${top[1]}).` : '', 'Bon moment pour répondre aux commentaires et relancer ta publication.', '',
    'En direct : https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/tableau-de-bord.html', '', 'KVES Services & Tech Stat'];
  const sujet = `KVES Stat · pic de visites : ${nCur} en 3 heures` + (top && top[0] !== 'Accès direct' ? ` (${top[0]})` : '');
  const b64 = s => Buffer.from(s, 'utf8').toString('base64');
  fs.writeFileSync('mail.txt', [`From: KVES Services & Tech Stat <${A}>`, `To: ${A}`, `Subject: =?UTF-8?B?${b64(sujet)}?=`, `Date: ${new Date().toUTCString()}`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(corps.join('\r\n')).replace(/.{76}/g, '$&\r\n'), ''].join('\r\n'));
  console.log(sujet);
})().catch(e => { console.error(e.message); process.exit(1); });
