'use strict';
/* Vitrine KVES : récit au défilement, apparitions et bouton fixe. Sans ce fichier, la page reste complète. */
/* Provenance (?ref=tiktok-bio…) transmise à l'autre vitrine KVES, pour que la visite y soit comptée pour le bon canal. */
(() => {
  const ref = new URLSearchParams(location.search).get('ref');
  if (!ref || !/^[a-z0-9-]{1,40}$/i.test(ref)) return;
  document.querySelectorAll('a[href*="/KVES-Coach-Mass-Vitrine/"]').forEach((a) => { const u = new URL(a.href); u.searchParams.set('ref', ref); a.href = u.href; });
})();
(() => {
  if (!('IntersectionObserver' in window)) return;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const recit = document.querySelector('.recit'), stage = recit && recit.querySelector('.stage');
  if (stage && !calme && innerHeight >= 520) {
    const etapes = [...recit.querySelectorAll('.etape')];
    const images = etapes.map((e) => { const i = e.querySelector('img').cloneNode(); i.alt = ''; i.loading = 'eager'; stage.appendChild(i); return i; });
    const montre = (k) => { images.forEach((i, n) => i.classList.toggle('on', n === k)); etapes.forEach((e, n) => e.classList.toggle('on', n === k)); };
    recit.classList.add('vivant'); montre(0);
    const vue = new IntersectionObserver((L) => L.forEach((x) => { if (x.isIntersecting) montre(etapes.indexOf(x.target)); }), { rootMargin: '-50% 0px -50% 0px' });
    etapes.forEach((e) => vue.observe(e));
  }
  if (!calme) {
    document.documentElement.classList.add('js');
    const app = new IntersectionObserver((L) => L.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('vu'); app.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.atouts li,.pc,.vid h2,.demo h2,main h2,.steps,.faq details').forEach((e) => { e.classList.add('apparait'); app.observe(e); });
  }
  const fixe = document.querySelector('.fixe'), vus = new Set();
  if (fixe) {
    const o = new IntersectionObserver((L) => { L.forEach((x) => x.isIntersecting ? vus.add(x.target) : vus.delete(x.target)); fixe.classList.toggle('on', vus.size === 0); });
    document.querySelectorAll('.hero .btn,.contact').forEach((e) => o.observe(e));
  }
})();
