// © KVES · résumé hebdomadaire des visites des deux vitrines (utilisé par resume-hebdo.yml).
// Lit GoatCounter (secret GOATCOUNTER_TOKEN) et écrit le courriel prêt à envoyer dans mail.txt.
'use strict';
const fs = require('fs');
const B = 'https://kvesservicisesandtech.goatcounter.com/api/v0', T = process.env.GC_TOKEN, A = process.env.MAIL_TO;
if (!T || !A) { console.error('Secrets manquants : GOATCOUNTER_TOKEN, GMAIL_USER.'); process.exit(1); }
const pause = ms => new Promise(r => setTimeout(r, ms));
async function get(p) { await pause(700); const r = await fetch(B + p, { headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' } }); if (!r.ok) throw new Error('GoatCounter ' + r.status + ' sur ' + p); return r.json(); }
const iso = d => d.toISOString().slice(0, 10), J = 864e5;
const fin = new Date(); fin.setUTCHours(0, 0, 0, 0); fin.setUTCDate(fin.getUTCDate() - ((fin.getUTCDay() + 6) % 7)); // lundi 00:00 UTC
const deb = new Date(fin - 7 * J), avant = new Date(fin - 14 * J);
const V = [['auto', 'Auto Manag KVES', /auto-manag/i], ['cm', 'Coach-Mass KVES', /coach-mass/i]];
const RS = [[/whatsapp-?(pro|business)|w4b/, 'WhatsApp Business'], [/whatsapp|wa\.me/, 'WhatsApp'], [/facebook|fb\.(me|com)|^fb$/, 'Facebook'], [/instagram/, 'Instagram'], [/linkedin|lnkd\.in/, 'LinkedIn'], [/snapchat|^snap$/, 'Snapchat'], [/tiktok/, 'TikTok']];
const nomSource = n => { if (!n) return 'Accès direct'; for (const [re, nom] of RS) if (re.test(n)) return nom; if (/^qr/.test(n)) return 'QR code'; if (/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|qwant)\./.test(n)) return 'Recherche'; return n.replace(/^www\./, ''); };
const fr = n => Number(n || 0).toLocaleString('fr-FR'), jourFr = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
(async () => {
  const q = (a, b) => `start=${a.toISOString().slice(0, 19)}Z&end=${b.toISOString().slice(0, 19)}Z&limit=100`;
  const sem = (await get('/stats/hits?' + q(deb, fin))).hits || [], prec = (await get('/stats/hits?' + q(avant, deb))).hits || [];
  const total = (l, re, ev) => l.filter(h => !!h.event === ev && (!re || re.test(h.path || ''))).reduce((s, h) => s + (h.stats || []).reduce((x, d) => x + (d.daily || 0), 0), 0);
  const lignes = [], tot = total(sem, null, false), totP = total(prec, null, false);
  const evo = (a, b) => b ? (a >= b ? '+' : '−') + Math.abs(Math.round((a - b) / b * 100)) + ' %' : 'nouveau';
  for (const [, nom, re] of V) lignes.push(`- ${nom} : ${fr(total(sem, re, false))} visites (${evo(total(sem, re, false), total(prec, re, false))})`);
  const src = new Map();
  for (const h of sem.filter(h => !h.event)) { const r = await get(`/stats/hits/${h.path_id}?` + q(deb, fin)); for (const x of r.refs || []) { const n = (x.name || '').trim().toLowerCase(); if (/^test/.test(n)) continue; const k = nomSource(n); src.set(k, (src.get(k) || 0) + x.count); } }
  const top = [...src].filter(([k]) => k !== 'Accès direct').sort((a, b) => b[1] - a[1]).slice(0, 3);
  const wa = sem.filter(h => h.event && /whatsapp/i.test(h.path)).reduce((s, h) => s + (h.stats || []).reduce((x, d) => x + (d.daily || 0), 0), 0);
  const tel = sem.filter(h => h.event && /appel/i.test(h.path)).reduce((s, h) => s + (h.stats || []).reduce((x, d) => x + (d.daily || 0), 0), 0);
  const corps = [
    `Bonjour,`, ``,
    `Voici le résumé de la semaine du ${jourFr(deb)} au ${jourFr(new Date(fin - J))}.`, ``,
    `VISITES : ${fr(tot)} (${evo(tot, totP)} par rapport à la semaine d'avant)`, ...lignes, ``,
    `CONTACTS : ${fr(wa + tel)} (${fr(wa)} WhatsApp, ${fr(tel)} appel${tel > 1 ? 's' : ''})`, ``,
    `MEILLEURES SOURCES : ` + (top.length ? top.map(([k, n], i) => `${i + 1}. ${k} (${fr(n)})`).join(', ') : 'aucune cette semaine, partage tes liens courts.'), ``,
    `Le détail : https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/tableau-de-bord.html`, ``,
    `KVES Services & Tech Stat`];
  const sujet = `KVES Stat · semaine du ${jourFr(deb)} : ${fr(tot)} visites, ${fr(wa + tel)} contacts`;
  const b64 = s => Buffer.from(s, 'utf8').toString('base64');
  const mail = [`From: KVES Services & Tech Stat <${A}>`, `To: ${A}`, `Subject: =?UTF-8?B?${b64(sujet)}?=`, `Date: ${new Date().toUTCString()}`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(corps.join('\r\n')).replace(/.{76}/g, '$&\r\n'), ''].join('\r\n');
  fs.writeFileSync('mail.txt', mail);
  console.log(sujet);
})().catch(e => { console.error(e.message); process.exit(1); });
