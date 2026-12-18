'use strict';
/* Thème de fête temporaire : mêmes dates que les applis KVES, puis retour automatique au thème habituel. */
(() => {
  const d = new Date(), j = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const f = [['neige', '2026-12-17', '2026-12-24'], ['zellige', '2026-12-25', '2026-12-31'], ['feux', '2027-01-01', '2027-01-10']].find((x) => j >= x[1] && j <= x[2]);
  if (!f) return;
  document.documentElement.dataset.fete = f[0];
  document.addEventListener('DOMContentLoaded', () => {
    const t = document.querySelector('.hero h1'); if (!t) return;
    const v = document.createElement('p'); v.className = 'fetev'; v.textContent = f[0] === 'feux' ? 'Bonne année 2027' : "Bonnes fêtes de fin d'année"; t.before(v);
  });
})();
