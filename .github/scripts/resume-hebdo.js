// © KVES · résumé des visites des deux vitrines : chaque semaine (PERIODE=semaine, resume-hebdo.yml) ou chaque mois (PERIODE=mois, bilan-mensuel.yml).
// Lit GoatCounter (secret GOATCOUNTER_TOKEN) et écrit le courriel prêt à envoyer dans mail.txt.
'use strict';
const fs = require('fs');
const B = 'https://kvesservicisesandtech.goatcounter.com/api/v0', T = process.env.GC_TOKEN, A = process.env.MAIL_TO;
if (!T || !A) { console.error('Secrets manquants : GOATCOUNTER_TOKEN, GMAIL_USER.'); process.exit(1); }
const pause = ms => new Promise(r => setTimeout(r, ms));
async function get(p) { await pause(700); const r = await fetch(B + p, { headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' } }); if (!r.ok) throw new Error('GoatCounter ' + r.status + ' sur ' + p); return r.json(); }
const iso = d => d.toISOString().slice(0, 10), J = 864e5;
const MOIS = process.env.PERIODE === 'mois';
let fin = new Date(), deb, avant; fin.setUTCHours(0, 0, 0, 0);
if (MOIS) { fin.setUTCDate(1); deb = new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth() - 1, 1)); avant = new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth() - 2, 1)); }
else { fin.setUTCDate(fin.getUTCDate() - ((fin.getUTCDay() + 6) % 7)); deb = new Date(fin - 7 * J); avant = new Date(fin - 14 * J); } // lundi 00:00 UTC
const quoi = MOIS ? 'mois' : 'semaine', nomMois = d => d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
let OBJ = {}; try { OBJ = JSON.parse(fs.readFileSync('objectifs.json', 'utf8')); } catch (e) {}
const V = [['auto', 'Auto Manag KVES', /auto-manag/i], ['cm', 'Coach-Mass KVES', /coach-mass/i]];
const RS = [[/whatsapp-?(pro|business)|w4b/, 'WhatsApp Business'], [/whatsapp|wa\.me/, 'WhatsApp'], [/facebook|fb\.(me|com)|^fb$/, 'Facebook'], [/instagram/, 'Instagram'], [/linkedin|lnkd\.in/, 'LinkedIn'], [/snapchat|^snap$/, 'Snapchat'], [/tiktok/, 'TikTok'], [/youtube|youtu\.be/, 'YouTube'], [/(^|\.|\/)threads\.(net|com)/, 'Threads'], [/twitter|(^|\.|\/)t\.co($|\/)|(^|\.|\/)x\.com/, 'X']];
// étiquette « réseau » ou « réseau-nom-de-la-vidéo » (?ref=), à lire avant la trace laissée par le site d'origine
const ETIQ = /^(whatsapp-pro|google-profil|facebook|instagram|tiktok|youtube|whatsapp|snapchat|linkedin|threads|x)(-|$)/;
const NOMS = { 'whatsapp-pro': 'WhatsApp Business', 'google-profil': 'Fiche Google', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', whatsapp: 'WhatsApp', snapchat: 'Snapchat', linkedin: 'LinkedIn', threads: 'Threads', x: 'X' };
const AUTRES = { 'app-qr': 'Appli : QR code', 'app-partage': 'Appli : lien partagé' };
const nomSource = n => { if (!n) return 'Accès direct'; const e = ETIQ.exec(n); if (e) return NOMS[e[1]]; if (AUTRES[n]) return AUTRES[n]; for (const [re, nom] of RS) if (re.test(n)) return nom; if (/^qr/.test(n)) return 'QR code'; if (/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|qwant)\./.test(n)) return 'Recherche'; return n.replace(/^www\./, ''); };
const fr = n => Number(n || 0).toLocaleString('fr-FR'), jourFr = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
(async () => {
  const q = (a, b) => `start=${a.toISOString().slice(0, 19)}Z&end=${b.toISOString().slice(0, 19)}Z&limit=100`;
  const sem = (await get('/stats/hits?' + q(deb, fin))).hits || [], prec = (await get('/stats/hits?' + q(avant, deb))).hits || [];
  const total = (l, re, ev) => l.filter(h => !!h.event === ev && (!re || re.test(h.path || ''))).reduce((s, h) => s + (h.stats || []).reduce((x, d) => x + (d.daily || 0), 0), 0);
  // un visiteur qui passe d'une vitrine à l'autre n'est compté qu'une fois dans le total
  const VERS = /-vers-(coach-mass|auto-manag)$/i, pas = total(sem, VERS, true);
  const lignes = [], tot = Math.max(0, total(sem, null, false) - pas), totP = Math.max(0, total(prec, null, false) - total(prec, VERS, true));
  const evo = (a, b) => b ? (a >= b ? '+' : '−') + Math.abs(Math.round((a - b) / b * 100)) + ' %' : 'nouveau';
  for (const [, nom, re] of V) lignes.push(`- ${nom} : ${fr(total(sem, re, false))} visites (${evo(total(sem, re, false), total(prec, re, false))})`);
  if (pas) lignes.push(`- ${fr(pas)} passage${pas > 1 ? 's' : ''} d'une vitrine à l'autre, compté${pas > 1 ? 's' : ''} une seule fois dans le total`);
  const src = new Map();
  for (const h of sem.filter(h => !h.event)) { const r = await get(`/stats/hits/${h.path_id}?` + q(deb, fin)); for (const x of r.refs || []) { const n = (x.name || '').trim().toLowerCase(); if (/^test|kves-(auto-manag|coach-mass)-vitrine/.test(n)) continue; const k = nomSource(n); src.set(k, (src.get(k) || 0) + x.count); } }
  // retirer aussi les ?ref= propagés lors d'un passage d'une vitrine à l'autre (même logique que tdb.js)
  for (const h of sem.filter(h => h.event && VERS.test(h.path || ''))) { const r = await get(`/stats/hits/${h.path_id}?` + q(deb, fin)); for (const x of r.refs || []) { const n = (x.name || '').trim().toLowerCase(); if (!/^[a-z0-9-]{1,40}$/.test(n) || /^test/.test(n)) continue; const k = nomSource(n); if (src.has(k)) src.set(k, Math.max(0, src.get(k) - x.count)); } }
  const top = [...src].filter(([k, n]) => k !== 'Accès direct' && n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const wa = sem.filter(h => h.event && /whatsapp/i.test(h.path)).reduce((s, h) => s + (h.stats || []).reduce((x, d) => x + (d.daily || 0), 0), 0);
  const contP = MOIS ? prec.filter(h => h.event && /whatsapp|appel|e-?mail/i.test(h.path)).reduce((s, h) => s + (h.stats || []).reduce((x, d) => x + (d.daily || 0), 0), 0) : null;
  const tel = sem.filter(h => h.event && /appel/i.test(h.path)).reduce((s, h) => s + (h.stats || []).reduce((x, d) => x + (d.daily || 0), 0), 0);
  const mel = sem.filter(h => h.event && /e-?mail/i.test(h.path)).reduce((s, h) => s + (h.stats || []).reduce((x, d) => x + (d.daily || 0), 0), 0);
  const app = sem.filter(h => h.event && /-appli$/i.test(h.path)).reduce((s, h) => s + (h.stats || []).reduce((x, d) => x + (d.daily || 0), 0), 0);
  const corps = [
    `Bonjour,`, ``,
    MOIS ? `Voici le bilan de ${nomMois(deb)}.` : `Voici le résumé de la semaine du ${jourFr(deb)} au ${jourFr(new Date(fin - J))}.`, ``,
    `VISITES : ${fr(tot)} (${evo(tot, totP)} par rapport ${MOIS ? 'au mois' : 'à la semaine'} d'avant)`, ...lignes, ``,
    `CONTACTS : ${fr(wa + tel + mel)} (${fr(wa)} WhatsApp, ${fr(tel)} appel${tel > 1 ? 's' : ''}, ${fr(mel)} e-mail${mel > 1 ? 's' : ''})${contP != null ? ` (${evo(wa + tel + mel, contP)})` : ''}`, ``,
    `VERS L'APPLICATION : ${fr(app)} clic${app > 1 ? 's' : ''} sur « Ouvrir l'application »`, ``,
    ...(MOIS && (OBJ.visites_par_mois || OBJ.contacts_par_mois) ? [`OBJECTIF DU MOIS : ` + [OBJ.visites_par_mois ? `${fr(tot)} / ${fr(OBJ.visites_par_mois)} visites ${tot >= OBJ.visites_par_mois ? '(atteint)' : '(' + Math.round(tot / OBJ.visites_par_mois * 100) + ' %)'}` : '', OBJ.contacts_par_mois ? `${fr(wa + tel + mel)} / ${fr(OBJ.contacts_par_mois)} contacts ${wa + tel + mel >= OBJ.contacts_par_mois ? '(atteint)' : '(' + Math.round((wa + tel + mel) / OBJ.contacts_par_mois * 100) + ' %)'}` : ''].filter(Boolean).join(', '), ``] : []),
    `MEILLEURES SOURCES : ` + (top.length ? top.map(([k, n], i) => `${i + 1}. ${k} (${fr(n)})`).join(', ') : 'aucune cette semaine, partage tes liens courts.'), ``,
    `Le détail : https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/tableau-de-bord.html`, ``,
    `KVES Services & Tech Stat`];
  const sujet = MOIS ? `KVES Stat · bilan de ${nomMois(deb)} : ${fr(tot)} visites, ${fr(wa + tel + mel)} contacts` : `KVES Stat · semaine du ${jourFr(deb)} : ${fr(tot)} visites, ${fr(wa + tel + mel)} contacts`;
  const b64 = s => Buffer.from(s, 'utf8').toString('base64');
  const mail = [`From: KVES Services & Tech Stat <${A}>`, `To: ${A}`, `Subject: =?UTF-8?B?${b64(sujet)}?=`, `Date: ${new Date().toUTCString()}`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(corps.join('\r\n')).replace(/.{76}/g, '$&\r\n'), ''].join('\r\n');
  fs.writeFileSync('mail.txt', mail);
  console.log(sujet);
})().catch(e => { console.error(e.message); process.exit(1); });
