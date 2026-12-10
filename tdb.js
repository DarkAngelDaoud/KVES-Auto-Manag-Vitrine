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
const pct=(a,b)=>b?Math.round(a/b*100):0,sum=a=>a.reduce((x,y)=>x+y,0);
const URL_V={auto:'https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/',cm:'https://darkangeldaoud.github.io/KVES-Coach-Mass-Vitrine/'};
/* réseaux sociaux : lien court (?ref=) ou trace laissée par le réseau (l.facebook.com, lnkd.in…) */
const RS=[['facebook','Facebook','fb','#1877F2'],['instagram','Instagram','ig','#E1306C'],['whatsapp','WhatsApp','wa','#25D366'],['whatsapp-pro','WhatsApp Business','wapro','#128C7E'],['snapchat','Snapchat','snap','#F7D400'],['linkedin','LinkedIn','in','#0A66C2'],['tiktok','TikTok',null,'#111111']];
const LIENS=new Set(['facebook','instagram','instagram-bio','whatsapp','whatsapp-pro','snapchat','linkedin','tiktok-bio']);
function reseau(n){if(/whatsapp-?(pro|business)|w4b/.test(n))return 'whatsapp-pro';if(/whatsapp|(^|\W)wa\.me/.test(n))return 'whatsapp';if(/facebook|(^|\W)fb\.(me|com)|^fb$/.test(n))return 'facebook';if(/instagram/.test(n))return 'instagram';if(/linkedin|lnkd\.in/.test(n))return 'linkedin';if(/snapchat|^snap$/.test(n))return 'snapchat';if(/tiktok/.test(n))return 'tiktok';return null}
const FAM=[['social','Réseaux sociaux','#3B6FE0'],['liens','QR codes, vidéos et appli','#18B169'],['recherche','Recherche (Google…)','#E3A008'],['sites','Autres sites','#8E6CEF'],['direct','Accès direct','#9AA8B6']];
const AUTRES={'qr':'QR code','qr-affiche':'QR affiche','qr-carte':'QR carte de visite','qr-flyer':'QR flyer','qr-video':'QR dans les vidéos','video-fr':'Vidéo en français','video-darija':'Vidéo en darija','video-arabe':'Vidéo en arabe','app':'Application'};
function classer(n){if(!n)return{fam:'direct',cle:'direct',nom:'Accès direct'};const r=reseau(n);if(r){const x=RS.find(c=>c[0]===r);return{fam:'social',cle:r,nom:x[1],lien:LIENS.has(n)}}
 if(AUTRES[n])return{fam:'liens',cle:n,nom:AUTRES[n]};if(/^qr/.test(n))return{fam:'liens',cle:n,nom:'QR '+n.slice(2).replace(/^-/,'')};
 if(/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|qwant|yandex|baidu)\./.test(n)||/^(google|bing|duckduckgo)$/.test(n))return{fam:'recherche',cle:'recherche',nom:'Recherche (Google, Bing…)'};
 return{fam:'sites',cle:'site:'+n,nom:n.replace(/^https?:\/\//,'').replace(/^www\./,'')}}
/* provenances de la période choisie (refs7 / refs30 / refs90 depuis la mise à jour du workflow ; sinon 90 jours) */
let refsPeriode=true;
function refsDe(x){const k='refs'+range;if(x[k])return x[k];refsPeriode=false;return x.refs||[]}
function sources(){refsPeriode=true;const m=new Map();(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',site))return;refsDe(x).forEach(r=>{const n=(r.name||'').trim().toLowerCase();if(TEST(n))return;const c=classer(n),e=m.get(c.cle)||{...c,count:0,lien:0,trace:0};e.count+=r.count;if(c.fam==='social')c.lien?e.lien+=r.count:e.trace+=r.count;m.set(c.cle,e)})});return [...m.values()].sort((a,b)=>(a.fam==='direct')-(b.fam==='direct')||b.count-a.count)}
function barre(v,mx,coul){const s=el('svg',{viewBox:'0 0 100 8',preserveAspectRatio:'none','aria-hidden':'true'});s.appendChild(el('rect',{width:100,height:8,rx:4,class:'bk'}));if(v)s.appendChild(el('rect',{width:Math.max(2,v/mx*100),height:8,rx:4,fill:coul}));return s}
function draw(){
 seg($('#sites'),SITES,site,v=>{site=v;draw()});seg($('#range'),RANGES,range,v=>{range=v;draw()});
 const m=perDay(site),ds=days(range),vals=ds.map(d=>m[d]||0),tot=sum(vals);
 const prevDs=days(range*2).slice(0,range),prev=sum(prevDs.map(d=>m[d]||0)),avant=D.from&&prevDs[0]>=String(D.from).slice(0,10);
 const src=sources(),stot=sum(src.map(x=>x.count)),soc=sum(src.filter(x=>x.fam==='social').map(x=>x.count)),best=src.find(x=>x.fam!=='direct');
 // chiffres clés
 const k=$('#kpis');k.replaceChildren();
 const kpi=(a,b,c)=>{const e=h('div','kpi');e.appendChild(h('b','',a));e.appendChild(h('span','',b));if(c)e.appendChild(h('small','evo '+(c[0]==='+'?'up':c[0]==='−'?'down':''),c));k.appendChild(e)};
 let evo=null;if(avant&&prev>0){const d=Math.round((tot-prev)/prev*100);evo=(d>0?'+':d<0?'−':'')+Math.abs(d)+' % par rapport aux '+range+' jours d’avant'}
 kpi(fr(tot),'visites sur '+range+' jours',evo);
 kpi(fr(vals[vals.length-1]),"aujourd'hui");
 kpi(best?best.nom:'—','première provenance'+(best?' ('+pct(best.count,stot)+' %)':''));
 kpi(pct(soc,stot)+' %','des visites viennent des réseaux sociaux');
 sourcesCarte(src,stot);reseauxCarte(src);courbe(ds,vals,m);lists();liensCarte();
}
function sourcesCarte(src,stot){const c=$('#sources');c.replaceChildren();
 c.appendChild(h('h2','','D’où viennent tes visiteurs ?'));
 c.appendChild(h('p','mute',(refsPeriode?range+' derniers jours':'90 derniers jours (la période choisie s’appliquera après la prochaine mise à jour automatique)')+' · '+(SITES.find(s=>s[0]===site)[1])));
 if(!stot){c.appendChild(h('p','empty','Pas encore de visites sur cette période.'));return}
 // barre empilée par famille
 const fam=FAM.map(([f,l,col])=>({f,l,col,n:sum(src.filter(x=>x.fam===f).map(x=>x.count))})).filter(x=>x.n);
 const st=h('div','pile');st.setAttribute('role','img');st.setAttribute('aria-label',fam.map(x=>x.l+' '+pct(x.n,stot)+' %').join(', '));
 fam.forEach(x=>{const i=h('i');i.style.flexGrow=x.n;i.style.background=x.col;i.title=x.l+' : '+fr(x.n);st.appendChild(i)});c.appendChild(st);
 const lg=h('div','fams');fam.forEach(x=>{const s=h('span','fam');const d=h('i');d.style.background=x.col;s.appendChild(d);s.appendChild(h('b','',pct(x.n,stot)+' %'));s.appendChild(document.createTextNode(' '+x.l));lg.appendChild(s)});c.appendChild(lg);
 // classement détaillé
 const mx=Math.max(...src.map(x=>x.count)),lst=h('ol','classement');
 src.slice(0,12).forEach(x=>{const col=(FAM.find(f=>f[0]===x.fam)||[])[2],li=h('li','row');const t=h('span','nom');const d=h('i','pt');d.style.background=x.fam==='social'?(RS.find(r=>r[0]===x.cle)||[])[3]:col;t.appendChild(d);t.appendChild(document.createTextNode(x.nom));li.appendChild(t);li.appendChild(h('span','n',fr(x.count)+' · '+pct(x.count,stot)+' %'));li.appendChild(barre(x.count,mx,col));lst.appendChild(li)});
 c.appendChild(lst);
 if(src.some(x=>x.fam==='direct'))c.appendChild(h('p','mute','« Accès direct » : adresse tapée, favori, ou appli qui cache la provenance (WhatsApp, Snapchat…) quand le lien partagé n’est pas un lien court.'))}
function reseauxCarte(src){const c=$('#reseaux');c.replaceChildren();c.appendChild(h('h2','','Réseaux sociaux'));
 const g=h('div','tuiles');RS.forEach(([k,l,court,col])=>{const x=src.find(s=>s.cle===k)||{count:0,lien:0,trace:0};if(k==='tiktok'&&!x.count)return;const t=h('div','tuile'+(x.count?'':' vide'));t.style.borderTopColor=col;t.appendChild(h('span','rn',l));t.appendChild(h('b','',fr(x.count)));
  t.appendChild(h('small','',x.count?('lien court '+fr(x.lien)+' · trace '+fr(x.trace)):'aucune visite'));g.appendChild(t)});c.appendChild(g);
 c.appendChild(h('p','mute','« Lien court » : visite venue d’un lien /fb, /ig, /wa… « Trace » : le réseau a signalé lui-même la provenance (Facebook, Instagram, LinkedIn le font souvent ; WhatsApp et Snapchat presque jamais).'))}
function courbe(ds,vals){const W=900,H=240,P={l:36,r:8,t:10,b:26},mx=Math.max(4,...vals),bw=(W-P.l-P.r)/ds.length,svg=el('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Visites par jour'});
 for(let i=0;i<=4;i++){const y=P.t+(H-P.t-P.b)*i/4;svg.appendChild(el('line',{x1:P.l,x2:W-P.r,y1:y,y2:y,class:'gl'}));svg.appendChild(el('text',{x:P.l-6,y:y+4,'text-anchor':'end',class:'ax'},fr(Math.round(mx*(4-i)/4))))}
 const parts=site==='all'?[['auto',perDay('auto')],['cm',perDay('cm')]]:[[site,perDay(site)]];
 ds.forEach((d,i)=>{let base=H-P.b;const x=P.l+i*bw+bw*0.12,jour=new Date(d+'T00:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'});
  parts.forEach(([k,pm])=>{const v=pm[d]||0;if(!v)return;const hh=(H-P.t-P.b)*v/mx;base-=hh;const r=el('rect',{x,y:base,width:Math.max(1,bw*0.76),height:Math.max(1,hh),class:'bar s-'+k});r.appendChild(el('title',{},jour+' · '+COUL[k]+' : '+fr(v)));svg.appendChild(r)})});
 const step=Math.ceil(ds.length/7);ds.forEach((d,i)=>{if(i%step===0||i===ds.length-1)svg.appendChild(el('text',{x:P.l+i*bw+bw/2,y:H-8,'text-anchor':'middle',class:'ax'},new Date(d+'T00:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})))});
 $('#chart').replaceChildren(svg);
 const lg=$('#legende');lg.replaceChildren();parts.forEach(([k])=>{const s=h('span','lg');s.appendChild(h('i','s-'+k));s.appendChild(document.createTextNode(COUL[k]));lg.appendChild(s)})}
const LISTS=[['locations','Pays'],['sizes','Appareils']];
const SZ={phone:'Téléphone',largephone:'Téléphone',tablet:'Tablette',desktop:'Ordinateur',desktophd:'Grand écran',unknown:'Inconnu'};
let RG=null;try{RG=new Intl.DisplayNames(['fr'],{type:'region'})}catch(e){}
function lab(k,x){if(k==='sizes')return SZ[x.id]||x.name||x.id||'Inconnu';
 if(k==='locations'){let r=null;try{r=RG&&x.id&&RG.of(String(x.id).toUpperCase())}catch(e){}return r&&r!==String(x.id).toUpperCase()?r:(x.name||'Inconnu')}
 return x.name||'Inconnu'}
function siteList(key){const m=new Map();(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',site))return;((x.lists||{})[key]||[]).forEach(r=>{const k=key==='sizes'?lab(key,r):(r.id||r.name),e=m.get(k)||{id:key==='sizes'?k:r.id,name:r.name,count:0};e.count+=r.count;m.set(k,e)})});return [...m.values()].sort((a,b)=>b.count-a.count)}
function lists(){const g=$('#lists');g.replaceChildren();
 LISTS.forEach(([key,title])=>{const a=siteList(key).filter(x=>x.count>0),tt=sum(a.map(x=>x.count));const c=h('section','card');c.appendChild(h('h2','',title));c.appendChild(h('p','mute','90 derniers jours'));
 if(!a.length){c.appendChild(h('p','empty','Pas encore de données.'))}
 else{const mx=a[0].count;a.slice(0,8).forEach(x=>{const r=h('div','row');r.appendChild(h('span','',key==='sizes'?x.id:lab(key,x)));r.appendChild(h('span','n',fr(x.count)+' · '+pct(x.count,tt)+' %'));r.appendChild(barre(x.count,mx,'var(--green)'));c.appendChild(r)})}
 if(key==='sizes'){const sy=siteList('systems').filter(x=>x.count>0);if(sy.length)c.appendChild(h('p','mute','Systèmes : '+sy.slice(0,6).map(x=>(x.name||'Inconnu')+' '+fr(x.count)).join(' · ')))}
 g.appendChild(c)})}
function liensCarte(){const c=$('#liens');c.replaceChildren();c.appendChild(h('h2','','Tes liens à partager'));c.appendChild(h('p','mute','Un lien par réseau : c’est grâce à lui que la visite est comptée au bon endroit.'));
 const vs=site==='all'?['auto','cm']:[site];vs.forEach(v=>{if(vs.length>1)c.appendChild(h('h3','',COUL[v]));const l=h('div','liens');
  RS.filter(r=>r[2]).forEach(([,nom,court,col])=>{const u=URL_V[v]+court,r=h('div','lien-l');const d=h('i','pt');d.style.background=col;r.appendChild(d);r.appendChild(h('span','ln',nom));r.appendChild(h('code','',u.replace('https://','')));
   const b=h('button','copie','Copier');b.type='button';b.onclick=async()=>{try{await navigator.clipboard.writeText(u);b.textContent='Copié ✓'}catch(e){b.textContent='Échec'}setTimeout(()=>{b.textContent='Copier'},1800)};r.appendChild(b);l.appendChild(r)});c.appendChild(l)})}
draw();
{const b=$('#vmoi'),on=()=>{try{return localStorage.getItem('skipgc')==='t'}catch(e){return false}},maj=()=>{b.textContent=on()?'Mes visites ne sont pas comptées sur cet appareil (réactiver)':'Ne plus compter mes propres visites sur cet appareil'};
 b.addEventListener('click',()=>{try{on()?localStorage.removeItem('skipgc'):localStorage.setItem('skipgc','t')}catch(e){}maj()});maj()}
})();
