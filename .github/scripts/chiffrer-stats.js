// © KVES · chiffre les statistiques GoatCounter avant publication (utilisé par le workflow statistiques.yml).
// Usage : STATS_PASSPHRASE=... node .github/scripts/chiffrer-stats.js data.tmp.json data.json
// Chiffrement : PBKDF2-SHA256 (600 000 itérations) -> AES-256-GCM, lisible par tableau-de-bord.html avec la même phrase secrète.
// Si les chiffres n'ont pas changé depuis la dernière fois, data.json n'est pas réécrit (pas de commit inutile).
'use strict';
const fs = require('fs'), c = require('crypto');
const pw = process.env.STATS_PASSPHRASE || '';
if (pw.length < 12) { console.error('Le secret STATS_PASSPHRASE est absent ou trop court (12 caractères minimum).'); process.exit(1); }
const ITER = 600000, src = process.argv[2] || 'data.tmp.json', dst = process.argv[3] || 'data.json';
const neuf = JSON.parse(fs.readFileSync(src, 'utf8'));
const chiffres = o => { const x = Object.assign({}, o); delete x.updated; delete x.from; return JSON.stringify(x); };
function ouvrir(E) {
  const k = c.pbkdf2Sync(pw, Buffer.from(E.salt, 'base64'), E.iter, 32, 'sha256');
  const b = Buffer.from(E.ct, 'base64'), d = c.createDecipheriv('aes-256-gcm', k, Buffer.from(E.iv, 'base64'));
  d.setAuthTag(b.subarray(b.length - 16));
  return JSON.parse(Buffer.concat([d.update(b.subarray(0, b.length - 16)), d.final()]).toString('utf8'));
}
try {
  const E = JSON.parse(fs.readFileSync(dst, 'utf8'));
  if (E && E.ct && chiffres(ouvrir(E)) === chiffres(neuf)) { console.log('Chiffres inchangés : data.json est conservé.'); process.exit(0); }
} catch (e) { /* pas encore chiffré, ou autre phrase secrète : on réécrit */ }
const salt = c.randomBytes(16), iv = c.randomBytes(12), k = c.pbkdf2Sync(pw, salt, ITER, 32, 'sha256');
const ci = c.createCipheriv('aes-256-gcm', k, iv);
const ct = Buffer.concat([ci.update(JSON.stringify(neuf), 'utf8'), ci.final(), ci.getAuthTag()]);
fs.writeFileSync(dst, JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: salt.toString('base64'), iv: iv.toString('base64'), ct: ct.toString('base64') }) + '\n');
console.log('data.json chiffré.');
