'use strict';
(async () => {
  /* ---------- Préférences globales (thème, animations, onglet, filtres) ---------- */
  const TH = 'kves-tdb-theme', ANIME_KEY = 'kves-tdb-anime', TAB_KEY = 'kves-tdb-onglet', PREF = 'kves-tdb-filtres';
  const TABS = ['resume', 'provenance', 'videos', 'outils'];
  const $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
  const el = (t, a = {}, tx) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (tx != null) e.textContent = tx; return e; };
  const h = (t, c, tx) => { const e = document.createElement(t); if (c) e.className = c; if (tx != null) e.textContent = tx; return e; };
  const fr = n => Number(n || 0).toLocaleString('fr-FR');
  const frd = (v, dec) => Number(v || 0).toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const iso = d => d.toISOString().slice(0, 10);

  const estSombre = () => document.documentElement.dataset.theme === 'dark';
  const majTheme = d => {
    if (d) document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
    try { d ? localStorage.setItem(TH, 'dark') : localStorage.removeItem(TH); } catch (e) {}
  };
  try { if (localStorage.getItem(TH) === 'dark') document.documentElement.dataset.theme = 'dark'; } catch (e) {}

  let animePref = true;
  try { if (localStorage.getItem(ANIME_KEY) === '0') animePref = false; } catch (e) {}
  const mediaReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const estCalme = () => !animePref || mediaReduce.matches;
  const appliquerCalme = () => { document.documentElement.classList.toggle('calme', !animePref); };
  appliquerCalme();
  const majVisibilite = () => { document.body.classList.toggle('tab-cache', document.hidden); };
  document.addEventListener('visibilitychange', majVisibilite);
  majVisibilite();

  /* ---------- Chiffrement (PBKDF2-SHA256 + AES-256-GCM) : logique inchangée ---------- */
  const b64 = x => Uint8Array.from(atob(x), ch => ch.charCodeAt(0)), MEM = 'kves-stats-pw';
  async function dechiffrer(E, pw) {
    const S = crypto.subtle;
    const k = await S.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const key = await S.deriveKey({ name: 'PBKDF2', salt: b64(E.salt), iterations: E.iter, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await S.decrypt({ name: 'AES-GCM', iv: b64(E.iv) }, key, b64(E.ct))));
  }
  function ouvrir(E) {
    return new Promise(res => {
      const f = $('#verrou'), i = $('#vpw'), m = $('#vmsg'), c = $('#vmem');
      const essai = async (pw, auto) => {
        try {
          const d = await dechiffrer(E, pw);
          PW = pw;
          if (c.checked && !auto) try { sessionStorage.setItem(MEM, pw); } catch (e) {}
          f.hidden = true;
          res(d);
        } catch (e) {
          if (auto) { try { sessionStorage.removeItem(MEM); } catch (_) {} m.textContent = ''; }
          else m.textContent = 'Phrase secrète incorrecte.';
          f.hidden = false;
          i.focus();
        }
      };
      $('#attente').hidden = true;
      f.addEventListener('submit', ev => { ev.preventDefault(); m.textContent = 'Ouverture…'; essai(i.value, false); });
      let mem = null;
      try { localStorage.removeItem(MEM); mem = sessionStorage.getItem(MEM); } catch (e) {}
      if (mem) essai(mem, true); else { f.hidden = false; i.focus(); }
    });
  }

  let MAJ_ERR = null, VERROUILLE = false, INIT_FALLBACK = false;
  function majActuMsg(txt) {
    const m = $('#actu-msg');
    if (!m) return;
    m.textContent = txt || '';
    m.hidden = !txt;
  }
  const estDateIsoValide = s => {
    if (typeof s !== 'string') return false;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return false;
    const y = +m[1], mo = +m[2], da = +m[3];
    const dt = new Date(Date.UTC(y, mo - 1, da));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === da;
  };
  const parseTimestampMs = s => {
    if (typeof s !== 'string') return NaN;
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.exec(s.trim());
    if (!m) return NaN;
    const y = +m[1], mo = +m[2], da = +m[3];
    const dt = new Date(Date.UTC(y, mo - 1, da));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== da) return NaN;
    if (m[4] !== undefined && (+m[4] > 23 || +m[5] > 59 || (m[6] !== undefined && +m[6] > 59))) return NaN;
    const ms = Date.parse(s.trim());
    return Number.isFinite(ms) ? ms : NaN;
  };
  const estTimestampValide = s => Number.isFinite(parseTimestampMs(s));
  const statsValides = x => (Array.isArray(x && x.stats) ? x.stats : []).filter(d => d && estDateIsoValide(d.day));
  const canonJson = v => {
    if (Array.isArray(v)) return '[' + v.map(canonJson).join(',') + ']';
    if (v && typeof v === 'object') {
      return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonJson(v[k])).join(',') + '}';
    }
    return JSON.stringify(v);
  };
  const estComplet = d => !!(d && estTimestampValide(d.updated) && Array.isArray(d.hits));
  const brutDetail = async () => {
    let primaryFailed = false;
    try {
      const r = await fetch('https://raw.githubusercontent.com/DarkAngelDaoud/KVES-Auto-Manag-Vitrine/stats-data/data.json?' + Date.now(), { cache: 'no-store' });
      if (r.ok) return { ok: true, data: await r.json(), source: 'stats-data', primaryFailed: false };
      primaryFailed = true;
    } catch (e) { primaryFailed = true; }
    try {
      const r = await fetch('data.json?' + Date.now(), { cache: 'no-store' });
      if (r.ok) return { ok: true, data: await r.json(), source: 'local', primaryFailed };
    } catch (e) {}
    return { ok: false, error: 'network', primaryFailed: true };
  };

  const envMeta = e => e ? { ct: e.ct, salt: e.salt, iv: e.iv, iter: e.iter } : null;
  const memeMeta = (e, m) => !!(e && m && e.salt === m.salt && e.iv === m.iv && e.iter === m.iter);
  let PW = null, CT = null, META = null, INIT_RES = await brutDetail(), D = INIT_RES.ok ? INIT_RES.data : null, OBJ = null;
  INIT_FALLBACK = !!(INIT_RES.ok && INIT_RES.primaryFailed && INIT_RES.source === 'local');
  try { const rObj = await fetch('objectifs.json?' + Date.now(), { cache: 'no-store' }); if (rObj.ok) OBJ = await rObj.json(); } catch (e) {}
  if (D && D.ct) { VERROUILLE = true; CT = D.ct; META = envMeta(D); D = await ouvrir(D); }
  if (!estComplet(D)) {
    $('#attente').hidden = false;
    $('#attente').textContent = !INIT_RES.ok
      ? "Impossible de charger les statistiques (erreur réseau). Réessaie dans un moment."
      : D && typeof D === 'object' && ('updated' in D || 'hits' in D || VERROUILLE)
        ? "Données incomplètes : impossible d'afficher les statistiques."
        : "En attente de la première mise à jour automatique.";
    return;
  }

  /* ---------- Constantes métier & calculs (identiques à la version précédente) ---------- */
  const SITES = [['all', 'Les deux vitrines'], ['auto', 'Auto-Manag'], ['cm', 'Coach-Mass']];
  const RANGES = [[7, '7 derniers jours'], [30, '30 derniers jours'], [90, '90 derniers jours']];
  const COUL = { auto: 'Auto-Manag', cm: 'Coach-Mass' };
  const URL_V = { auto: 'https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/', cm: 'https://darkangeldaoud.github.io/KVES-Coach-Mass-Vitrine/' };
  const DEB_APPLI = '2026-12-19', PEU = 30;
  const RS = [
    ['tiktok', 'TikTok', 'tt', '#111111'],
    ['youtube', 'YouTube', 'yt', '#FF0000'],
    ['instagram', 'Instagram', 'ig', '#E1306C'],
    ['facebook', 'Facebook', 'fb', '#1877F2'],
    ['whatsapp', 'WhatsApp', 'wa', '#25D366'],
    ['linkedin', 'LinkedIn', 'in', '#0A66C2'],
    ['whatsapp-pro', 'WhatsApp Business', 'wapro', '#128C7E'],
    ['snapchat', 'Snapchat', 'snap', '#F7D400'],
    ['x', 'X', 'x', '#536471'],
    ['threads', 'Threads', 'th', '#7A4FF0'],
    ['google-profil', 'Fiche Google', 'g', '#34A853']
  ];
  const LIENS = new Set(['facebook', 'instagram', 'instagram-bio', 'whatsapp', 'whatsapp-pro', 'snapchat', 'linkedin', 'tiktok-bio', 'youtube', 'x', 'threads', 'google-profil']);
  const ETIQ = /^(whatsapp-pro|google-profil|facebook|instagram|tiktok|youtube|whatsapp|snapchat|linkedin|threads|x)(?:-(.+))?$/;
  const INTERNE = /kves-(auto-manag|coach-mass)-vitrine/;
  const AUTRES = {
    qr: 'QR code', 'qr-affiche': 'QR affiche', 'qr-carte': 'QR carte de visite', 'qr-flyer': 'QR flyer', 'qr-video': 'QR dans les vidéos',
    'video-fr': 'Vidéo en français', 'video-darija': 'Vidéo en darija', 'video-arabe': 'Vidéo en arabe',
    app: 'Application', 'app-qr': 'Appli : QR code', 'app-partage': 'Appli : lien partagé'
  };
  const GEN = new Set(['bio', 'profil', 'page', 'pro']);
  const QR_SUPPORTS = [['qr-affiche', 'Affiche'], ['qr-carte', 'Carte de visite'], ['qr-flyer', 'Flyer'], ['qr-video', 'Vidéo']];
  const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const JOURS_L = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const SZ = { phone: 'Téléphone', largephone: 'Téléphone', tablet: 'Tablette', desktop: 'Ordinateur', desktophd: 'Grand écran', unknown: 'Inconnu' };
  let RG = null; try { RG = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (e) {}

  let site = 'all', range = 30, onglet = 'resume', outilVitrine = 'auto', qrSupport = 'qr-affiche', liensTous = false;
  let EDIT = false, oubliConfirme = false, selBar = null, rafIds = {}, CREA = { r: 'tiktok', v: 'auto', n: '' }, lienCopieTimer = null;
  let copieCanal = null, copieCanalTimer = null;

  try {
    const p = JSON.parse(localStorage.getItem(PREF) || '{}');
    if (SITES.some(x => x[0] === p.site)) site = p.site;
    if (RANGES.some(x => x[0] === p.range)) range = p.range;
  } catch (e) {}
  try {
    const t = localStorage.getItem(TAB_KEY);
    if (TABS.includes(t)) onglet = t;
  } catch (e) {}
  if (site !== 'all') outilVitrine = site;
  const garder = () => { try { localStorage.setItem(PREF, JSON.stringify({ site, range })); } catch (e) {} };

  const match = (p, s) => {
    if (s === 'all') return true;
    const e = /^(auto-manag|coach-mass)-/i.exec(p || '');
    return e ? (e[1].toLowerCase() === 'auto-manag' ? 'auto' : 'cm') === s : (s === 'auto' ? /auto-manag/i : /coach-mass/i).test(p || '');
  };
  const versSite = p => /-vers-coach-mass$/i.test(p || '') ? 'cm' : /-vers-auto-manag$/i.test(p || '') ? 'auto' : null;
  const TEST = n => /^test/i.test(String(n || '').trim());
  const typeContact = p => /whatsapp/i.test(p || '') ? 'wa' : /appel/i.test(p || '') ? 'tel' : /e-?mail/i.test(p || '') ? 'mail' : null;
  const slug = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  function perDay(s) {
    if (s === 'all') {
      const a = net('auto'), c = net('cm'), m = {};
      for (const k in a) m[k] = (m[k] || 0) + a[k];
      for (const k in c) m[k] = (m[k] || 0) + c[k];
      return m;
    }
    const m = {};
    (D.hits || []).forEach(x => {
      if (x.event || !match(x.path || '', s)) return;
      statsValides(x).forEach(d => { m[d.day] = (m[d.day] || 0) + (d.daily || 0); });
    });
    return m;
  }
  function arrivees(s) {
    const m = {};
    (D.hits || []).forEach(x => {
      if (x.event && versSite(x.path) === s) statsValides(x).forEach(d => { m[d.day] = (m[d.day] || 0) + (d.daily || 0); });
    });
    return m;
  }
  function net(s) {
    const m = perDay(s), a = arrivees(s);
    for (const d in a) if (m[d]) m[d] = Math.max(0, m[d] - a[d]);
    return m;
  }
  const passages = (s, ds) => { const m = arrivees(s === 'auto' ? 'cm' : 'auto'); return sum(ds.map(d => m[d] || 0)); };
  function days(n) {
    const out = [], end = new Date(Math.max(Date.now(), +new Date(D.updated)));
    for (let i = n - 1; i >= 0; i--) { const d = new Date(end); d.setUTCDate(d.getUTCDate() - i); out.push(iso(d)); }
    return out;
  }
  function contacts(s, ds) {
    const set = new Set(ds), c = { wa: 0, tel: 0, mail: 0 };
    (D.hits || []).forEach(x => {
      const t = x.event && match(x.path || '', s) && typeContact(x.path);
      if (t) statsValides(x).forEach(d => { if (set.has(d.day)) c[t] += d.daily || 0; });
    });
    c.n = c.wa + c.tel + c.mail;
    return c;
  }
  function appli(s, ds) {
    const m = perDay(s), u = ds.filter(d => d >= DEB_APPLI), set = new Set(u), v = sum(u.filter(d => d > DEB_APPLI).map(d => m[d] || 0));
    let n = 0, nt = 0;
    (D.hits || []).forEach(x => {
      if (x.event && match(x.path || '', s) && /-appli$/i.test(x.path || '')) {
        statsValides(x).forEach(d => {
          if (set.has(d.day)) { n += d.daily || 0; if (d.day > DEB_APPLI) nt += d.daily || 0; }
        });
      }
    });
    return { n, taux: v ? nt / v * 100 : null };
  }
  function reseau(n) {
    const e = ETIQ.exec(n); if (e) return e[1];
    if (/whatsapp-?(pro|business)|w4b/.test(n)) return 'whatsapp-pro';
    if (/whatsapp|(^|\W)wa\.me/.test(n)) return 'whatsapp';
    if (/facebook|(^|\W)fb\.(me|com)|^fb$/.test(n)) return 'facebook';
    if (/instagram/.test(n)) return 'instagram';
    if (/linkedin|lnkd\.in/.test(n)) return 'linkedin';
    if (/snapchat|^snap$/.test(n)) return 'snapchat';
    if (/tiktok/.test(n)) return 'tiktok';
    if (/youtube|youtu\.be/.test(n)) return 'youtube';
    if (/(^|\.|\/)threads\.(net|com)/.test(n)) return 'threads';
    if (/twitter|(^|\.|\/)t\.co($|\/)|(^|\.|\/)x\.com/.test(n)) return 'x';
    return null;
  }
  function classer(n) {
    if (!n) return { fam: 'direct', cle: 'direct', nom: 'Accès direct ou inconnu' };
    if (INTERNE.test(n)) return { fam: 'sites', cle: 'interne', nom: 'Ton autre vitrine' };
    const r = reseau(n);
    if (r) { const x = RS.find(c => c[0] === r); return { fam: r === 'google-profil' ? 'recherche' : 'social', cle: r, nom: x[1], lien: LIENS.has(n) }; }
    if (AUTRES[n]) return { fam: 'liens', cle: n, nom: AUTRES[n] };
    if (/^qr/.test(n)) return { fam: 'liens', cle: n, nom: 'QR ' + n.slice(2).replace(/^-/, '') };
    if (/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|qwant|yandex|baidu)\./.test(n) || /^(google|bing|duckduckgo)$/.test(n)) {
      return { fam: 'recherche', cle: 'recherche', nom: 'Google / recherche' };
    }
    return { fam: 'sites', cle: 'site:' + n, nom: n.replace(/^https?:\/\//, '').replace(/^www\./, '') };
  }
  let refsPeriode = true, contactsPeriode = true, videosPeriode = true;
  function refsDe(x, onManque) {
    const k = 'refs' + range;
    if (Array.isArray(x[k])) return x[k];
    if (range === 90 && Array.isArray(x.refs)) return x.refs;
    if (onManque) onManque();
    return [];
  }
  function sources(s = site) {
    refsPeriode = true;
    const m = new Map();
    (D.hits || []).forEach(x => {
      if (x.event || !match(x.path || '', s)) return;
      refsDe(x, () => { refsPeriode = false; }).forEach(r => {
        const n = (r.name || '').trim().toLowerCase();
        if (TEST(n) || (s === 'all' && INTERNE.test(n))) return;
        const c = classer(n), e = m.get(c.cle) || { ...c, count: 0 };
        e.count += r.count;
        m.set(c.cle, e);
      });
    });
    if (s === 'all') {
      (D.hits || []).forEach(x => {
        if (!x.event || !versSite(x.path)) return;
        refsDe(x, () => { refsPeriode = false; }).forEach(r => {
          const n = (r.name || '').trim().toLowerCase();
          if (!/^[a-z0-9-]{1,40}$/.test(n) || TEST(n)) return;
          const e = m.get(classer(n).cle);
          if (e) e.count = Math.max(0, e.count - r.count);
        });
      });
    }
    return [...m.values()].filter(e => e.count > 0).sort((a, b) => (a.fam === 'direct') - (b.fam === 'direct') || b.count - a.count);
  }
  /* Aligné sur classer(n).cle et refsDe(x) (aucun repli silencieux 90 j sur une vue 7/30 j) */
  function contactsParCanal(s = site) {
    contactsPeriode = true;
    const m = {};
    (D.hits || []).forEach(x => {
      if (!x.event || !match(x.path || '', s) || !typeContact(x.path)) return;
      refsDe(x, () => { contactsPeriode = false; }).forEach(r => {
        const n = (r.name || '').trim().toLowerCase();
        if (TEST(n)) return;
        const cle = classer(n).cle;
        m[cle] = (m[cle] || 0) + r.count;
      });
    });
    return m;
  }
  const nomVideo = n => {
    const e = ETIQ.exec(n);
    if (e && e[2] && !GEN.has(e[2]) && e[1] !== 'google-profil') return { titre: e[2].replace(/-/g, ' '), reseau: RS.find(x => x[0] === e[1])[1] };
    if (/^video-/.test(n)) return { titre: AUTRES[n] || ('Vidéo ' + n.slice(6).replace(/-/g, ' ')), reseau: 'Vidéo' };
    return null;
  };
  /* Groupement par (ref, vitrine) aligné sur refsDe(x) (aucun mélange 7/30 j avec 90 j) */
  function videos() {
    videosPeriode = true;
    const m = new Map();
    (D.hits || []).forEach(x => {
      if (!match(x.path || '', site)) return;
      const k = !x.event ? 'v' : typeContact(x.path) ? 'c' : /-appli$/i.test(x.path || '') ? 'a' : site === 'all' && versSite(x.path) ? 'p' : null;
      if (!k) return;
      const vKey = k === 'p' ? versSite(x.path) : (match(x.path || '', 'auto') ? 'auto' : 'cm');
      const list = refsDe(x, () => { videosPeriode = false; });
      list.forEach(r => {
        const n = (r.name || '').trim().toLowerCase(), info = !TEST(n) && nomVideo(n);
        if (!info) return;
        const cle = n + '|' + vKey;
        const titreCap = info.titre ? info.titre[0].toUpperCase() + info.titre.slice(1) : info.titre;
        const e = m.get(cle) || { titre: titreCap, reseau: info.reseau, vitrine: COUL[vKey], v: 0, c: 0, a: 0, p: 0 };
        e[k] += r.count;
        m.set(cle, e);
      });
    });
    return [...m.values()].map(e => ({ ...e, v: Math.max(0, e.v - e.p) })).filter(e => e.v || e.a || e.c).sort((a, b) => b.c - a.c || b.a - a.a || b.v - a.v);
  }
  function lab(k, x) {
    if (k === 'sizes') return SZ[x.id] || x.name || x.id || 'Inconnu';
    if (k === 'locations') {
      let r = null;
      try { r = RG && x.id && RG.of(String(x.id).toUpperCase()); } catch (e) {}
      return r && r !== String(x.id).toUpperCase() ? r : (x.name || 'Inconnu');
    }
    return x.name || 'Inconnu';
  }
  function siteList(key) {
    const m = new Map();
    (D.hits || []).forEach(x => {
      if (x.event || !match(x.path || '', site)) return;
      ((x.lists || {})[key] || []).forEach(r => {
        const k = key === 'sizes' ? lab(key, r) : (r.id || r.name);
        const e = m.get(k) || { id: key === 'sizes' ? k : r.id, name: r.name, count: 0 };
        e.count += r.count;
        m.set(k, e);
      });
    });
    return [...m.values()].sort((a, b) => b.count - a.count);
  }

  /* ---------- Compteurs animés ---------- */
  function compte(node, val, cle, suf = '', dec = 0, animer = true) {
    if (!animer || estCalme() || val === 0) { node.textContent = frd(val, dec) + suf; return; }
    cancelAnimationFrame(rafIds[cle]);
    const t0 = performance.now(), dur = 900;
    const pas = t => {
      const x = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - x, 3);
      node.textContent = frd(val * e, dec) + suf;
      if (x < 1) rafIds[cle] = requestAnimationFrame(pas);
      else node.textContent = frd(val, dec) + suf;
    };
    node.textContent = frd(0, dec) + suf;
    rafIds[cle] = requestAnimationFrame(pas);
  }
  function majAnimClasses(entree) {
    if (estCalme()) {
      document.body.classList.remove('anim-entree', 'anim-boucle');
      return;
    }
    document.body.classList.add('anim-boucle');
    if (entree) {
      document.body.classList.remove('anim-entree');
      void document.body.offsetWidth;
      document.body.classList.add('anim-entree');
    } else {
      document.body.classList.remove('anim-entree');
    }
  }

  /* ---------- En-tête ---------- */
  function ilya(t) {
    const m = Math.max(0, Math.round((Date.now() - new Date(t)) / 60000));
    if (m < 1) return 'À l’instant';
    if (m < 60) return 'Il y a ' + m + ' min';
    const hh = Math.floor(m / 60);
    if (hh < 24) return 'Il y a ' + hh + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
    return new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Africa/Casablanca' });
  }
  function entete() {
    const bt = $('#actu'), vieux = Date.now() - new Date(D.updated) > 432e5;
    bt.hidden = false;
    bt.classList.toggle('vieux', vieux || !!MAJ_ERR);
    const pref = MAJ_ERR === 'network' ? 'Hors ligne : '
      : MAJ_ERR === 'fallback_old' ? 'Source indisponible : '
      : MAJ_ERR === 'fallback_fresh' ? 'Copie locale : '
      : MAJ_ERR === 'conflict' ? 'Conflit : '
      : MAJ_ERR === 'crypto_meta' ? 'Conflit : '
      : MAJ_ERR === 'decrypt' ? 'Clé modifiée : '
      : MAJ_ERR === 'incomplete' ? 'Données incomplètes : '
      : MAJ_ERR === 'unencrypted' ? 'Refusé (non chiffré) : '
      : vieux ? 'Ancien : ' : '';
    $('#maj').textContent = pref + ilya(D.updated);
    const detail = MAJ_ERR === 'network' ? ' · actualisation impossible (réseau)'
      : MAJ_ERR === 'fallback_old' ? ' · source principale indisponible (copie locale ancienne ignorée)'
      : MAJ_ERR === 'fallback_fresh' ? ' · source principale indisponible (copie locale utilisée)'
      : MAJ_ERR === 'conflict' ? ' · deux versions des chiffres portent la même date'
      : MAJ_ERR === 'crypto_meta' ? ' · le fichier des chiffres a changé de façon inattendue'
      : MAJ_ERR === 'decrypt' ? ' · échec du déchiffrement (recharge la page)'
      : MAJ_ERR === 'incomplete' ? ' · Données incomplètes'
      : MAJ_ERR === 'unencrypted' ? ' · fichier non chiffré refusé' : '';
    bt.title = 'Dernière mise à jour : ' + new Date(D.updated).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Casablanca' }) + detail;
  }

  /* ---------- Export CSV autonome (toujours les deux vitrines) ---------- */
  function periodeLabel() {
    return range + ' derniers jours, les deux vitrines';
  }
  function telechargerCsv() {
    const ds = days(range), a = perDay('auto'), c = perDay('cm'), totNet = perDay('all');
    const L = [...ds].reverse().map(d => ({ d, a: a[d] || 0, c: c[d] || 0, n: totNet[d] || 0, k: contacts('all', [d]).n, p: d < DEB_APPLI ? '' : appli('all', [d]).n }));
    const txt = '\ufeffJour;Auto-Manag (brut);Coach-Mass (brut);Total net;Contacts;Vers l’application\r\n' + L.map(x => [x.d, x.a, x.c, x.n, x.k, x.p].join(';')).join('\r\n') + '\r\n';
    const u = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })), l = document.createElement('a');
    l.href = u;
    l.download = 'kves-statistiques-' + iso(new Date()) + (matchMedia('(pointer: coarse)').matches ? '-M' : '-O') + '.csv';
    document.body.appendChild(l); l.click(); l.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }

  /* ---------- Gestion des 4 onglets (clavier + mémoire) ---------- */
  function allerOnglet(id, focusTab = false) {
    if (!TABS.includes(id)) id = 'resume';
    onglet = id;
    try { localStorage.setItem(TAB_KEY, id); } catch (e) {}
    const nav = $('#onglets'), idx = TABS.indexOf(id);
    nav.style.setProperty('--tab-i', String(idx));
    nav.querySelectorAll('[role="tab"]').forEach(b => {
      const actif = b.dataset.tab === id;
      b.setAttribute('aria-selected', String(actif));
      b.tabIndex = actif ? 0 : -1;
      if (actif && focusTab) b.focus();
    });
    TABS.forEach(t => { $('#panel-' + t).hidden = t !== id; });
    $('#ctl').hidden = id === 'outils';
    selBar = null;
    draw(false);
    observer();
    if (id === 'resume') ajusterFlux();
    window.scrollTo(0, 0);
  }

  $('#onglets').addEventListener('click', ev => {
    const b = ev.target.closest('[role="tab"]');
    if (b && b.dataset.tab !== onglet) allerOnglet(b.dataset.tab, false);
  });
  $('#onglets').addEventListener('keydown', ev => {
    const i = TABS.indexOf(onglet);
    let next = -1;
    if (ev.key === 'ArrowRight') next = (i + 1) % TABS.length;
    else if (ev.key === 'ArrowLeft') next = (i - 1 + TABS.length) % TABS.length;
    else if (ev.key === 'Home') next = 0;
    else if (ev.key === 'End') next = TABS.length - 1;
    if (next >= 0) { ev.preventDefault(); allerOnglet(TABS[next], true); }
  });

  $('#sel-site').addEventListener('change', ev => { site = ev.target.value; if (site !== 'all') outilVitrine = site; selBar = null; garder(); draw(false); });
  $('#sel-range').addEventListener('change', ev => { range = Number(ev.target.value); selBar = null; garder(); draw(false); });

  /* ---------- Cartes : ONGLET RÉSUMÉ ---------- */
  function heroSvg(vals) {
    const W = 600, H = 74, pad = 8, n = vals.length;
    const pts = n >= 2
      ? vals.map((v, i) => [i / (n - 1) * (W - 14), (H - pad) - v / Math.max(1, ...vals) * (H - pad * 2)])
      : [[0, H - pad], [W - 14, H - pad]];
    const dLine = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
    const last = pts[pts.length - 1];
    const wrap = h('div', 'hero-svg-wrap');
    const svg = el('svg', { class: 'hero-svg', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    svg.appendChild(el('path', { class: 'aire', d: dLine + ` V${H} H0 Z` }));
    svg.appendChild(el('path', { class: 'trace', pathLength: '1', d: dLine }));
    wrap.appendChild(svg);
    const xPct = (last[0] / W * 100).toFixed(2) + '%';
    const yPct = (last[1] / H * 100).toFixed(2) + '%';
    const phare = h('span', 'phare');
    phare.setAttribute('aria-hidden', 'true');
    phare.style.left = xPct;
    phare.style.top = yPct;
    const pt = h('span', 'point-fin');
    pt.setAttribute('aria-hidden', 'true');
    pt.style.left = xPct;
    pt.style.top = yPct;
    wrap.appendChild(phare);
    wrap.appendChild(pt);
    return wrap;
  }

  function heroCarte({ ds, tot, prev, avant, src, ct, ap, vals, animer }) {
    const c = $('#hero');
    c.replaceChildren();
    c.appendChild(heroSvg(vals));
    c.appendChild(h('p', 'hero-lbl', 'À retenir'));

    /* Source en tête des VISITES (toutes sources non directes : cohérent avec le libellé) */
    const best = src.find(x => x.fam !== 'direct');
    const dPct = avant && prev ? Math.round((tot - prev) / prev * 100) : null;

    let titre = 'Pas encore de visite sur cette période.';
    let desc = 'Partage un lien court ou une vidéo pour voir tes premiers chiffres ici.';
    if (tot > 0 && tot < PEU) {
      titre = 'Encore peu de visites : ces chiffres donnent une idée.';
      desc = fr(tot) + ' visite' + (tot > 1 ? 's' : '') + ' en ' + range + ' jours' + (best ? ', surtout via ' + best.nom : '') + '.';
    } else if (tot >= PEU) {
      const mSource = best ? best.nom : '';
      if (dPct != null && dPct >= 10) titre = 'Tes visites progressent' + (mSource ? ', surtout grâce à ' + mSource : '') + '.';
      else if (dPct != null && dPct <= -10) titre = 'Tes visites baissent cette période.';
      else titre = 'Tes visites restent stables' + (mSource ? ' (' + mSource + ' en tête)' : '') + '.';
      desc = fr(tot) + ' visites en ' + range + ' jours' + (dPct != null && dPct !== 0 ? ', soit ' + Math.abs(dPct) + ' % de ' + (dPct > 0 ? 'plus' : 'moins') + ' que les ' + range + ' jours d’avant.' : '.');
    }
    c.appendChild(h('h2', '', titre));
    c.appendChild(h('p', 'hero-desc', desc));

    const act = h('div', 'hero-action');
    act.appendChild(h('p', 'hero-lbl', 'À faire maintenant'));
    let conseil = 'Crée un lien propre pour ta prochaine vidéo afin de suivre ce qu’elle t’apporte.';
    if (tot >= PEU && ap.taux != null && ap.taux < 20) {
      const _tArr = Math.round(ap.taux);
      conseil = 'Montre le bouton « Ouvrir l’application » dans ta prochaine vidéo : ' + (ap.taux === 0 ? 'personne ne l’utilise encore.' : _tArr === 0 ? 'moins de 1 visiteur sur 100 l’utilise.' : _tArr === 1 ? '1 visiteur sur 100 seulement l’utilise.' : frd(ap.taux, 0) + ' visiteurs sur 100 seulement l’utilisent.');
    } else if (tot >= PEU && ct.n === 0) {
      conseil = 'Termine ta prochaine publication par une invitation claire à t’écrire.';
    } else if (tot >= PEU) {
      const di = src.find(x => x.fam === 'direct'), st = sum(src.map(x => x.count));
      if (di && st >= PEU && di.count / st > 0.4) {
        conseil = pct(di.count, st) + ' % des visites n’ont pas de provenance : utilise un lien court différent sur chaque réseau.';
      }
    }
    act.appendChild(h('p', 'act-txt', conseil));
    const bt = h('button', 'btn-blanc', 'Préparer le lien de la vidéo');
    bt.type = 'button';
    bt.onclick = () => {
      allerOnglet('videos', false);
      const inp = $('#video-form input[type="text"]');
      if (inp) inp.focus();
    };
    act.appendChild(bt);
    c.appendChild(act);
    void animer;
  }

  function iconeSvg(type) {
    const svg = el('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
    if (type === 'oeil') {
      svg.appendChild(el('path', { d: 'M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z' }));
      svg.appendChild(el('circle', { cx: '12', cy: '12', r: '2.8' }));
    } else if (type === 'tel') {
      svg.appendChild(el('rect', { x: '7', y: '2.5', width: '10', height: '19', rx: '2.5' }));
      svg.appendChild(el('path', { d: 'M11 18h2' }));
    } else {
      svg.appendChild(el('path', { d: 'M4 5h16v11H10l-5 4v-4H4z' }));
    }
    return svg;
  }

  function ajusterFlux() {
    document.querySelectorAll('.flux-piste').forEach(p => {
      const w = Math.max(40, p.clientWidth - 8);
      p.style.setProperty('--dx', w + 'px');
    });
  }

  function cheminCarte(ds, tot, ct, ap, animer) {
    const c = $('#chemin');
    c.replaceChildren(h('h2', '', 'Le chemin de tes visiteurs'));
    if (!tot) { c.appendChild(h('p', 'empty', 'Pas encore de visite sur cette période.')); return; }

    /* Points animés suivant les vrais taux, masqués sous 30 visites (règle README maquette-v2) */
    const flux = h('div', 'flux');
    flux.setAttribute('aria-hidden', 'true');
    flux.appendChild(h('div', 'flux-ligne'));
    if (tot >= PEU && !estCalme()) {
      const p1 = h('div', 'flux-piste p1'), p2 = h('div', 'flux-piste p2');
      const tauxAp = ap.taux == null ? 0 : Math.min(100, Math.max(0, ap.taux));
      const pass1 = tauxAp > 0 ? Math.max(1, Math.min(10, Math.round(tauxAp / 10))) : 0;
      for (let i = 0; i < 10; i++) {
        const pt = h('span', 'flux-pt ' + (i < pass1 ? 'passe' : 'perdu1'));
        pt.style.animationDelay = (i * 0.7).toFixed(1) + 's';
        p1.appendChild(pt);
      }
      const tauxCt = ap.n > 0 ? Math.min(100, Math.max(0, ct.n / ap.n * 100)) : 0;
      const pass2 = tauxCt > 0 ? Math.max(1, Math.min(7, Math.round(tauxCt / 14))) : 0;
      for (let i = 0; i < 7; i++) {
        const pt = h('span', 'flux-pt ' + (i < pass2 ? 'passe' : 'perdu2'));
        pt.style.animationDelay = (0.5 + i * 1.0).toFixed(1) + 's';
        p2.appendChild(pt);
      }
      flux.appendChild(p1);
      flux.appendChild(p2);
    }
    const e1 = h('div', 'flux-etape e1'); e1.appendChild(iconeSvg('oeil'));
    const e2 = h('div', 'flux-etape e2' + (tot >= PEU ? ' arrivee' : '')); e2.appendChild(iconeSvg('tel'));
    const e3 = h('div', 'flux-etape e3' + (tot >= PEU ? ' arrivee' : '')); e3.appendChild(iconeSvg('msg'));
    flux.appendChild(e1); flux.appendChild(e2); flux.appendChild(e3);
    c.appendChild(flux);
    requestAnimationFrame(ajusterFlux);

    const tauxCtTot = tot ? Math.min(100, ct.n / tot * 100) : 0;
    const tauxApTot = ap.taux == null ? null : Math.min(100, ap.taux);
    const avantAp = ds[0] < DEB_APPLI;
    const fmtRate = (v, noteAp = false) => v == null ? 'depuis le 19 déc.' : frd(v, v > 0 && v < 10 ? 1 : 0) + ' sur 100' + (noteAp && avantAp ? ' (depuis le 19 déc.)' : '');
    const liste = h('div', 'chemin-liste');
    const items = [
      ['Visitent la vitrine', null, tot, 100, 'navy'],
      ['Ouvrent l’application', fmtRate(tauxApTot, true), ap.n, tauxApTot || 0, 'green'],
      ['T’écrivent', fmtRate(tauxCtTot), ct.n, tauxCtTot, 'green']
    ];
    items.forEach(([lbl, rt, val, width, col], idx) => {
      const bloc = h('div');
      const t = h('div', 'chemin-tete');
      const left = h('span', '', lbl);
      if (rt) left.appendChild(h('span', 'ratio', rt));
      const num = h('strong');
      compte(num, val, 'ch' + idx, '', 0, animer);
      t.appendChild(left); t.appendChild(num);
      const piste = h('div', 'piste');
      const bar = h('span', 'bx ' + col);
      bar.style.width = (val > 0 ? Math.max(3, width) : 0) + '%';
      piste.appendChild(bar);
      bloc.appendChild(t); bloc.appendChild(piste);
      liste.appendChild(bloc);
    });
    c.appendChild(liste);
    if (tot < PEU) c.appendChild(h('p', 'note', 'Moins de ' + PEU + ' visites : ces chiffres peuvent encore beaucoup bouger.'));
  }

  function seriesGraph(ds) {
    const m = perDay(site);
    if (range !== 90) {
      return {
        titre: 'Visites par jour',
        sem: false,
        pts: ds.map(d => ({
          d,
          val: m[d] || 0,
          court: new Date(d + 'T00:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
          long: new Date(d + 'T00:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
        }))
      };
    }
    /* 13 semaines complètes de 7 jours (91 j) pour éviter une dernière semaine tronquée à 6 j (revue Claude 6510910137) */
    const wDs = days(91), pts = [];
    for (let i = 0; i < wDs.length; i += 7) {
      const chunk = wDs.slice(i, i + 7);
      const last = chunk[chunk.length - 1];
      const lbl = new Date(last + 'T00:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
      pts.push({
        d: last,
        val: sum(chunk.map(day => m[day] || 0)),
        court: lbl,
        long: 'Semaine au ' + lbl
      });
    }
    return { titre: 'Visites par semaine', sem: true, pts };
  }

  function courbeCarte(ds) {
    const c = $('#courbe');
    const ouvert = !!c.querySelector('#jours details[open]');
    c.replaceChildren();
    const s = seriesGraph(ds), pts = s.pts, dernier = pts.length - 1;
    const max = Math.max(0, ...pts.map(p => p.val));
    const maxI = pts.findIndex(p => p.val === max && max > 0);
    if (selBar == null || selBar > dernier) selBar = dernier;

    const tete = h('div', 'tete');
    tete.appendChild(h('h2', '', s.titre));
    const bv = h('span', 'bulle-val');
    bv.setAttribute('aria-live', 'polite');
    tete.appendChild(bv);
    c.appendChild(tete);

    const majBulle = i => {
      const p = pts[i] || pts[dernier];
      const lib = i === dernier ? (s.sem ? 'Cette semaine' : 'Aujourd’hui') : p.court;
      bv.replaceChildren(document.createTextNode(lib + ' : '), h('strong', '', fr(p.val)));
      graph.querySelectorAll('.barre-btn').forEach((btn, idx) => { btn.tabIndex = idx === i ? 0 : -1; });
      graph.querySelectorAll('.by').forEach((elB, idx) => {
        elB.classList.toggle('sel', idx === i && i !== dernier);
      });
    };

    if (!max) {
      c.appendChild(h('p', 'empty', 'Pas encore de visite sur cette période.'));
      return;
    }
    const estSouris = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    c.appendChild(h('p', 'sous-t', estSouris
      ? 'Passe la souris sur les barres ou utilise les flèches du clavier.'
      : 'Glisse ton doigt sur les barres ou utilise les flèches du clavier.'));

    const graph = h('div', 'graph');
    graph.setAttribute('role', 'group');
    graph.setAttribute('aria-label', s.titre + ' sur ' + (s.sem ? '13 semaines' : range + ' jours'));
    pts.forEach((p, i) => {
      const bt = h('button', 'barre-btn');
      bt.type = 'button';
      bt.tabIndex = i === selBar ? 0 : -1;
      bt.setAttribute('aria-label', p.long + ' : ' + fr(p.val) + ' visite' + (p.val > 1 ? 's' : ''));
      const bar = h('span', 'by' + (p.val === 0 ? ' vide' : i === maxI ? ' max' : i === dernier ? ' now' : ''));
      bar.style.height = (p.val > 0 ? Math.max(4, Math.round(p.val / max * 100)) : 2) + '%';
      bar.style.animationDelay = (i * 0.5 / Math.max(1, pts.length)).toFixed(3) + 's';
      bt.appendChild(bar);
      bt.addEventListener('focus', () => { selBar = i; majBulle(i); });
      bt.addEventListener('click', () => { selBar = i; majBulle(i); });
      bt.addEventListener('keydown', ev => {
        const bts = [...graph.querySelectorAll('.barre-btn')];
        if (ev.key === 'ArrowRight' && i < dernier) { ev.preventDefault(); bts[i + 1].focus(); }
        else if (ev.key === 'ArrowLeft' && i > 0) { ev.preventDefault(); bts[i - 1].focus(); }
        else if (ev.key === 'Home') { ev.preventDefault(); bts[0].focus(); }
        else if (ev.key === 'End') { ev.preventDefault(); bts[dernier].focus(); }
      });
      graph.appendChild(bt);
    });
    const pointerPick = ev => {
      const r = graph.getBoundingClientRect();
      if (!r.width) return;
      const i = Math.min(dernier, Math.max(0, Math.floor((ev.clientX - r.left) / r.width * pts.length)));
      if (i !== selBar) { selBar = i; majBulle(i); }
    };
    graph.addEventListener('pointerdown', pointerPick);
    graph.addEventListener('pointermove', ev => { if (ev.buttons || ev.pointerType === 'mouse' || ev.pointerType === 'touch') pointerPick(ev); });
    graph.addEventListener('pointerleave', () => { selBar = dernier; majBulle(dernier); });
    c.appendChild(graph);
    majBulle(selBar);

    const pied = h('div', 'graph-pied');
    pied.appendChild(h('span', '', pts[0].court));
    if (maxI >= 0) pied.appendChild(h('span', '', 'Record : ' + fr(max) + ', ' + (maxI === dernier && s.sem ? 'cette semaine' : 'le ' + pts[maxI].court)));
    pied.appendChild(h('span', '', pts[dernier].court));
    c.appendChild(pied);

    /* Tableau des valeurs accessible au clavier */
    const jBox = h('div'); jBox.id = 'jours';
    const dt = h('details'); dt.open = ouvert;
    dt.appendChild(h('summary', '', 'Voir le tableau des valeurs'));
    const z = h('div', 'defile'); z.tabIndex = 0; z.setAttribute('role', 'region'); z.setAttribute('aria-label', 'Chiffres jour par jour');
    const a = perDay('auto'), cm = perDay('cm'), totNet = perDay('all');
    const t = h('table', 't jours'), hd = h('tr');
    ['Jour', 'Auto-Manag (brut)', 'Coach-Mass (brut)', 'Total net', 'Contacts', 'Appli'].forEach(lbl => { const th = h('th', '', lbl); th.scope = 'col'; hd.appendChild(th); });
    const thd = h('thead'); thd.appendChild(hd); t.appendChild(thd);
    const tb = h('tbody');
    [...ds].reverse().forEach(d => {
      const tr = h('tr');
      const rth = h('th', '', new Date(d + 'T00:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' }));
      rth.scope = 'row'; tr.appendChild(rth);
      const vals = [a[d] || 0, cm[d] || 0, totNet[d] || 0, contacts('all', [d]).n, d < DEB_APPLI ? null : appli('all', [d]).n];
      vals.forEach(v => tr.appendChild(h('td', v ? '' : 'zero', v == null ? '–' : fr(v))));
      tb.appendChild(tr);
    });
    t.appendChild(tb); z.appendChild(t); dt.appendChild(z);
    dt.appendChild(h('p', 'note', 'Auto-Manag et Coach-Mass sont bruts ; Total net déduit les passages d’une vitrine à l’autre.'));
    jBox.appendChild(dt);
    c.appendChild(jBox);
  }

  /* Objectif du mois (formulaire et sauvegarde GitHub API inchangés) */
  const OBJ_LOC = 'kves-objectifs', GH_KEY = 'kves-gh', GH_API = 'https://api.github.com/repos/DarkAngelDaoud/KVES-Auto-Manag-Vitrine/contents/objectifs.json';
  try { const l = JSON.parse(localStorage.getItem(OBJ_LOC) || 'null'); if (l && l.visites_par_mois != null) OBJ = l; } catch (e) {}
  const b64u = t => btoa(String.fromCharCode(...new TextEncoder().encode(t)));
  async function enregistrerPartout(o, cle) {
    const hd = { Authorization: 'Bearer ' + cle, Accept: 'application/vnd.github+json' };
    const r = await fetch(GH_API + '?ref=main', { headers: hd });
    if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'clé GitHub refusée' : 'GitHub ' + r.status);
    const sha = (await r.json()).sha;
    const p = await fetch(GH_API, {
      method: 'PUT',
      headers: { ...hd, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Objectifs du mois modifiés depuis le tableau', sha, branch: 'main', content: b64u(JSON.stringify(o, null, 2) + '\n') })
    });
    if (!p.ok) throw new Error(p.status === 401 || p.status === 403 ? 'clé GitHub refusée' : 'GitHub ' + p.status);
  }
  function objectifForm(c, init) {
    const f = h('form', 'obj-form'); f.noValidate = true;
    const lireCle = () => { try { localStorage.removeItem(GH_KEY); return sessionStorage.getItem(GH_KEY) || ''; } catch (e) { return ''; } };
    const cle = lireCle();
    const champ = (lbl, val) => {
      const l = h('label', '', lbl), i = document.createElement('input');
      i.type = 'number'; i.min = '0'; i.step = '1'; i.inputMode = 'numeric'; i.value = val == null ? '' : val;
      l.appendChild(i); f.appendChild(l); return i;
    };
    const iv = champ('Visites par mois', init ? init.v : ((OBJ && OBJ.visites_par_mois) || ''));
    const ic = champ('Contacts par mois', init ? init.cc : ((OBJ && OBJ.contacts_par_mois) || ''));
    const d = h('details', 'partout');
    if (init && init.openDetails) d.open = true;
    d.appendChild(h('summary', '', cle ? 'Enregistré aussi sur tous tes appareils ✓' : 'Appliquer aussi sur tous tes appareils'));
    const lk = h('label', '', 'Clé GitHub (à coller une seule fois)');
    const ik = document.createElement('input'); ik.type = 'password'; ik.autocomplete = 'off'; ik.placeholder = cle ? 'déjà enregistrée sur cet appareil' : 'github_pat_…';
    lk.appendChild(ik); d.appendChild(lk);
    if (cle) {
      const ou = h('button', 'lien-btn', 'Oublier la clé sur cet appareil'); ou.type = 'button';
      ou.onclick = () => {
        try { sessionStorage.removeItem(GH_KEY); localStorage.removeItem(GH_KEY); } catch (e) {}
        objectifCarte(false, true, { v: iv.value, cc: ic.value, openDetails: true });
      };
      d.appendChild(ou);
    }
    f.appendChild(d);
    const bas = h('div', 'obj-act');
    const an = h('button', 'btn-sec', 'Annuler'); an.type = 'button'; an.onclick = () => { EDIT = false; objectifCarte(false); };
    const ok = h('button', 'btn-prim', 'Enregistrer'); ok.type = 'submit';
    bas.appendChild(an); bas.appendChild(ok);
    const msg = h('p', 'note'); msg.setAttribute('role', 'status');
    f.appendChild(bas); f.appendChild(msg);
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const v = Math.max(0, parseInt(iv.value, 10) || 0), cc = Math.max(0, parseInt(ic.value, 10) || 0);
      if (!v && !cc) { msg.textContent = 'Indique au moins un objectif.'; return; }
      const o = { visites_par_mois: v, contacts_par_mois: cc }, k = ik.value.trim() || lireCle();
      OBJ = o; try { localStorage.setItem(OBJ_LOC, JSON.stringify(o)); } catch (e) {}
      if (!k) { EDIT = false; objectifCarte(false); $('#objectif .etat-obj').textContent = 'Enregistré sur cet appareil.'; return; }
      ok.disabled = true; msg.textContent = 'Enregistrement…';
      try {
        await enregistrerPartout(o, k);
        try { if (ik.value.trim()) sessionStorage.setItem(GH_KEY, k); localStorage.removeItem(OBJ_LOC); } catch (e) {}
        EDIT = false; objectifCarte(false); $('#objectif .etat-obj').textContent = 'Enregistré partout ✓';
      } catch (e) {
        ok.disabled = false; msg.textContent = 'Enregistré sur cet appareil seulement : ' + e.message + '.';
      }
    });
    c.appendChild(f);
    if (init && init.openDetails) d.querySelector('summary').focus();
    else iv.focus();
  }
  function objectifCarte(animer = true, forcer = false, init = null) {
    const c = $('#objectif');
    if (EDIT && !forcer && c.querySelector('form')) return;
    c.replaceChildren();
    const now = new Date(), moisNom = now.toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' });
    const tete = h('div', 'tete');
    tete.appendChild(h('h2', '', (/^[aeiouyéèêàîôù]/i.test(moisNom) ? 'Objectif d’' : 'Objectif de ') + moisNom));
    if (!EDIT && OBJ && (OBJ.visites_par_mois || OBJ.contacts_par_mois)) {
      const mod = h('button', 'lien-btn', 'Modifier'); mod.type = 'button';
      mod.onclick = () => { EDIT = true; objectifCarte(false); };
      tete.appendChild(mod);
    }
    c.appendChild(tete);
    if (EDIT) { objectifForm(c, init); return; }
    if (!OBJ || !(OBJ.visites_par_mois || OBJ.contacts_par_mois)) {
      const b = h('button', 'btn-prim', 'Fixer un objectif'); b.type = 'button';
      b.onclick = () => { EDIT = true; objectifCarte(false); };
      c.appendChild(b); return;
    }
    const mois = iso(now).slice(0, 7), joursMois = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate(), jr = now.getUTCDate();
    const resteJ = Math.max(1, joursMois - jr + 1);
    const pm = perDay('all'); let vis = 0; for (const d in pm) if (d.startsWith(mois)) vis += pm[d];
    let con = 0; (D.hits || []).forEach(x => { if (x.event && typeContact(x.path)) statsValides(x).forEach(d => { if (String(d.day).startsWith(mois)) con += d.daily || 0; }); });
    const liste = h('div', 'obj-liste');
    [[vis, OBJ.visites_par_mois, 'visites', 'green', true], [con, OBJ.contacts_par_mois, 'contacts', 'navy', false]].forEach(([v, o, lbl, col, avecReflet], idx) => {
      if (!o) return;
      const bloc = h('div'), p = Math.min(100, Math.round(v / o * 100));
      const ln = h('div', 'obj-ligne');
      const left = h('span'); const num = h('strong'); compte(num, v, 'obj' + idx, '', 0, animer);
      left.appendChild(num); left.appendChild(document.createTextNode(' ' + lbl + ' sur ' + fr(o)));
      const rt = h('span', 'pct' + (v >= o ? ' ok' : '')); compte(rt, p, 'objp' + idx, ' %', 0, animer);
      ln.appendChild(left); ln.appendChild(rt); bloc.appendChild(ln);
      const piste = h('div', 'piste obj');
      const bx = h('span', 'bx ' + col + (avecReflet && v > 0 ? ' reflet' : ''));
      bx.style.width = (v > 0 ? Math.max(3, p) : 0) + '%';
      piste.appendChild(bx); bloc.appendChild(piste);
      if (idx === 0) {
        bloc.appendChild(h('p', 'note', v >= o ? 'Bravo, objectif atteint.' : 'Il en manque ' + fr(o - v) + ', soit ' + fr(Math.ceil((o - v) / resteJ)) + ' par jour.'));
      }
      liste.appendChild(bloc);
    });
    c.appendChild(liste);
    c.appendChild(h('p', 'note etat-obj', ''));
  }

  /* ---------- Cartes : ONGLET PROVENANCE ---------- */
  function sourcesCarte(src, animer) {
    const c = $('#sources'); c.replaceChildren();
    const cr = contactsParCanal();
    const rows = src.map(x => ({ ...x, c: cr[x.cle] || 0 }));
    /* Se limiter aux réseaux sociaux pour le conseil « Publie d'abord sur… » (revue Claude 6510910137) */
    const best = rows.find(x => x.fam === 'social');
    const maxContacts = Math.max(0, ...rows.map(x => x.c));
    const aussiContacts = !!(best && best.c > 0 && best.c >= maxContacts);
    const incomplet = !refsPeriode || !contactsPeriode;
    const perTxt = range + ' derniers jours' + (incomplet ? ', données par canal incomplètes' : '');
    c.appendChild(h('h2', 'grand', best ? 'Publie d’abord sur ' + best.nom + '.' : 'D’où viennent tes visiteurs ?'));
    c.appendChild(h('p', 'sous-t', best
      ? 'C’est le réseau qui t’amène le plus de visites' + (aussiContacts ? ' et de contacts' : '') + ' (' + perTxt + ').'
      : 'Visites et contacts par canal · ' + perTxt));
    if (incomplet) {
      c.appendChild(h('p', 'note', 'Certaines références sur ' + range + ' jours ne sont pas disponibles : les données de 90 jours ne sont pas mélangées dans cette vue.'));
    }
    if (!rows.length) { c.appendChild(h('p', 'empty', 'Pas encore de provenance sur cette période. Partage tes liens courts dans l’onglet Outils.')); return; }

    const mx = Math.max(1, ...rows.map(x => x.count));
    const t = h('table', 't'), hd = h('tr');
    [['Canal'], ['Visites'], ['Contacts']].forEach(([lbl]) => { const th = h('th', '', lbl); th.scope = 'col'; hd.appendChild(th); });
    const thd = h('thead'); thd.appendChild(hd); t.appendChild(thd);
    const tb = h('tbody');
    rows.slice(0, 8).forEach((x, i) => {
      const tr = h('tr', i === 0 && x.fam !== 'direct' ? 'premier' : x.fam === 'direct' ? 'dim' : '');
      const th = h('th'); th.scope = 'row';
      th.appendChild(h('div', '', x.nom));
      const p = h('div', 'piste mini');
      const bx = h('span', 'bx ' + (i === 0 && x.fam !== 'direct' ? 'green reflet' : x.fam === 'direct' ? 'muted' : 'navy'));
      bx.style.width = Math.max(3, x.count / mx * 100) + '%';
      bx.style.animationDelay = ((i + 1) * 0.07).toFixed(2) + 's';
      p.appendChild(bx); th.appendChild(p);
      const tdV = h('td'); compte(tdV, x.count, 'src' + i, '', 0, animer);
      const tdC = h('td', i === 0 && x.c > 0 ? 'pos' : '', fr(x.c));
      tr.appendChild(th); tr.appendChild(tdV); tr.appendChild(tdC); tb.appendChild(tr);
    });
    t.appendChild(tb); c.appendChild(t);

    const vus = new Set(rows.map(x => x.cle));
    const absents = RS.filter(([k]) => !vus.has(k) && k !== 'google-profil').map(x => x[1]);
    if (absents.length) {
      c.appendChild(h('p', 'note', 'Rien encore via ' + (absents.length > 5 ? absents.slice(0, 4).join(', ') + ' et ' + (absents.length - 4) + ' autres' : absents.join(', ')) + '.'));
    }
  }

  function compareCarte(ds) {
    const c = $('#compare'); c.replaceChildren(h('h2', '', 'Les deux vitrines'));
    const data = ['auto', 'cm'].map(s => {
      const m = perDay(s);
      return { s, v: sum(ds.map(d => m[d] || 0)), a: appli(s, ds).n, k: contacts(s, ds).n };
    });
    const t = h('table', 't cmp'), hd = h('tr');
    const blank = h('th'); blank.scope = 'col'; hd.appendChild(blank);
    data.forEach(x => { const th = h('th', '', COUL[x.s]); th.scope = 'col'; hd.appendChild(th); });
    const thd = h('thead'); thd.appendChild(hd); t.appendChild(thd);
    const tb = h('tbody');
    [['Visites (brut)', x => x.v], ['Vers l’application', x => x.a], ['Contacts', x => x.k]].forEach(([lbl, f]) => {
      const tr = h('tr'), th = h('th', '', lbl); th.scope = 'row'; tr.appendChild(th);
      const vals = data.map(f);
      data.forEach((x, i) => tr.appendChild(h('td', vals[i] > vals[1 - i] ? 'mieux' : '', fr(vals[i]))));
      tb.appendChild(tr);
    });
    t.appendChild(tb); c.appendChild(t);
    const np = passages('auto', ds) + passages('cm', ds), totAll = sum(ds.map(d => perDay('all')[d] || 0)), totBrut = data[0].v + data[1].v;
    if (np) {
      c.appendChild(h('p', 'note', fr(np) + ' visiteur' + (np > 1 ? 's ont' : ' a') + ' vu les deux : total sans compter deux fois la même personne : ' + fr(totAll) + ' (somme brute : ' + fr(totBrut) + ').'));
    } else {
      c.appendChild(h('p', 'note', 'Total sans compter deux fois la même personne : ' + fr(totAll) + ' visite' + (totAll > 1 ? 's' : '') + '.'));
    }
  }

  function quandCarte(ds) {
    const c = $('#quand'); c.replaceChildren(h('h2', '', 'Le meilleur moment pour publier'));
    const set = new Set(ds), j = Array(7).fill(0), hr = Array(24).fill(0); let avecH = false;
    (D.hits || []).forEach(x => {
      const g = !x.event && match(x.path || '', site) ? 1 : x.event && site === 'all' && versSite(x.path) ? -1 : 0;
      if (!g) return;
      statsValides(x).forEach(d => {
        if (!set.has(d.day)) return;
        const w = (new Date(d.day + 'T00:00:00Z').getUTCDay() + 6) % 7;
        j[w] += g * (d.daily || 0);
        if (Array.isArray(d.hourly)) { avecH = true; d.hourly.forEach((v, i) => { if (i < 24) hr[i] += g * (v || 0); }); }
      });
    });
    j.forEach((v, i) => { j[i] = Math.max(0, v); });
    hr.forEach((v, i) => { hr[i] = Math.max(0, v); });
    if (!sum(j)) { c.appendChild(h('p', 'empty', 'Pas encore de visite sur cette période.')); return; }

    const bj = j.indexOf(Math.max(...j)), bh = hr.indexOf(Math.max(...hr));
    const capJ = JOURS_L[bj][0].toUpperCase() + JOURS_L[bj].slice(1);
    c.appendChild(h('p', 'moment', capJ + (avecH && sum(hr) ? ', vers ' + bh + ' h' : '')));

    const mxJ = Math.max(1, ...j), bars = h('div', 'semaine-bars');
    bars.setAttribute('role', 'img');
    bars.setAttribute('aria-label', 'Visites par jour de la semaine, maximum le ' + JOURS_L[bj]);
    j.forEach((v, i) => {
      const b = h('span', 'by' + (i === bj && v > 0 ? ' top' : v ? '' : ' vide'));
      b.style.height = (v > 0 ? Math.max(8, Math.round(v / mxJ * 100)) : 4) + '%';
      b.style.animationDelay = (i * 0.06).toFixed(2) + 's';
      bars.appendChild(b);
    });
    const lbls = h('div', 'semaine-lbls');
    JOURS.forEach((l, i) => lbls.appendChild(h('span', i === bj ? 'top' : '', l)));
    c.appendChild(bars); c.appendChild(lbls);

    if (avecH && sum(hr)) {
      c.appendChild(h('h3', 'mini-t', 'Par heure'));
      const W = 300, H = 68, mxH = Math.max(1, ...hr), bw = W / 24;
      const svg = el('svg', { class: 'mini', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Visites par heure, pic vers ' + bh + ' h' });
      hr.forEach((x, i) => {
        const hh = Math.max(x ? 3 : 1.5, (H - 18) * x / mxH);
        const r = el('rect', { x: (i * bw + bw * 0.14).toFixed(1), y: (H - 16 - hh).toFixed(1), width: (bw * 0.72).toFixed(1), height: hh.toFixed(1), rx: 2, class: 'bar ' + (i === bh && x ? 'top' : x ? '' : 'vide') });
        r.style.animationDelay = (i * 0.02).toFixed(2) + 's';
        svg.appendChild(r);
        if (i % 6 === 0) svg.appendChild(el('text', { x: (i * bw).toFixed(1), y: H - 3, class: 'ax' }, i + ' h'));
      });
      c.appendChild(svg);
    }
  }

  function listsCarte() {
    const c = $('#lists'); c.replaceChildren();
    const tete = h('div', 'tete');
    tete.appendChild(h('h2', '', 'Pays et appareils'));
    tete.appendChild(h('span', 'note', '90 derniers jours'));
    c.appendChild(tete);
    const locs = siteList('locations').filter(x => x.count > 0);
    const devs = siteList('sizes').filter(x => x.count > 0);
    if (!locs.length && !devs.length) { c.appendChild(h('p', 'empty', 'Pas encore de données.')); return; }

    const g = h('div', 'pays-grille');
    const colL = h('div', 'pays-col');
    if (!locs.length) colL.appendChild(h('p', 'autre', 'Pas de pays'));
    else {
      const ttL = sum(locs.map(x => x.count)), top2 = locs.slice(0, 2), resteL = sum(locs.slice(2).map(x => x.count));
      top2.forEach(x => { const p = h('p'); p.appendChild(h('span', '', lab('locations', x))); p.appendChild(h('strong', '', pct(x.count, ttL) + ' %')); colL.appendChild(p); });
      if (resteL > 0) { const p = h('p', 'autre'); p.appendChild(h('span', '', 'Autres')); p.appendChild(h('strong', '', pct(resteL, ttL) + ' %')); colL.appendChild(p); }
    }
    const colD = h('div', 'pays-col');
    if (!devs.length) colD.appendChild(h('p', 'autre', 'Pas d’appareil'));
    else {
      const ttD = sum(devs.map(x => x.count)), top2D = devs.slice(0, 2), resteD = sum(devs.slice(2).map(x => x.count));
      top2D.forEach(x => { const p = h('p'); p.appendChild(h('span', '', x.id)); p.appendChild(h('strong', '', pct(x.count, ttD) + ' %')); colD.appendChild(p); });
      if (resteD > 0) { const p = h('p', 'autre'); p.appendChild(h('span', '', 'Autres')); p.appendChild(h('strong', '', pct(resteD, ttD) + ' %')); colD.appendChild(p); }
    }
    g.appendChild(colL); g.appendChild(colD); c.appendChild(g);
  }

  /* ---------- Cartes : ONGLET VIDÉOS ---------- */
  function videosCarte(animer) {
    const c = $('#videos'); c.replaceChildren();
    const V = videos();
    if (!V.length) {
      c.appendChild(h('h2', 'grand', 'Aucune vidéo suivie'));
      if (!videosPeriode) {
        c.appendChild(h('p', 'note', 'Certaines références sur ' + range + ' jours ne sont pas disponibles : les données de 90 jours ne sont pas mélangées dans cette vue.'));
      }
      c.appendChild(h('p', 'empty', 'Crée un lien juste en dessous et place-le dans ta bio ou ta description pour mesurer chaque vidéo.'));
      return;
    }
    const top = V[0];
    c.appendChild(h('h2', 'grand', '« ' + top.titre + ' » marche le mieux.'));
    c.appendChild(h('p', 'sous-t', top.c > 0 ? 'Fais une suite : c’est la vidéo qui amène le plus de contacts.' : 'C’est ta vidéo la plus visitée sur la période.'));
    if (!videosPeriode) {
      c.appendChild(h('p', 'note', 'Certaines références sur ' + range + ' jours ne sont pas disponibles : les données de 90 jours ne sont pas mélangées dans cette vue.'));
    }

    const mx = Math.max(1, ...V.map(x => x.v));
    const ol = h('ol', 'vliste');
    V.slice(0, 8).forEach((x, i) => {
      const li = h('li');
      const t = h('div', 'vitem-tete');
      const left = h('span');
      left.appendChild(h('strong', '', x.titre));
      left.appendChild(h('span', 'vmeta', x.reseau + ' · ' + x.vitrine));
      const right = h('span', 'vn');
      const nv = h('strong'); compte(nv, x.v, 'vid' + i, '', 0, animer);
      right.appendChild(nv); right.appendChild(h('span', '', 'visite' + (x.v > 1 ? 's' : '')));
      t.appendChild(left); t.appendChild(right);
      const piste = h('div', 'piste fine');
      const bx = h('span', 'bx ' + (i === 0 ? 'green reflet' : 'navy'));
      bx.style.width = (x.v > 0 ? Math.max(4, x.v / mx * 100) : 0) + '%';
      bx.style.animationDelay = (i * 0.1).toFixed(2) + 's';
      piste.appendChild(bx);
      const st = h('p', 'vstats');
      st.appendChild(h('strong', '', fr(x.a)));
      st.appendChild(document.createTextNode(' vers l’application, '));
      st.appendChild(h('strong', '', fr(x.c)));
      st.appendChild(document.createTextNode(' contact' + (x.c > 1 ? 's' : '')));
      li.appendChild(t); li.appendChild(piste); li.appendChild(st);
      ol.appendChild(li);
    });
    c.appendChild(ol);
  }

  function videoFormCarte() {
    const c = $('#video-form');
    /* Ne jamais effacer un champ en cours de saisie (règle README maquette-v2) */
    if (c.querySelector('input')) return;
    c.replaceChildren(h('h2', '', 'Suivre une nouvelle vidéo'), h('p', 'sous-t', 'Ce nom te sert de repère : il apparaît seulement dans le lien, pas sur ta vidéo.'));
    const f = h('div', 'champ-stack');
    const lNom = h('label', '', 'Nom de la vidéo');
    const iNom = document.createElement('input');
    iNom.type = 'text'; iNom.maxLength = 40; iNom.autocomplete = 'off'; iNom.placeholder = 'Ex. facture en 20 secondes'; iNom.value = CREA.n;
    lNom.appendChild(iNom); f.appendChild(lNom);

    const deux = h('div', 'champ-deux');
    const sel = (lbl, opts, val, on) => {
      const l = h('label', '', lbl), s = document.createElement('select');
      opts.forEach(([v, t]) => { const o = h('option', '', t); o.value = v; s.appendChild(o); });
      s.value = val; s.addEventListener('change', () => { on(s.value); maj(); });
      l.appendChild(s); deux.appendChild(l);
    };
    sel('Réseau', RS.filter(x => !/whatsapp|google/.test(x[0])).map(x => [x[0], x[1]]), CREA.r, v => { CREA.r = v; });
    sel('Vitrine', [['auto', 'Auto-Manag'], ['cm', 'Coach-Mass']], CREA.v, v => { CREA.v = v; });
    f.appendChild(deux);

    const preview = h('p', 'apercu-lien'); preview.setAttribute('aria-live', 'polite');
    const bt = h('button', 'btn-prim', 'Copier le lien'); bt.type = 'button';
    let url = '';
    const maj = () => {
      const n = slug(CREA.n).slice(0, 39 - CREA.r.length).replace(/-+$/, '');
      url = n && !GEN.has(n) ? URL_V[CREA.v] + '?ref=' + CREA.r + '-' + n : '';
      preview.textContent = url ? '…/?ref=' + CREA.r + '-' + n : 'Écris un nom pour voir le lien.';
      preview.title = url;
      bt.disabled = !url;
    };
    iNom.addEventListener('input', () => { CREA.n = iNom.value; bt.classList.remove('ok'); bt.textContent = 'Copier le lien'; maj(); });
    bt.onclick = async () => {
      if (!url) return;
      try {
        await navigator.clipboard.writeText(url);
        bt.classList.add('ok');
        bt.replaceChildren(h('span', 'coche', 'Lien copié ✓'));
      } catch (e) { bt.textContent = 'Copie impossible'; }
      clearTimeout(lienCopieTimer);
      lienCopieTimer = setTimeout(() => { bt.classList.remove('ok'); bt.textContent = 'Copier le lien'; }, 2200);
    };
    f.appendChild(preview); f.appendChild(bt);
    c.appendChild(f);
    maj();
  }

  /* ---------- Cartes : ONGLET OUTILS ---------- */
  function outilVitrineCarte() {
    const c = $('#outil-vitrine'); c.replaceChildren(h('h2', 'grand', 'Pour quelle vitrine ?'));
    const g = h('div', 'choix-grille');
    [['auto', 'Auto-Manag'], ['cm', 'Coach-Mass']].forEach(([v, lbl]) => {
      const b = h('button', 'choix-btn', lbl); b.type = 'button';
      b.setAttribute('aria-pressed', String(outilVitrine === v));
      b.onclick = () => {
        if (outilVitrine === v) return;
        outilVitrine = v; copieCanal = null;
        outilVitrineCarte(); qrCarte(true); liensCarte(); reglagesCarte();
      };
      g.appendChild(b);
    });
    c.appendChild(g);
  }

  function qrCarte(animerPop = false) {
    const c = $('#qrcodes');
    if (typeof QR === 'undefined') { c.hidden = true; return; }
    c.hidden = false;
    c.replaceChildren(h('h2', '', 'QR code à imprimer'), h('p', 'sous-t', 'Un code par support, pour savoir lequel marche.'));
    const g = h('div', 'choix-grille');
    QR_SUPPORTS.forEach(([id, lbl]) => {
      const b = h('button', 'choix-btn', lbl); b.type = 'button';
      b.setAttribute('aria-pressed', String(qrSupport === id));
      b.onclick = () => { if (qrSupport === id) return; qrSupport = id; qrCarte(true); };
      g.appendChild(b);
    });
    c.appendChild(g);

    const sLbl = (QR_SUPPORTS.find(x => x[0] === qrSupport) || QR_SUPPORTS[0])[1];
    const url = URL_V[outilVitrine] + '?ref=' + qrSupport;
    const legende = COUL[outilVitrine] + ' KVES · ' + sLbl;
    const fichier = 'kves-qr-' + outilVitrine + '-' + qrSupport + '.png';

    const bloc = h('div', 'qr-bloc');
    const cadre = h('div', 'qr-cadre' + (animerPop && !estCalme() ? ' pop' : ''));
    const img = document.createElement('img');
    const balaie = h('span', 'balaie'); balaie.setAttribute('aria-hidden', 'true');
    const info = h('div', 'qr-info');
    info.appendChild(h('p', 'qr-titre', COUL[outilVitrine] + ' KVES'));
    info.appendChild(h('p', 'qr-sub', sLbl));
    const dl = h('a', 'btn-prim', 'Télécharger');
    try {
      const data = QR.dataUrl(url, 1024, legende);
      img.src = data; img.alt = 'QR code ' + legende;
      dl.href = data; dl.download = fichier;
      cadre.appendChild(img); cadre.appendChild(balaie);
    } catch (e) {
      cadre.textContent = 'Aperçu indisponible.';
      dl.hidden = true;
    }
    info.appendChild(dl);
    bloc.appendChild(cadre); bloc.appendChild(info);
    c.appendChild(bloc);
  }

  function liensCarte() {
    const c = $('#liens');
    c.replaceChildren(h('h2', '', 'Liens à partager'), h('p', 'sous-t', 'Touche un canal pour copier son lien (' + COUL[outilVitrine] + ').'));
    const ul = h('ul', 'liens-liste');
    const liste = liensTous ? RS : RS.slice(0, 6);
    liste.forEach(([cle, nom, court]) => {
      const li = h('li'), u = URL_V[outilVitrine] + court;
      const b = h('button'); b.type = 'button';
      b.appendChild(h('span', 'ln', nom));
      const etat = h('span', 'act' + (copieCanal === cle ? ' ok' : ''));
      etat.textContent = copieCanal === cle ? 'Copié ✓' : 'Copier';
      if (copieCanal === cle) etat.classList.add('coche');
      b.appendChild(etat);
      b.onclick = async () => {
        try {
          await navigator.clipboard.writeText(u);
          copieCanal = cle;
          liensCarte();
          clearTimeout(copieCanalTimer);
          copieCanalTimer = setTimeout(() => { copieCanal = null; liensCarte(); }, 2000);
        } catch (e) { etat.textContent = 'Échec'; }
      };
      li.appendChild(b); ul.appendChild(li);
    });
    c.appendChild(ul);
    const plus = h('button', 'btn-sec liens-plus', liensTous ? 'Réduire la liste' : 'Voir les ' + (RS.length - 6) + ' autres canaux');
    plus.type = 'button';
    plus.onclick = () => { liensTous = !liensTous; liensCarte(); };
    c.appendChild(plus);
  }

  function reglagesCarte() {
    const c = $('#reglages');
    c.replaceChildren(h('h2', '', 'Réglages'));

    const mkCheck = (lbl, checked, onChange) => {
      const l = h('label', 'reglage-row');
      l.appendChild(h('span', '', lbl));
      const i = document.createElement('input'); i.type = 'checkbox'; i.checked = checked;
      i.addEventListener('change', () => onChange(i.checked));
      l.appendChild(i); c.appendChild(l);
    };
    const skipOn = (() => { try { return localStorage.getItem('skipgc') === 't'; } catch (e) { return false; } })();
    mkCheck('Ne pas compter mes visites sur cet appareil', skipOn, on => {
      try { on ? localStorage.setItem('skipgc', 't') : localStorage.removeItem('skipgc'); } catch (e) {}
    });
    mkCheck('Animations', animePref, on => {
      animePref = on;
      try { on ? localStorage.removeItem(ANIME_KEY) : localStorage.setItem(ANIME_KEY, '0'); } catch (e) {}
      appliquerCalme();
      draw(false);
    });
    mkCheck('Affichage sombre', estSombre(), on => { majTheme(on); });

    const csv = h('button', 'reglage-btn'); csv.type = 'button';
    csv.appendChild(document.createTextNode('Télécharger les chiffres pour Excel'));
    csv.appendChild(h('small', '', periodeLabel()));
    csv.onclick = telechargerCsv;
    c.appendChild(csv);

    if (!oubliConfirme) {
      const ob = h('button', 'reglage-btn danger', 'Oublier la phrase secrète sur cet appareil'); ob.type = 'button';
      ob.onclick = () => { oubliConfirme = true; reglagesCarte(); };
      c.appendChild(ob);
    } else {
      const box = h('div', 'confirm-box ouvre'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Confirmation');
      box.appendChild(h('p', 'confirm-t', 'Oublier la phrase secrète ?'));
      box.appendChild(h('p', 'confirm-d', 'Tu devras la saisir de nouveau pour voir tes chiffres ici.'));
      const act = h('div', 'confirm-act');
      const an = h('button', 'btn-sec', 'Annuler'); an.type = 'button';
      an.onclick = () => { oubliConfirme = false; reglagesCarte(); };
      const ok = h('button', 'btn-danger', 'Oui, oublier'); ok.type = 'button';
      ok.onclick = () => { try { sessionStorage.removeItem(MEM); localStorage.removeItem(MEM); } catch (e) {} location.reload(); };
      act.appendChild(an); act.appendChild(ok); box.appendChild(act); c.appendChild(box);
    }
  }

  /* ---------- Observation des cartes visibles (pause hors écran) ---------- */
  let VUE = null;
  function observer() {
    if (estCalme() || !('IntersectionObserver' in window)) {
      document.querySelectorAll('.card').forEach(x => x.classList.add('vu'));
      return;
    }
    document.documentElement.classList.add('anime');
    if (!VUE) {
      VUE = new IntersectionObserver(L => L.forEach(x => {
        x.target.classList.toggle('vu', x.isIntersecting);
      }), { rootMargin: '0px 0px -20px 0px' });
    }
    document.querySelectorAll('.card').forEach(x => VUE.observe(x));
  }

  /* ---------- Rendu principal ---------- */
  function draw(silencieux = false) {
    $('#sel-site').value = site;
    $('#sel-range').value = String(range);
    const animer = !silencieux && !estCalme();
    const ds = days(range), m = perDay(site), vals = ds.map(d => m[d] || 0), tot = sum(vals);
    const prevDs = days(range * 2).slice(0, range), prev = sum(prevDs.map(d => m[d] || 0));
    const m1 = perDay('all'), j1 = Object.keys(m1).filter(d => m1[d]).sort()[0], avant = !!j1 && prevDs[0] >= j1;
    const src = sources(), ct = contacts(site, ds), ap = appli(site, ds);

    majAnimClasses(animer);

    entete();
    if (onglet === 'resume') {
      heroCarte({ ds, tot, prev, avant, src, ct, ap, vals, animer });
      cheminCarte(ds, tot, ct, ap, animer);
      courbeCarte(ds);
      objectifCarte(animer);
    } else if (onglet === 'provenance') {
      sourcesCarte(src, animer);
      compareCarte(ds);
      quandCarte(ds);
      listsCarte();
    } else if (onglet === 'videos') {
      videosCarte(animer);
      videoFormCarte();
    } else {
      outilVitrineCarte();
      qrCarte(false);
      liensCarte();
      reglagesCarte();
    }
    observer();
  }

  /* ---------- Déverrouillage initial ---------- */
  $('#attente').hidden = true;
  $('#onglets').hidden = false;
  $('#ctl').hidden = onglet === 'outils';
  $('#onglets').style.setProperty('--tab-i', String(TABS.indexOf(onglet)));
  $('#onglets').querySelectorAll('[role="tab"]').forEach(b => {
    const actif = b.dataset.tab === onglet;
    b.setAttribute('aria-selected', String(actif));
    b.tabIndex = actif ? 0 : -1;
  });
  TABS.forEach(t => { $('#panel-' + t).hidden = t !== onglet; });
  if (INIT_FALLBACK) {
    MAJ_ERR = 'fallback_fresh';
    majActuMsg('Source principale indisponible : copie locale affichée (peut être ancienne).');
  }
  draw(false);

  /* ---------- Actualisation (auto silencieuse toutes les 3 min) ---------- */
  let dernier = Date.now(), occupe = false;
  const estPlusAncien = (cand, ref) => {
    const tc = parseTimestampMs(cand && cand.updated), tr = parseTimestampMs(ref && ref.updated);
    return Number.isFinite(tc) && Number.isFinite(tr) && tc < tr;
  };
  const memeDate = (cand, ref) => {
    const tc = parseTimestampMs(cand && cand.updated), tr = parseTimestampMs(ref && ref.updated);
    return Number.isFinite(tc) && Number.isFinite(tr) && tc === tr;
  };
  const estConflitTimestamp = (cand, ref) => memeDate(cand, ref) && canonJson(cand) !== canonJson(ref);
  async function actualiser(auto = false) {
    if (occupe) return;
    occupe = true; dernier = Date.now();
    const bt = $('#actu'); bt.classList.add('tourne');
    if (!auto) $('#maj').textContent = 'Lecture…';
    try {
      const res = await brutDetail();
      if (!res.ok) {
        MAJ_ERR = 'network';
        majActuMsg('Actualisation impossible (erreur réseau). Les chiffres récents affichés sont conservés.');
        entete();
      } else {
        const E = res.data;
        const estFallback = !!(res.primaryFailed && res.source === 'local');
        if (VERROUILLE && (!E || !E.ct)) {
          MAJ_ERR = 'unencrypted';
          majActuMsg('Actualisation refusée : le fichier reçu n’est pas chiffré. Les chiffres précédents sont conservés.');
          entete();
        } else if (E && E.ct) {
          if (E.ct === CT) {
            if (!memeMeta(E, META)) {
              MAJ_ERR = 'crypto_meta';
              majActuMsg(estFallback
                ? 'Source principale indisponible ; le fichier des chiffres a changé de façon inattendue. Les chiffres affichés sont conservés.' /* crypto_meta: salt/iv/iter modifiés */
                : 'Le fichier des chiffres a changé de façon inattendue. Les chiffres affichés sont conservés.' /* crypto_meta: salt/iv/iter modifiés */);
            } else if (estFallback) {
              MAJ_ERR = 'fallback_fresh';
              majActuMsg('Source principale indisponible : copie locale utilisée (aucune donnée plus récente).');
            } else {
              MAJ_ERR = null; majActuMsg('');
            }
            entete();
          } else if (!PW) {
            MAJ_ERR = estFallback ? 'network' : 'decrypt';
            majActuMsg(estFallback
              ? 'Source principale indisponible ; la copie locale n’a pas pu être ouverte. Les chiffres récents affichés sont conservés.'
              : 'Impossible de déchiffrer les nouvelles données : recharge la page pour saisir la phrase secrète.');
            entete();
          } else {
            let d;
            try {
              d = await dechiffrer(E, PW);
            } catch (err) {
              if (estFallback) {
                MAJ_ERR = 'network';
                majActuMsg('Source principale indisponible ; la copie locale n’a pas pu être déchiffrée. Les chiffres récents affichés sont conservés.');
              } else {
                MAJ_ERR = 'decrypt';
                majActuMsg('Échec du déchiffrement des nouvelles données (la phrase secrète a peut-être changé). Recharge la page pour saisir la nouvelle phrase.');
              }
              entete();
              setTimeout(() => bt.classList.remove('tourne'), 450);
              occupe = false;
              return;
            }
            if (!estComplet(d)) {
              MAJ_ERR = 'incomplete';
              majActuMsg(estFallback
                ? 'Données incomplètes : source principale indisponible et copie locale invalide. Les chiffres précédents sont conservés.'
                : 'Données incomplètes : fichier déchiffré invalide. Les chiffres précédents sont conservés.');
              entete();
            } else if (estPlusAncien(d, D)) {
              MAJ_ERR = 'fallback_old';
              majActuMsg(estFallback
                ? 'Source principale indisponible ; copie locale plus ancienne ignorée. Les chiffres récents affichés sont conservés.'
                : 'Actualisation ignorée : les données reçues sont plus anciennes que les chiffres affichés.');
              entete();
            } else if (estConflitTimestamp(d, D)) {
              MAJ_ERR = 'conflict';
              majActuMsg(estFallback
                ? 'Source principale indisponible ; deux versions des chiffres portent la même date. Les chiffres affichés sont conservés.' /* conflict: même horodatage */
                : 'Deux versions des chiffres portent la même date. Les chiffres affichés sont conservés.' /* conflict: même horodatage */);
              entete();
            } else if (estFallback) {
              const mem = memeDate(d, D);
              CT = E.ct; META = envMeta(E); D = d; MAJ_ERR = 'fallback_fresh';
              majActuMsg(mem
                ? 'Source principale indisponible : copie locale utilisée (aucune donnée plus récente).'
                : 'Source principale indisponible : copie locale plus récente affichée.');
              draw(auto);
            } else {
              CT = E.ct; META = envMeta(E); D = d; MAJ_ERR = null; majActuMsg(''); draw(auto);
            }
          }
        } else if (!VERROUILLE && E) {
          if (!estComplet(E)) {
            MAJ_ERR = 'incomplete';
            majActuMsg('Données incomplètes : les chiffres précédents sont conservés.');
            entete();
          } else if (estPlusAncien(E, D)) {
            MAJ_ERR = 'fallback_old';
            majActuMsg(estFallback
              ? 'Source principale indisponible ; copie locale plus ancienne ignorée. Les chiffres récents affichés sont conservés.'
              : 'Actualisation ignorée : les données reçues sont plus anciennes que les chiffres affichés.');
            entete();
          } else if (estConflitTimestamp(E, D)) {
            MAJ_ERR = 'conflict';
            majActuMsg(estFallback
              ? 'Source principale indisponible ; deux versions des chiffres portent la même date. Les chiffres affichés sont conservés.' /* conflict: même horodatage */
              : 'Deux versions des chiffres portent la même date. Les chiffres affichés sont conservés.' /* conflict: même horodatage */);
            entete();
          } else if (estFallback) {
            const mem = memeDate(E, D);
            D = E; MAJ_ERR = 'fallback_fresh';
            majActuMsg(mem
              ? 'Source principale indisponible : copie locale utilisée (aucune donnée plus récente).'
              : 'Source principale indisponible : copie locale plus récente affichée.');
            draw(auto);
          } else {
            D = E; MAJ_ERR = null; majActuMsg(''); draw(auto);
          }
        } else {
          MAJ_ERR = null; majActuMsg(''); entete();
        }
      }
    } catch (e) {
      MAJ_ERR = 'network';
      majActuMsg('Actualisation impossible (erreur réseau). Les chiffres récents affichés sont conservés.');
      entete();
    }
    setTimeout(() => bt.classList.remove('tourne'), 450);
    occupe = false;
  }
  $('#actu').addEventListener('click', () => actualiser(false));
  addEventListener('resize', () => { if (onglet === 'resume') ajusterFlux(); });
  setInterval(() => { if (!document.hidden) actualiser(true); }, 180000);
  setInterval(() => { if (!document.hidden) entete(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - dernier > 60000) actualiser(true); });
})();
