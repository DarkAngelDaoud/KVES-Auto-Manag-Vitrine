'use strict';
// Galerie vidéo : choix de la langue (FR / arabe) et une seule vidéo à la fois.
(()=>{
const V=[...document.querySelectorAll('.vid video')];
V.forEach(v=>v.addEventListener('play',()=>V.forEach(o=>{if(o!==v&&!o.paused)o.pause()})));
document.querySelectorAll('.vlang').forEach(g=>{
 const fig=g.closest('figure'),v=fig.querySelector('video'),btns=[...g.querySelectorAll('button')];
 btns.forEach(b=>b.addEventListener('click',()=>{
  if(b.getAttribute('aria-pressed')==='true')return;
  const lecture=!v.paused;
  btns.forEach(o=>o.setAttribute('aria-pressed',String(o===b)));
  v.pause();v.poster=b.dataset.poster;v.querySelector('source').src=b.dataset.src;v.load();
  if(lecture)v.play().catch(()=>{});
 }));
});
})();
