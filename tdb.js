'use strict';
(async()=>{
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const el=(t,a={},tx)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(tx!=null)e.textContent=tx;return e};
const h=(t,c,tx)=>{const e=document.createElement(t);if(c)e.className=c;if(tx!=null)e.textContent=tx;return e};
const fr=n=>Number(n||0).toLocaleString('fr-FR');
let D;try{D=await (await fetch('data.json?'+Date.now())).json()}catch(e){D=null}
/* statistiques chiffrées (PBKDF2-SHA256 + AES-256-GCM) : la phrase secrète est celle du secret GitHub STATS_PASSPHRASE */
const b64=x=>Uint8Array.from(atob(x),ch=>ch.charCodeAt(0)),MEM='kves-stats-pw';
async function dechiffrer(E,pw){const S=crypto.subtle,k=await S.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);const key=await S.deriveKey({name:'PBKDF2',salt:b64(E.salt),iterations:E.iter,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt']);return JSON.parse(new TextDecoder().decode(await S.decrypt({name:'AES-GCM',iv:b64(E.iv)},key,b64(E.ct))))}
function ouvrir(E){return new Promise(res=>{const f=$('#verrou'),i=$('#vpw'),m=$('#vmsg'),c=$('#vmem');
const essai=async(pw,auto)=>{try{const d=await dechiffrer(E,pw);if(c.checked&&!auto)try{localStorage.setItem(MEM,pw)}catch(e){}f.hidden=true;res(d)}catch(e){if(auto){try{localStorage.removeItem(MEM)}catch(_){}m.textContent=''}else m.textContent='Phrase secrète incorrecte.';f.hidden=false;i.focus()}};
$('#maj').textContent='Statistiques protégées par une phrase secrète.';
f.addEventListener('submit',ev=>{ev.preventDefault();m.textContent='Ouverture…';essai(i.value,false)});
$('#voubli').addEventListener('click',()=>{try{localStorage.removeItem(MEM)}catch(e){}location.reload()});
let mem=null;try{mem=localStorage.getItem(MEM)}catch(e){}
if(mem)essai(mem,true);else{f.hidden=false;i.focus()}})}
if(D&&D.ct)D=await ouvrir(D);
if(!D||!D.updated){$('#maj').textContent="En attente de la première mise à jour automatique (lance le workflow « Mise à jour des statistiques » dans l'onglet Actions de GitHub).";return}
$('#maj').textContent='Mis à jour le '+new Date(D.updated).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short',timeZone:'Africa/Casablanca'});
const SITES=[['all','Tout'],['auto','Auto-Manag'],['cm','Coach-Mass']],RANGES=[[7,'7 jours'],[30,'30 jours'],[90,'90 jours']];
const match=(p,s)=>s==='all'||(s==='auto'&&/auto-manag/i.test(p))||(s==='cm'&&/coach-mass/i.test(p));
let site='all',range=30;
const TEST=n=>/^test/i.test(String(n||'').trim());
const COUL={auto:'Auto-Manag',cm:'Coach-Mass'};
function perDay(s){if(s==='all'){const a=perDay('auto'),c=perDay('cm'),m={};for(const k in a)m[k]=(m[k]||0)+a[k];for(const k in c)m[k]=(m[k]||0)+c[k];return m}const m={};(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',s))return;(x.stats||[]).forEach(d=>{m[d.day]=(m[d.day]||0)+(d.daily||0)})});return m}
const iso=d=>d.toISOString().slice(0,10);
function days(n){const out=[],end=new Date(D.updated);for(let i=n-1;i>=0;i--){const d=new Date(end);d.setUTCDate(d.getUTCDate()-i);out.push(iso(d))}return out}
function seg(box,items,cur,on){box.replaceChildren();items.forEach(([v,l])=>{const b=h('button','',l);b.type='button';b.setAttribute('aria-pressed',String(v===cur));b.onclick=()=>{on(v)};box.appendChild(b)})}
function draw(){
 lists();seg($('#sites'),SITES,site,v=>{site=v;draw()});seg($('#range'),RANGES,range,v=>{range=v;draw()});
 const m=perDay(site),ds=days(range),vals=ds.map(d=>m[d]||0),sum=a=>a.reduce((x,y)=>x+y,0);
 const k=$('#kpis');k.replaceChildren();
 [[fr(sum(vals)),'visites sur '+range+' jours'],[fr(vals[vals.length-1]),"aujourd'hui (UTC)"],[fr(sum(vals.slice(-7))),'7 derniers jours'],[fr(Math.round(sum(vals)/range*10)/10),'moyenne par jour']].forEach(([a,b])=>{const c=h('div','kpi');c.appendChild(h('b','',a));c.appendChild(h('span','',b));k.appendChild(c)});
 // courbe
 const W=900,H=260,P={l:36,r:8,t:10,b:26},mx=Math.max(4,...vals),bw=(W-P.l-P.r)/ds.length,svg=el('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Visites par jour'});
 for(let i=0;i<=4;i++){const y=P.t+(H-P.t-P.b)*i/4;svg.appendChild(el('line',{x1:P.l,x2:W-P.r,y1:y,y2:y,class:'gl'}));svg.appendChild(el('text',{x:P.l-6,y:y+4,'text-anchor':'end',class:'ax'},fr(Math.round(mx*(4-i)/4))))}
 const parts=site==='all'?[['auto',perDay('auto')],['cm',perDay('cm')]]:[[site,m]];
 ds.forEach((d,i)=>{let base=H-P.b;const x=P.l+i*bw+bw*0.12,jour=new Date(d+'T00:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'});
  parts.forEach(([k,pm])=>{const v=pm[d]||0;if(!v)return;const hh=(H-P.t-P.b)*v/mx;base-=hh;const r=el('rect',{x,y:base,width:Math.max(1,bw*0.76),height:Math.max(1,hh),class:'bar s-'+k});r.appendChild(el('title',{},jour+' · '+COUL[k]+' : '+fr(v)));svg.appendChild(r)})});
 const step=Math.ceil(ds.length/7);ds.forEach((d,i)=>{if(i%step===0||i===ds.length-1)svg.appendChild(el('text',{x:P.l+i*bw+bw/2,y:H-8,'text-anchor':'middle',class:'ax'},new Date(d+'T00:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})))});
 $('#chart').replaceChildren(svg);
 const lg=$('#legende');lg.replaceChildren();parts.forEach(([k])=>{const s=h('span','lg');s.appendChild(h('i','s-'+k));s.appendChild(document.createTextNode(COUL[k]));lg.appendChild(s)});
}
const LISTS=[['locations','Pays'],['sizes','Appareils']];
const SZ={phone:'Téléphone',largephone:'Téléphone',tablet:'Tablette',desktop:'Ordinateur',desktophd:'Grand écran',unknown:'Inconnu'},LG={French:'Français',English:'Anglais',Arabic:'Arabe',Spanish:'Espagnol','(unknown)':'Inconnue'};
let RG=null;try{RG=new Intl.DisplayNames(['fr'],{type:'region'})}catch(e){}
function lab(k,x){if(k==='sizes')return SZ[x.id]||x.name||x.id||'Inconnu';if(k==='languages')return LG[x.name]||x.name||'Inconnue';
 if(k==='locations'){let r=null;try{r=RG&&x.id&&RG.of(String(x.id).toUpperCase())}catch(e){}return r&&r!==String(x.id).toUpperCase()?r:(x.name||'Inconnu')}
 return x.name||(k==='toprefs'?'Accès direct':'Inconnu')}
const CAN=[['tiktok-bio','TikTok (bio)'],['snapchat','Snapchat'],['instagram-bio','Instagram (bio)'],['facebook','Facebook'],['instagram','Instagram'],['linkedin','LinkedIn'],['whatsapp','WhatsApp'],['whatsapp-pro','WhatsApp Business'],['video-fr','Vidéo en français'],['video-darija','Vidéo en darija'],['qr','QR code (général)'],['qr-affiche','QR affiche'],['qr-carte','QR carte de visite'],['qr-flyer','QR flyer'],['qr-video','QR dans les vidéos'],['video-arabe','Vidéo en arabe'],['app','Application']];
const RS=[['facebook','Facebook','/fb'],['instagram','Instagram','/ig'],['whatsapp','WhatsApp','/wa'],['whatsapp-pro','WhatsApp Business','/wapro'],['snapchat','Snapchat','/snap'],['linkedin','LinkedIn','/in']];
function reseau(n){n=String(n||'').toLowerCase();if(/whatsapp-?(pro|business)|w4b/.test(n))return 'whatsapp-pro';if(/whatsapp|(^|\W)wa\.me/.test(n))return 'whatsapp';if(/facebook|(^|\W)fb\.(me|com)|^fb$/.test(n))return 'facebook';if(/instagram/.test(n))return 'instagram';if(/linkedin|lnkd\.in/.test(n))return 'linkedin';if(/snapchat|^snap$/.test(n))return 'snapchat';return null}
function reseaux(){const m={};RS.forEach(([k])=>m[k]={lien:0,trace:0});(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',site))return;(x.refs||[]).forEach(r=>{const n=(r.name||'').trim().toLowerCase();if(!n||TEST(n))return;const k=reseau(n);if(!k)return;(RS.some(c=>c[0]===n)||n==='instagram-bio'?m[k].lien+=r.count:m[k].trace+=r.count)})});return RS.map(([k,l,c])=>({key:k,name:l,court:c,lien:m[k].lien,trace:m[k].trace,count:m[k].lien+m[k].trace}))}
function canaux(){const m={},o={};let dir=0;(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',site))return;(x.refs||[]).forEach(r=>{const n=(r.name||'').trim().toLowerCase();if(TEST(n))return;if(!n)dir+=r.count;else if(CAN.some(c=>c[0]===n))m[n]=(m[n]||0)+r.count;else if(reseau(n)){const k=reseau(n);m[k]=(m[k]||0)+r.count}else o[r.name.trim()]=(o[r.name.trim()]||0)+r.count})});
 const rows=CAN.map(([k,l])=>({name:l,count:m[k]||0}));rows.push({name:'Accès direct',count:dir});Object.entries(o).sort((a,b)=>b[1]-a[1]).forEach(([n,c])=>rows.push({name:'Autre : '+n,count:c}));return rows.filter(x=>x.count>0)}
function siteList(key){const m=new Map();(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',site))return;((x.lists||{})[key]||[]).forEach(r=>{const k=key==='sizes'?lab(key,r):(r.id||r.name),e=m.get(k)||{id:key==='sizes'?k:r.id,name:r.name,count:0};e.count+=r.count;m.set(k,e)})});return [...m.values()].sort((a,b)=>b.count-a.count)}
function lists(){const g=$('#lists');g.replaceChildren();
 {const c=h('section','card wide');c.appendChild(h('h2','','Réseaux sociaux ('+(SITES.find(s=>s[0]===site)[1])+')'));const a=reseaux(),mx=Math.max(1,...a.map(x=>x.count));
  a.forEach(x=>{const r=h('div','row');const t=h('span','',x.name);if(x.count)t.appendChild(h('small','det',' · lien court '+fr(x.lien)+' · trace du réseau '+fr(x.trace)));r.appendChild(t);r.appendChild(h('span','n',fr(x.count)));const s=el('svg',{viewBox:'0 0 100 6',preserveAspectRatio:'none','aria-hidden':'true'});s.appendChild(el('rect',{width:100,height:6,class:'bk'}));s.appendChild(el('rect',{width:x.count?Math.max(1,x.count/mx*100):0,height:6,class:'fg'}));r.appendChild(s);c.appendChild(r)});
  c.appendChild(h('p','mute','Lien court : visites venues d’un lien /fb, /ig, /wa, /wapro, /snap ou /in. Trace du réseau : visites où Facebook, Instagram ou LinkedIn ont signalé leur provenance. WhatsApp et Snapchat ne signalent presque jamais la leur : partage toujours le lien court.'));g.appendChild(c)}
 {const c=h('section','card wide');c.appendChild(h('h2','','Canaux de diffusion ('+(SITES.find(s=>s[0]===site)[1])+')'));const a=canaux(),mx=Math.max(1,...a.map(x=>x.count));if(!a.length)c.appendChild(h('p','empty','Pas encore de visites sur cette période.'));
  a.forEach(x=>{const r=h('div','row');r.appendChild(h('span','',x.name));r.appendChild(h('span','n',fr(x.count)));const s=el('svg',{viewBox:'0 0 100 6',preserveAspectRatio:'none','aria-hidden':'true'});s.appendChild(el('rect',{width:100,height:6,class:'bk'}));s.appendChild(el('rect',{width:x.count?Math.max(1,x.count/mx*100):0,height:6,class:'fg'}));r.appendChild(s);c.appendChild(r)});
  c.appendChild(h('p','mute','Un lien par canal : ajoute ?ref=tiktok-bio, ?ref=qr-affiche, ?ref=qr-carte… à l’adresse de la vitrine (pour les réseaux sociaux, utilise les liens courts).'));g.appendChild(c)}
 LISTS.forEach(([key,title])=>{const a=siteList(key).filter(x=>x.count>0);const c=h('section','card');c.appendChild(h('h2','',title));
 if(!a.length){c.appendChild(h('p','empty','Pas encore de données.'))}
 else{const mx=Math.max(...a.map(x=>x.count));a.slice(0,10).forEach(x=>{const r=h('div','row');r.appendChild(h('span','',key==='sizes'?x.id:lab(key,x)));r.appendChild(h('span','n',fr(x.count)));const s=el('svg',{viewBox:'0 0 100 6',preserveAspectRatio:'none','aria-hidden':'true'});s.appendChild(el('rect',{width:100,height:6,class:'bk'}));s.appendChild(el('rect',{width:Math.max(1,x.count/mx*100),height:6,class:'fg'}));r.appendChild(s);c.appendChild(r)})}
 if(key==='sizes'){const sy=siteList('systems').filter(x=>x.count>0);if(sy.length)c.appendChild(h('p','mute','Systèmes : '+sy.slice(0,6).map(x=>(x.name||'Inconnu')+' '+fr(x.count)).join(' · ')))}
 g.appendChild(c)})}
draw();
{const b=$('#vmoi'),on=()=>{try{return localStorage.getItem('skipgc')==='t'}catch(e){return false}},maj=()=>{b.textContent=on()?'Mes visites ne sont pas comptées sur cet appareil (réactiver)':'Ne plus compter mes propres visites sur cet appareil'};
 b.addEventListener('click',()=>{try{on()?localStorage.removeItem('skipgc'):localStorage.setItem('skipgc','t')}catch(e){}maj()});maj()}
})();
