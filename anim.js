'use strict';
(()=>{
const S=[...document.querySelectorAll('.sc')],T=[...document.querySelectorAll('.dt')],ctl=document.getElementById('dctl'),prog=document.getElementById('dprog');
if(!S.length||!ctl)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,DUR=5500;
let i=0,timer=0,playing=!reduce;
const dots=S.map((_,k)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Écran '+(k+1));b.onclick=()=>{go(k);restart()};ctl.appendChild(b);return b});
const pp=document.createElement('button');pp.type='button';pp.className='pp';ctl.appendChild(pp);
const fmt=n=>n.toLocaleString('fr-FR').replace(/ | /g,' ')+' DH';
function count(el){const to=+el.dataset.n,t0=performance.now();if(reduce){el.textContent=fmt(to);return}
 const d=el.closest('.rise')||el.classList.contains('rise')?1600:1200;
 const step=t=>{const p=Math.min(1,(t-t0-1500)/1200);el.textContent=fmt(Math.round(to*(p<0?0:p)));if(p<1&&S[i]===el.closest('.sc'))requestAnimationFrame(step)};requestAnimationFrame(step)}
function go(k){
 S[i].classList.remove('on');S[i].setAttribute('aria-hidden','true');T[i].hidden=true;dots[i].removeAttribute('aria-current');
 i=(k+S.length)%S.length;
 const s=S[i];s.classList.add('on');s.removeAttribute('aria-hidden');T[i].hidden=false;dots[i].setAttribute('aria-current','true');
 s.querySelectorAll('[data-n]').forEach(count)}
function restart(){clearInterval(timer);prog.classList.remove('run');void prog.offsetWidth;if(playing){prog.classList.add('run');timer=setInterval(()=>go(i+1)||(prog.classList.remove('run'),void prog.offsetWidth,prog.classList.add('run')),DUR)}else if(reduce)prog.classList.add('run')}
function label(){pp.textContent=playing?'Pause':'Lecture'}
pp.onclick=()=>{playing=!playing;label();restart()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInterval(timer)}else restart()});
label();go(0);restart();
})();
