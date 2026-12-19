'use strict';
(async()=>{
/* affichage clair par défaut, sombre au choix */
const TH='kves-tdb-theme',theme=()=>document.documentElement.dataset.theme==='dark';
try{if(localStorage.getItem(TH)==='dark')document.documentElement.dataset.theme='dark'}catch(e){}
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const el=(t,a={},tx)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(tx!=null)e.textContent=tx;return e};
const h=(t,c,tx)=>{const e=document.createElement(t);if(c)e.className=c;if(tx!=null)e.textContent=tx;return e};
const fr=n=>Number(n||0).toLocaleString('fr-FR');
/* statistiques chiffrées (PBKDF2-SHA256 + AES-256-GCM) : la phrase secrète est celle du secret GitHub STATS_PASSPHRASE */
const b64=x=>Uint8Array.from(atob(x),ch=>ch.charCodeAt(0)),MEM='kves-stats-pw';
async function dechiffrer(E,pw){const S=crypto.subtle,k=await S.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);const key=await S.deriveKey({name:'PBKDF2',salt:b64(E.salt),iterations:E.iter,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt']);return JSON.parse(new TextDecoder().decode(await S.decrypt({name:'AES-GCM',iv:b64(E.iv)},key,b64(E.ct))))}
function ouvrir(E){return new Promise(res=>{const f=$('#verrou'),i=$('#vpw'),m=$('#vmsg'),c=$('#vmem');
const essai=async(pw,auto)=>{try{const d=await dechiffrer(E,pw);PW=pw;if(c.checked&&!auto)try{sessionStorage.setItem(MEM,pw)}catch(e){}f.hidden=true;res(d)}catch(e){if(auto){try{sessionStorage.removeItem(MEM)}catch(_){}m.textContent=''}else m.textContent='Phrase secrète incorrecte.';f.hidden=false;i.focus()}};
$('#attente').hidden=true;
f.addEventListener('submit',ev=>{ev.preventDefault();m.textContent='Ouverture…';essai(i.value,false)});
$('#voubli').addEventListener('click',()=>{try{sessionStorage.removeItem(MEM);localStorage.removeItem(MEM)}catch(e){}location.reload()});
let mem=null;try{localStorage.removeItem(MEM);mem=sessionStorage.getItem(MEM)}catch(e){}
if(mem)essai(mem,true);else{f.hidden=false;i.focus()}})}
const brut=async()=>{try{const r=await fetch('https://raw.githubusercontent.com/DarkAngelDaoud/KVES-Auto-Manag-Vitrine/stats-data/data.json?'+Date.now(),{cache:'no-store'});if(r.ok)return await r.json()}catch(e){}try{return await (await fetch('data.json?'+Date.now(),{cache:'no-store'})).json()}catch(e){return null}};
{const b=$('#vtheme'),maj=()=>{b.textContent=theme()?'Affichage clair':'Affichage sombre'};b.addEventListener('click',()=>{const d=!theme();if(d)document.documentElement.dataset.theme='dark';else delete document.documentElement.dataset.theme;try{d?localStorage.setItem(TH,'dark'):localStorage.removeItem(TH)}catch(e){}maj()});maj()}
let PW=null,CT=null,D=await brut(),OBJ=null;try{OBJ=await (await fetch('objectifs.json?'+Date.now(),{cache:'no-store'})).json()}catch(e){}
if(D&&D.ct){CT=D.ct;D=await ouvrir(D)}
if(!D||!D.updated){$('#attente').hidden=false;$('#attente').textContent="En attente de la première mise à jour automatique (lance le workflow « Mise à jour des statistiques » dans l'onglet Actions de GitHub).";return}
$('#attente').hidden=true;['.ctl','#courbe','#sources','#reseaux','#quand','#liens'].forEach(q=>{$(q).hidden=false});
const SITES=[['all','Tout'],['auto','Auto-Manag'],['cm','Coach-Mass']],RANGES=[[7,'7 jours'],[30,'30 jours'],[90,'90 jours']];
const match=(p,s)=>s==='all'||(s==='auto'&&/auto-manag/i.test(p))||(s==='cm'&&/coach-mass/i.test(p));
const PREF='kves-tdb-filtres';let site='all',range=30;try{const p=JSON.parse(localStorage.getItem(PREF)||'{}');if(SITES.some(x=>x[0]===p.site))site=p.site;if(RANGES.some(x=>x[0]===p.range))range=p.range}catch(e){}
const garder=()=>{try{localStorage.setItem(PREF,JSON.stringify({site,range}))}catch(e){}};
const TEST=n=>/^test/i.test(String(n||'').trim());
/* contacts : clics sur WhatsApp, Appeler et E-mail dans les vitrines (événements GoatCounter) */
const typeContact=p=>/whatsapp/i.test(p||'')?'wa':/appel/i.test(p||'')?'tel':/e-?mail/i.test(p||'')?'mail':null;
function contacts(s,ds){const set=new Set(ds),c={wa:0,tel:0,mail:0};(D.hits||[]).forEach(x=>{const t=x.event&&match(x.path||'',s)&&typeContact(x.path);if(t)(x.stats||[]).forEach(d=>{if(set.has(d.day))c[t]+=d.daily||0})});c.n=c.wa+c.tel+c.mail;return c}
/* clics sur « Ouvrir l'application » : comptés depuis le soir du 19 décembre 2026 ; le taux part du premier jour complet, le 20 */
const DEB_APPLI='2026-12-19';
function appli(s,ds){const m=perDay(s),u=ds.filter(d=>d>=DEB_APPLI),set=new Set(u),v=sum(u.filter(d=>d>DEB_APPLI).map(d=>m[d]||0));let n=0,nt=0;(D.hits||[]).forEach(x=>{if(x.event&&match(x.path||'',s)&&/-appli$/i.test(x.path||''))(x.stats||[]).forEach(d=>{if(set.has(d.day)){n+=d.daily||0;if(d.day>DEB_APPLI)nt+=d.daily||0}})});return{n,taux:v?nt/v*100:null}}
const COUL={auto:'Auto-Manag',cm:'Coach-Mass'};
function perDay(s){if(s==='all'){const a=perDay('auto'),c=perDay('cm'),m={};for(const k in a)m[k]=(m[k]||0)+a[k];for(const k in c)m[k]=(m[k]||0)+c[k];return m}const m={};(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',s))return;(x.stats||[]).forEach(d=>{m[d.day]=(m[d.day]||0)+(d.daily||0)})});return m}
const iso=d=>d.toISOString().slice(0,10);
function days(n){const out=[],end=new Date(Math.max(Date.now(),+new Date(D.updated)));for(let i=n-1;i>=0;i--){const d=new Date(end);d.setUTCDate(d.getUTCDate()-i);out.push(iso(d))}return out}
function seg(box,items,cur,on){box.replaceChildren();items.forEach(([v,l])=>{const b=h('button','',l);b.type='button';b.setAttribute('aria-pressed',String(v===cur));b.onclick=()=>{on(v)};box.appendChild(b)})}
const pct=(a,b)=>b?Math.round(a/b*100):0,sum=a=>a.reduce((x,y)=>x+y,0);
const URL_V={auto:'https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/',cm:'https://darkangeldaoud.github.io/KVES-Coach-Mass-Vitrine/'};
/* réseaux sociaux : lien court (?ref=) ou trace laissée par le réseau (l.facebook.com, lnkd.in…) */
const RS=[['facebook','Facebook','fb','#1877F2'],['instagram','Instagram','ig','#E1306C'],['whatsapp','WhatsApp','wa','#25D366'],['whatsapp-pro','WhatsApp Business','wapro','#128C7E'],['snapchat','Snapchat','snap','#F7D400'],['linkedin','LinkedIn','in','#0A66C2'],['tiktok','TikTok',null,'#111111']];
const LIENS=new Set(['facebook','instagram','instagram-bio','whatsapp','whatsapp-pro','snapchat','linkedin','tiktok-bio']);
function reseau(n){if(/whatsapp-?(pro|business)|w4b/.test(n))return 'whatsapp-pro';if(/whatsapp|(^|\W)wa\.me/.test(n))return 'whatsapp';if(/facebook|(^|\W)fb\.(me|com)|^fb$/.test(n))return 'facebook';if(/instagram/.test(n))return 'instagram';if(/linkedin|lnkd\.in/.test(n))return 'linkedin';if(/snapchat|^snap$/.test(n))return 'snapchat';if(/tiktok/.test(n))return 'tiktok';return null}
const FAM=[['social','Réseaux sociaux'],['liens','QR codes, vidéos et appli'],['recherche','Recherche (Google…)'],['sites','Autres sites'],['direct','Accès direct']];
const AUTRES={'qr':'QR code','qr-affiche':'QR affiche','qr-carte':'QR carte de visite','qr-flyer':'QR flyer','qr-video':'QR dans les vidéos','video-fr':'Vidéo en français','video-darija':'Vidéo en darija','video-arabe':'Vidéo en arabe','app':'Application'};
function classer(n){if(!n)return{fam:'direct',cle:'direct',nom:'Accès direct'};const r=reseau(n);if(r){const x=RS.find(c=>c[0]===r);return{fam:'social',cle:r,nom:x[1],lien:LIENS.has(n)}}
 if(AUTRES[n])return{fam:'liens',cle:n,nom:AUTRES[n]};if(/^qr/.test(n))return{fam:'liens',cle:n,nom:'QR '+n.slice(2).replace(/^-/,'')};
 if(/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|qwant|yandex|baidu)\./.test(n)||/^(google|bing|duckduckgo)$/.test(n))return{fam:'recherche',cle:'recherche',nom:'Recherche (Google, Bing…)'};
 return{fam:'sites',cle:'site:'+n,nom:n.replace(/^https?:\/\//,'').replace(/^www\./,'')}}
/* provenances de la période choisie (refs7 / refs30 / refs90 depuis la mise à jour du workflow ; sinon 90 jours) */
let refsPeriode=true;
function refsDe(x){const k='refs'+range;if(x[k])return x[k];refsPeriode=false;return x.refs||[]}
function sources(s=site){refsPeriode=true;const m=new Map();(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',s))return;refsDe(x).forEach(r=>{const n=(r.name||'').trim().toLowerCase();if(TEST(n))return;const c=classer(n),e=m.get(c.cle)||{...c,count:0,lien:0,trace:0};e.count+=r.count;if(c.fam==='social')c.lien?e.lien+=r.count:e.trace+=r.count;m.set(c.cle,e)})});return [...m.values()].sort((a,b)=>(a.fam==='direct')-(b.fam==='direct')||b.count-a.count)}
function barre(v,mx,coul){const b=h('span','barre');b.setAttribute('aria-hidden','true');if(v){const i=h('i',coul);i.style.width=Math.max(2,v/mx*100)+'%';b.appendChild(i)}return b}
function draw(){
 seg($('#sites'),SITES,site,v=>{if(v===site)return;site=v;garder();draw()});seg($('#range'),RANGES,range,v=>{if(v===range)return;range=v;garder();draw()});
 const m=perDay(site),ds=days(range),vals=ds.map(d=>m[d]||0),tot=sum(vals);
 const prevDs=days(range*2).slice(0,range),prev=sum(prevDs.map(d=>m[d]||0)),avant=D.from&&prevDs[0]>=String(D.from).slice(0,10);
 const src=sources(),stot=sum(src.map(x=>x.count)),soc=sum(src.filter(x=>x.fam==='social').map(x=>x.count)),best=src.find(x=>x.fam!=='direct');
 // chiffres clés utiles
 const k=$('#kpis');k.replaceChildren();let ki=0;
 const kpi=({lbl,val,evo,note,spark})=>{const e=h('div','kpi');e.style.animationDelay=(ki++*60)+'ms';e.appendChild(h('span','lbl',lbl));const v=h('b');e.appendChild(v);
  if(Array.isArray(val))compte(v,val[0],'kpi'+ki,val[1]||'',val[2]||0);else v.textContent=val;
  const pd=h('div','pied');if(evo)pd.appendChild(h('span','evo '+evo[1],evo[0]));if(note)pd.appendChild(h('span','',note));e.appendChild(pd);if(spark)e.appendChild(spark);k.appendChild(e)};
 const ecart=(a,b)=>{if(!b)return null;const d=Math.round((a-b)/b*100);return [(d>0?'+':d<0?'−':'')+Math.abs(d)+' %',d>0?'up':d<0?'down':'']};
 kpi({lbl:'Visites · '+range+' jours',val:[tot],evo:avant?ecart(tot,prev):null,note:avant&&prev?'vs '+range+' j d’avant':'environ '+frd(tot/debut(ds).length,1)+' par jour',spark:spark(vals.slice(-debut(ds).length))});
 const auj=m[ds[ds.length-1]]||0,hier=m[ds[ds.length-2]]||0,dh=auj-hier;
 kpi({lbl:'Aujourd’hui',val:[auj],evo:[(dh>0?'+':dh<0?'−':'±')+Math.abs(dh),dh>0?'up':dh<0?'down':''],note:'vs hier ('+fr(hier)+')'});
 const ct=contacts(site,ds),nc=ct.n,pl=(n,m)=>fr(n)+' '+m+(n>1&&m!=='WhatsApp'?'s':'');
 kpi({lbl:'Contacts',val:[nc],evo:avant?ecart(nc,contacts(site,prevDs).n):null,note:nc?[[ct.wa,'WhatsApp'],[ct.tel,'appel'],[ct.mail,'e-mail']].filter(x=>x[0]).map(x=>pl(...x)).join(' · '):'clics sur WhatsApp, Appeler et E-mail'});
 const ap=appli(site,ds);kpi({lbl:'Vers l’application',val:[ap.n],note:ap.taux!=null?frd(Math.min(100,ap.taux),0)+' % des visites'+(ds[0]<=DEB_APPLI?' depuis le 20 déc.':''):'clics comptés depuis le 19 déc.'});
 objectifCarte();
 kpi({lbl:'Réseaux sociaux',val:[pct(soc,stot),' %'],note:best?'1re source : '+best.nom+' ('+pct(best.count,stot)+' %)':'pas encore de provenance'});
 compareCarte(ds,avant?prevDs:null);sourcesCarte(src,stot);courbe(ds,vals,m);lists();reseauxCarte(src);quandCarte(ds);liensCarte();entete();
}
/* les deux vitrines côte à côte, quel que soit le filtre */
function compareCarte(ds,prevDs){const c=$('#compare');c.hidden=false;c.replaceChildren(h('h2','','Les deux vitrines côte à côte'),h('p','sous-t',range+' derniers jours'));
 const jours=debut(ds),A=['auto','cm'].map(s=>{const m=perDay(s),v=sum(ds.map(d=>m[d]||0)),p=prevDs?sum(prevDs.map(d=>m[d]||0)):0,k=contacts(s,ds).n,b=sources(s).find(x=>x.fam!=='direct'),top=jours.reduce((a,d)=>(m[d]||0)>(m[a]||0)?d:a,jours[0]);return{s,v,p,k,b,top,mt:m[top]||0}});
 const t=h('table','cmp'),tr=(l,f,best)=>{const r=h('tr');const th=h('th','',l);th.scope='row';r.appendChild(th);const n=best&&A.map(best);A.forEach((x,i)=>{const td=h('td',n&&n[i]>n[1-i]?'mieux':'',f(x));if(n&&n[i]>n[1-i])td.appendChild(h('span','vh',' (meilleur)'));r.appendChild(td)});return r};
 const hd=h('tr');hd.appendChild(h('td'));A.forEach(x=>{const th=h('th');th.scope='col';th.appendChild(h('i','s-'+x.s));th.appendChild(document.createTextNode(COUL[x.s]));hd.appendChild(th)});const th=h('thead');th.appendChild(hd);t.appendChild(th);
 const tb=h('tbody');tb.appendChild(tr('Visites',x=>fr(x.v),x=>x.v));
 if(prevDs&&A.some(x=>x.p))tb.appendChild(tr('Évolution',x=>{if(!x.p)return '–';const d=Math.round((x.v-x.p)/x.p*100);return (d>0?'+':d<0?'−':'')+Math.abs(d)+' %'}));
 tb.appendChild(tr('Visites par jour',x=>frd(x.v/jours.length,1)));
 tb.appendChild(tr('Contacts',x=>fr(x.k),x=>x.k));
 tb.appendChild(tr('Contacts pour 100 visites',x=>x.v?frd(x.k/x.v*100,1):'–',x=>x.v?x.k/x.v:0));
 const ap=x=>appli(x.s,ds);tb.appendChild(tr('Vers l’application',x=>fr(ap(x).n),x=>ap(x).n));
 tb.appendChild(tr('Première source',x=>x.b?x.b.nom:'–'));
 tb.appendChild(tr('Meilleur jour',x=>x.mt?new Date(x.top+'T00:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})+' ('+fr(x.mt)+')':'–'));
 t.appendChild(tb);c.appendChild(t)}
/* chiffres jour par jour, avec export pour tableur ; O = ordinateur, M = mobile dans le nom du fichier */
function tableJours(ds){const c=$('#jours');const ouvert=!!c.querySelector('details[open]');c.replaceChildren();const a=perDay('auto'),m=perDay('cm'),L=[...ds].reverse().map(d=>({d,a:a[d]||0,m:m[d]||0,k:contacts('all',[d]).n,p:d<DEB_APPLI?null:appli('all',[d]).n}));
 const dt=h('details');dt.open=ouvert;dt.appendChild(h('summary','','Voir les chiffres jour par jour'));const z=h('div','defile');z.tabIndex=0;z.setAttribute('role','region');z.setAttribute('aria-label','Chiffres jour par jour');const t=h('table','cmp jours'),hd=h('tr');
 ['Jour','Auto-Manag','Coach-Mass','Contacts','Vers appli'].forEach(x=>{const e=h('th','',x);e.scope='col';hd.appendChild(e)});const th=h('thead');th.appendChild(hd);t.appendChild(th);const tb=h('tbody');
 L.forEach(x=>{const r=h('tr');const j=h('th','',new Date(x.d+'T00:00:00Z').toLocaleDateString('fr-FR',{weekday:'short',day:'2-digit',month:'2-digit',timeZone:'UTC'}));j.scope='row';r.appendChild(j);[x.a,x.m,x.k,x.p].forEach(v=>r.appendChild(h('td',v?'':'zero',v==null?'–':fr(v))));tb.appendChild(r)});t.appendChild(tb);z.appendChild(t);dt.appendChild(z);
 const b=h('button','copie','Télécharger pour Excel (CSV)');b.type='button';b.onclick=()=>{const txt='\ufeffJour;Auto-Manag;Coach-Mass;Contacts;Vers application\r\n'+L.map(x=>[x.d,x.a,x.m,x.k,x.p==null?'':x.p].join(';')).join('\r\n')+'\r\n',u=URL.createObjectURL(new Blob([txt],{type:'text/csv'})),l=document.createElement('a');l.href=u;l.download='kves-statistiques-'+iso(new Date())+(matchMedia('(pointer: coarse)').matches?'-M':'-O')+'.csv';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)};dt.appendChild(b);c.appendChild(dt)}
/* compteurs qui défilent jusqu'à la nouvelle valeur */
const CALME=matchMedia('(prefers-reduced-motion: reduce)').matches,AVANT={};
const frd=(v,dec)=>Number(v||0).toLocaleString('fr-FR',{minimumFractionDigits:dec,maximumFractionDigits:dec});
function spark(vals){const n=vals.length,mx=Math.max(1,...vals),pts=vals.map((v,i)=>[n>1?i/(n-1)*100:50,30-v/mx*26]),d='M'+pts.map(p=>p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' L'),s=el('svg',{class:'spark',viewBox:'0 0 100 32',preserveAspectRatio:'none','aria-hidden':'true'});
 s.appendChild(el('path',{class:'a',d:d+' L100 32 L0 32 Z'}));s.appendChild(el('path',{class:'l',d}));return s}
function compte(n,v,cle,suf='',dec=0){const de=AVANT[cle]||0;AVANT[cle]=v;if(CALME||de===v){n.textContent=frd(v,dec)+suf;return}
 const t0=performance.now(),dur=700;const pas=t=>{const x=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-x,3);n.textContent=frd(de+(v-de)*e,dec)+suf;if(x<1)requestAnimationFrame(pas)};requestAnimationFrame(pas)}
/* en-tête : visites du jour, fraîcheur des données */
function ilya(t){const m=Math.max(0,Math.round((Date.now()-new Date(t))/60000));if(m<1)return 'à l’instant';if(m<60)return 'il y a '+m+' min';const hh=Math.floor(m/60);if(hh<24)return 'il y a '+hh+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'');return 'le '+new Date(t).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short',timeZone:'Africa/Casablanca'})}
function entete(){$('#direct').hidden=false;$('#actu').hidden=false;const vieux=Date.now()-new Date(D.updated)>432e5;$('#direct').classList.toggle('vieux',vieux);$('#maj').textContent=(vieux?'Chiffres anciens : ':'Chiffres mis à jour ')+ilya(D.updated);
 $('#direct').title='Dernière mise à jour des chiffres : '+new Date(D.updated).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short',timeZone:'Africa/Casablanca'})+'. GitHub les actualise plusieurs fois par jour ; la page les reprend toute seule.'}
function sourcesCarte(src,stot){const c=$('#sources');c.replaceChildren();
 c.appendChild(h('h2','','D’où viennent tes visiteurs ?'));
 c.appendChild(h('p','sous-t',(refsPeriode?range+' derniers jours':'90 derniers jours (la période choisie s’appliquera après la prochaine mise à jour automatique)')+' · '+(SITES.find(s=>s[0]===site)[1])));
 if(!stot){c.appendChild(h('p','empty','Pas encore de visites sur cette période.'));return}
 // barre empilée par famille
 const fam=FAM.map(([f,l])=>({f,l,n:sum(src.filter(x=>x.fam===f).map(x=>x.count))})).filter(x=>x.n);
 const st=h('div','pile');st.setAttribute('role','img');st.setAttribute('aria-label',fam.map(x=>x.l+' '+pct(x.n,stot)+' %').join(', '));
 fam.forEach(x=>{const i=h('i');i.style.flexGrow=x.n;i.className='f-'+x.f;i.title=x.l+' : '+fr(x.n);st.appendChild(i)});c.appendChild(st);
 const lg=h('div','fams');fam.forEach(x=>{const s=h('span','fam');const d=h('i','f-'+x.f);s.appendChild(d);s.appendChild(h('b','',pct(x.n,stot)+' %'));s.appendChild(document.createTextNode(' '+x.l));lg.appendChild(s)});c.appendChild(lg);
 // classement détaillé
 const mx=Math.max(...src.map(x=>x.count)),lst=h('ol','classement');
 src.slice(0,8).forEach(x=>{const li=h('li','row');const t=h('span','nom');t.appendChild(h('i','pt f-'+x.fam));t.appendChild(document.createTextNode(x.nom));li.appendChild(t);const nn=h('span','n',fr(x.count));nn.appendChild(h('small','',pct(x.count,stot)+' %'));li.appendChild(nn);li.appendChild(barre(x.count,mx,'f-'+x.fam));lst.appendChild(li)});
 c.appendChild(lst);
 if(src.some(x=>x.fam==='direct'))c.appendChild(h('p','note','Accès direct : lien partagé sans lien court, adresse tapée ou favori.'))}
/* premier jour compté : les jours vides d'avant n'apprennent rien (7 jours affichés au minimum) */
function debut(ds){const m=perDay('all'),i=ds.findIndex(d=>m[d]);return i<0?ds:ds.slice(Math.max(0,Math.min(i,ds.length-7)))}
function courbe(ds,vals){ds=debut(ds);vals=vals.slice(-ds.length);tableJours(ds);const W=Math.max(300,Math.min(960,Math.round($('#chart').clientWidth||900))),H=W<600?200:240,P={l:36,r:8,t:10,b:26},mx=Math.max(4,...vals),bw=(W-P.l-P.r)/ds.length,svg=el('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Visites par jour'});
 for(let i=0;i<=4;i++){const y=P.t+(H-P.t-P.b)*i/4;svg.appendChild(el('line',{x1:P.l,x2:W-P.r,y1:y,y2:y,class:'gl'}));svg.appendChild(el('text',{x:P.l-6,y:y+4,'text-anchor':'end',class:'ax'},fr(Math.round(mx*(4-i)/4))))}
 const parts=site==='all'?[['auto',perDay('auto')],['cm',perDay('cm')]]:[[site,perDay(site)]];
 ds.forEach((d,i)=>{let base=H-P.b;const lb=Math.min(36,bw*0.7),x=P.l+i*bw+(bw-lb)/2,jour=new Date(d+'T00:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'});
  parts.forEach(([k,pm])=>{const v=pm[d]||0;if(!v)return;const hh=(H-P.t-P.b)*v/mx;base-=hh;const r=el('rect',{x,y:base,width:Math.max(1,lb),height:Math.max(1,hh),rx:Math.min(3,bw*0.2),class:'bar s-'+k,'data-i':i});r.style.animationDelay=Math.round(i*Math.min(18,500/ds.length))+'ms';svg.appendChild(r)})});
 ds.forEach((d,i)=>{const c=el('rect',{x:P.l+i*bw,y:P.t,width:bw,height:H-P.t-P.b,class:'col','data-i':i});svg.insertBefore(c,svg.firstChild)});
 interactif(svg,ds,parts)
 const step=Math.ceil(ds.length/(W<600?4:7));ds.forEach((d,i)=>{if(i%step===0&&ds.length-1-i>=step*0.8||i===ds.length-1)svg.appendChild(el('text',{x:i===ds.length-1?W-P.r:P.l+i*bw+bw/2,y:H-8,'text-anchor':i===ds.length-1?'end':'middle',class:'ax'},new Date(d+'T00:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})))});
 const vieux=$('#chart svg');vieux?vieux.replaceWith(svg):$('#chart').prepend(svg);$('#bulle').hidden=true;
 const lg=$('#legende');lg.replaceChildren();parts.forEach(([k,pm])=>{const s=h('span','lg');s.appendChild(h('i','s-'+k));s.appendChild(document.createTextNode(COUL[k]+' '));s.appendChild(h('b','',fr(sum(ds.map(d=>pm[d]||0)))));lg.appendChild(s)})}
function interactif(svg,ds,parts){const b=$('#bulle'),box=$('#chart');let cur=-1;
 const montre=i=>{if(i===cur)return;cur=i;svg.querySelectorAll('.col.on').forEach(x=>x.classList.remove('on'));svg.querySelectorAll('.bar').forEach(x=>x.classList.toggle('flou',+x.dataset.i!==i));
  const col=svg.querySelector('.col[data-i="'+i+'"]');col.classList.add('on');const d=ds[i];b.replaceChildren(h('b','',new Date(d+'T00:00:00Z').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})));
  let t=0;parts.forEach(([k,pm])=>{const v=pm[d]||0;t+=v;const s=h('span');s.appendChild(h('i','s-'+k));s.appendChild(document.createTextNode(COUL[k]+' : '+fr(v)));b.appendChild(s)});if(parts.length>1)b.appendChild(h('span','','Total : '+fr(t)));
  if(!t)b.appendChild(h('span','','Aucune visite'));b.hidden=false;const r=col.getBoundingClientRect(),o=box.getBoundingClientRect(),w=b.offsetWidth,x=Math.min(Math.max(r.left-o.left+r.width/2,w/2),o.width-w/2);b.style.left=x+'px'};
 const cache=()=>{cur=-1;b.hidden=true;svg.querySelectorAll('.col.on').forEach(x=>x.classList.remove('on'));svg.querySelectorAll('.bar.flou').forEach(x=>x.classList.remove('flou'))};
 const sur=e=>{const t=e.target.closest('[data-i]');if(t)montre(+t.dataset.i)};
 svg.addEventListener('pointermove',sur);svg.addEventListener('pointerdown',sur);svg.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')cache()});
 CACHER=cache}
let CACHER=()=>{};document.addEventListener('pointerdown',e=>{if(!e.target.closest('#chart'))CACHER()},{passive:true});
const LISTS=[['locations','Pays'],['sizes','Appareils']];
const SZ={phone:'Téléphone',largephone:'Téléphone',tablet:'Tablette',desktop:'Ordinateur',desktophd:'Grand écran',unknown:'Inconnu'};
let RG=null;try{RG=new Intl.DisplayNames(['fr'],{type:'region'})}catch(e){}
function lab(k,x){if(k==='sizes')return SZ[x.id]||x.name||x.id||'Inconnu';
 if(k==='locations'){let r=null;try{r=RG&&x.id&&RG.of(String(x.id).toUpperCase())}catch(e){}return r&&r!==String(x.id).toUpperCase()?r:(x.name||'Inconnu')}
 return x.name||'Inconnu'}
function siteList(key){const m=new Map();(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',site))return;((x.lists||{})[key]||[]).forEach(r=>{const k=key==='sizes'?lab(key,r):(r.id||r.name),e=m.get(k)||{id:key==='sizes'?k:r.id,name:r.name,count:0};e.count+=r.count;m.set(k,e)})});return [...m.values()].sort((a,b)=>b.count-a.count)}
function lists(){const g=$('#lists');g.replaceChildren();const c=h('section','card');c.appendChild(h('h2','','Pays et appareils'));c.appendChild(h('p','sous-t','90 derniers jours'));
 const cols=h('div','deux');LISTS.forEach(([key,title])=>{const a=siteList(key).filter(x=>x.count>0),tt=sum(a.map(x=>x.count)),b=h('div');b.appendChild(h('h3','',title));
  if(!a.length)b.appendChild(h('p','empty','Pas encore de données.'));else{const mx=a[0].count;a.slice(0,3).forEach(x=>{const r=h('div','row');r.appendChild(h('span','',key==='sizes'?x.id:lab(key,x)));r.appendChild(h('span','n',pct(x.count,tt)+' %'));r.appendChild(barre(x.count,mx,key==='sizes'?'vert':'bleu'));b.appendChild(r)})}
  cols.appendChild(b)});c.appendChild(cols);g.appendChild(c)}
/* où publier en priorité : tous les réseaux, même ceux qui n'ont encore rien donné */
function reseauxCarte(src){const c=$('#reseaux');c.replaceChildren();c.appendChild(h('h2','','Où publier en priorité ?'));
 c.appendChild(h('p','sous-t','Visites et contacts venus de chaque réseau · '+(refsPeriode?range+' derniers jours':'90 derniers jours')));
 const cr=contactsReseaux(),l=RS.map(([cle,nom])=>({nom,n:(src.find(x=>x.cle===cle)||{}).count||0,c:cr[cle]||0})).sort((a,b)=>b.c-a.c||b.n-a.n),mx=Math.max(1,...l.map(x=>x.n)),tt=sum(l.map(x=>x.n));
 const ol=h('ol','classement podium');l.filter(x=>x.n).forEach((x,i)=>{const li=h('li','row'+(x.n?'':' nul'));const t=h('span','nom');t.appendChild(h('span','rang',String(i+1)));t.appendChild(document.createTextNode(x.nom));li.appendChild(t);
  const nn=h('span','n',fr(x.n)+' visite'+(x.n>1?'s':''));nn.appendChild(h('small','',x.c?'· '+fr(x.c)+' contact'+(x.c>1?'s':'')+' ('+pct(x.c,x.n)+' %)':'· 0 contact'));li.appendChild(nn);li.appendChild(barre(x.n,mx,i===0?'vert':'bleu'));ol.appendChild(li)});c.appendChild(ol);
 const a=l.filter(x=>x.n),z=l.filter(x=>!x.n).map(x=>x.nom);
 const ac=a.filter(x=>x.c);c.appendChild(h('p','note',ac.length?('C’est '+ac[0].nom+' qui t’amène le plus de contacts : publie d’abord là'+(a[0]!==ac[0]?', puis sur '+a[0].nom+' pour les visites':'')+'.'+(z.length?' Pas encore de visite via '+z.join(', ')+'.':'')):a.length?('Publie d’abord sur '+a[0].nom+(a[1]?', puis '+a[1].nom:'')+'.'+(z.length?' Pas encore de visite via '+z.join(', ')+' : utilise leurs liens courts.':'')):'Pas encore de visite venue des réseaux : partage tes liens courts (en bas de page).'))}
/* contacts (clics WhatsApp / Appeler) par réseau d'origine */
function contactsReseaux(){const m={};(D.hits||[]).forEach(x=>{if(!x.event||!match(x.path||'',site)||!typeContact(x.path))return;(x['refs'+range]||[]).forEach(r=>{const n=(r.name||'').trim().toLowerCase();if(TEST(n))return;const k=reseau(n);if(k)m[k]=(m[k]||0)+r.count})});return m}
/* objectif du mois (fichier objectifs.json du dépôt), pour les deux vitrines */
/* objectifs modifiables : enregistrés sur l'appareil, et dans objectifs.json (tous les appareils + bilan e-mail) si une clé GitHub est enregistrée */
const OBJ_LOC='kves-objectifs',GH_KEY='kves-gh',GH_API='https://api.github.com/repos/DarkAngelDaoud/KVES-Auto-Manag-Vitrine/contents/objectifs.json';
try{const l=JSON.parse(localStorage.getItem(OBJ_LOC)||'null');if(l&&l.visites_par_mois!=null)OBJ=l}catch(e){}
let EDIT=false;
const b64u=t=>btoa(String.fromCharCode(...new TextEncoder().encode(t)));
async function enregistrerPartout(o,cle){const hd={Authorization:'Bearer '+cle,Accept:'application/vnd.github+json'};
 const r=await fetch(GH_API+'?ref=main',{headers:hd});if(!r.ok)throw new Error(r.status===401||r.status===403?'clé GitHub refusée':'GitHub '+r.status);const sha=(await r.json()).sha;
 const p=await fetch(GH_API,{method:'PUT',headers:{...hd,'Content-Type':'application/json'},body:JSON.stringify({message:'Objectifs du mois modifiés depuis le tableau',sha,branch:'main',content:b64u(JSON.stringify(o,null,2)+'\n')})});
 if(!p.ok)throw new Error(p.status===401||p.status===403?'clé GitHub refusée':'GitHub '+p.status)}
function objectifForm(c){const f=h('form','obj-form');f.noValidate=true;const cle=(()=>{try{return (()=>{try{localStorage.removeItem(GH_KEY);return sessionStorage.getItem(GH_KEY)}catch(e){return ''}})()||''}catch(e){return ''}})();
 const champ=(lbl,val)=>{const l=h('label','',lbl);const i=document.createElement('input');i.type='number';i.min='0';i.step='1';i.inputMode='numeric';i.value=val||'';l.appendChild(i);f.appendChild(l);return i};
 const iv=champ('Visites par mois',OBJ&&OBJ.visites_par_mois),ic=champ('Contacts par mois',OBJ&&OBJ.contacts_par_mois);
 const d=h('details','partout');d.appendChild(h('summary','',cle?'Enregistré aussi pour tous tes appareils et le bilan e-mail ✓':'Appliquer aussi sur tous tes appareils et dans le bilan e-mail'));
 const lk=h('label','','Clé GitHub (à coller une seule fois)');const ik=document.createElement('input');ik.type='password';ik.autocomplete='off';ik.placeholder=cle?'déjà enregistrée sur cet appareil':'github_pat_…';lk.appendChild(ik);d.appendChild(lk);
 d.appendChild(h('p','note','Crée-la sur github.com > Settings > Developer settings > Fine-grained tokens : dépôt KVES-Auto-Manag-Vitrine seulement, permission « Contents : Read and write ». Elle reste sur cet appareil.'));
 if(cle){const ou=h('button','lien','Oublier la clé sur cet appareil');ou.type='button';ou.onclick=()=>{try{sessionStorage.removeItem(GH_KEY);localStorage.removeItem(GH_KEY)}catch(e){}objectifCarte()};d.appendChild(ou)}f.appendChild(d);
 const bas=h('div','obj-act');const ok=h('button','prim','Enregistrer');ok.type='submit';const an=h('button','sec','Annuler');an.type='button';an.onclick=()=>{EDIT=false;objectifCarte()};bas.appendChild(ok);bas.appendChild(an);const msg=h('span','note');msg.setAttribute('role','status');bas.appendChild(msg);f.appendChild(bas);
 f.addEventListener('submit',async ev=>{ev.preventDefault();const v=Math.max(0,parseInt(iv.value,10)||0),cc=Math.max(0,parseInt(ic.value,10)||0);if(!v&&!cc){msg.textContent='Indique au moins un objectif.';return}
  const o={visites_par_mois:v,contacts_par_mois:cc};const k=ik.value.trim()||cle;OBJ=o;try{localStorage.setItem(OBJ_LOC,JSON.stringify(o))}catch(e){}
  if(!k){EDIT=false;objectifCarte();$('#objectif .etat-obj').textContent='Enregistré sur cet appareil.';return}
  ok.disabled=true;msg.textContent='Enregistrement…';try{await enregistrerPartout(o,k);try{if(ik.value.trim())sessionStorage.setItem(GH_KEY,k);localStorage.removeItem(OBJ_LOC)}catch(e){}EDIT=false;objectifCarte();$('#objectif .etat-obj').textContent='Enregistré partout ✓ (tableau et bilan e-mail)'}
  catch(e){ok.disabled=false;msg.textContent='Enregistré sur cet appareil seulement : '+e.message+'.'}});
 c.appendChild(f);iv.focus()}
function objectifCarte(){const c=$('#objectif');c.replaceChildren();c.hidden=false;
 const mod=h('button','modif',EDIT?'':'Modifier');mod.type='button';mod.hidden=EDIT;mod.onclick=()=>{EDIT=true;objectifCarte()};
 if(EDIT||!OBJ||!(OBJ.visites_par_mois||OBJ.contacts_par_mois)){const t=h('div','tete');t.appendChild(h('h2','','Objectif du mois'));c.appendChild(t);if(EDIT)objectifForm(c);else{const b=h('button','prim','Fixer un objectif');b.type='button';b.onclick=()=>{EDIT=true;objectifCarte()};c.appendChild(b)}return}
 const now=new Date(),mois=iso(now).slice(0,7),jours=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,0)).getUTCDate(),jr=now.getUTCDate();
 const pm=perDay('all');let vis=0;for(const d in pm)if(d.startsWith(mois))vis+=pm[d];let con=0;(D.hits||[]).forEach(x=>{if(x.event&&typeContact(x.path))(x.stats||[]).forEach(d=>{if(String(d.day).startsWith(mois))con+=d.daily||0})});
 const t=h('div','tete');t.appendChild(h('h2','','Objectif de '+now.toLocaleDateString('fr-FR',{month:'long',timeZone:'UTC'})));const dr=h('div','droite');dr.appendChild(h('span','sous-t','les deux vitrines · jour '+jr+' sur '+jours));dr.appendChild(mod);t.appendChild(dr);c.appendChild(t);
 const g=h('div','obj');[[vis,OBJ.visites_par_mois,'visites'],[con,OBJ.contacts_par_mois,'contacts']].forEach(([v,o,l])=>{if(!o)return;const b=h('div','ob'),p=Math.min(100,v/o*100),proj=Math.round(v/jr*jours);
  const l1=h('div','ol');l1.appendChild(h('b','',fr(v)+' / '+fr(o)+' '+l));l1.appendChild(h('span',v>=o?'evo up':proj>=o?'evo up':'evo',v>=o?'atteint ✓':Math.round(p)+' %'));b.appendChild(l1);
  const s=h('span','jauge');s.setAttribute('aria-hidden','true');if(v){const f=h('i',v>=o||proj>=o?'ok':'fg');f.style.width=Math.max(2,p)+'%';s.appendChild(f)}const rp=h('i','rep');rp.style.left=jr/jours*100+'%';s.appendChild(rp);b.appendChild(s);
  b.appendChild(h('small','',v>=o?'Bravo, objectif atteint.':'Au rythme actuel : environ '+fr(proj)+' '+l+' à la fin du mois'+(proj>=o?' : objectif en vue.':'.')));g.appendChild(b)});c.appendChild(g);c.appendChild(h('p','note etat-obj',''))}
/* quand viennent les visiteurs : jour de la semaine et heure */
const JOURS=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'],JOURS_L=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
function quandCarte(ds){const c=$('#quand');c.replaceChildren();c.appendChild(h('h2','','Quand viennent tes visiteurs ?'));c.appendChild(h('p','sous-t',range+' derniers jours'));
 const set=new Set(ds),j=Array(7).fill(0),hr=Array(24).fill(0);let avecH=false;
 (D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',site))return;(x.stats||[]).forEach(d=>{if(!set.has(d.day))return;const w=(new Date(d.day+'T00:00:00Z').getUTCDay()+6)%7;j[w]+=d.daily||0;if(Array.isArray(d.hourly)){avecH=true;d.hourly.forEach((v,i)=>{if(i<24)hr[i]+=v||0})}})});
 if(!sum(j)){c.appendChild(h('p','empty','Pas encore de visites sur cette période.'));return}
 const bj=j.indexOf(Math.max(...j)),bh=hr.indexOf(Math.max(...hr));
 c.appendChild(h('p','moment',avecH&&sum(hr)?'Meilleur moment : le '+JOURS_L[bj]+', vers '+bh+' h':'Meilleur jour : le '+JOURS_L[bj]));
 c.appendChild(h('h3','mini-t','Par jour de la semaine'));c.appendChild(mini(j,JOURS,bj));
 c.appendChild(h('h3','mini-t','Par heure'));if(avecH)c.appendChild(mini(hr,hr.map((_,i)=>i%6===0?i+' h':''),bh));else c.appendChild(h('p','empty','Les heures s’afficheront après la prochaine mise à jour automatique.'))}
function mini(v,lab,best){const n=v.length,W=300,H=74,mx=Math.max(1,...v),bw=W/n,s=el('svg',{class:'mini',viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':lab.map((l,i)=>(l||i+' h')+' : '+v[i]).join(', ')});
 v.forEach((x,i)=>{const hh=Math.max(x?3:1.5,(H-18)*x/mx),r=el('rect',{x:i*bw+bw*.14,y:H-16-hh,width:bw*.72,height:hh,rx:Math.min(3,bw*.2),class:'bar '+(i===best&&x?'top':x?'':'vide')});r.style.animationDelay=(i*20)+'ms';r.appendChild(el('title',{},(lab[i]||i+' h')+' : '+fr(x)));s.appendChild(r);
  if(lab[i])s.appendChild(el('text',{x:n>7?i*bw:i*bw+bw/2,y:H-3,'text-anchor':n>7?'start':'middle',class:'ax'},lab[i]))});return s}
function liensCarte(){const c=$('#liens');c.replaceChildren();const sm=h('summary','','Tes liens à partager');c.appendChild(sm);
 const vs=site==='all'?['auto','cm']:[site];vs.forEach(v=>{if(vs.length>1)c.appendChild(h('h3','',COUL[v]));const l=h('div','liens');
  RS.filter(r=>r[2]).forEach(([,nom,court,col])=>{const u=URL_V[v]+court,r=h('div','lien-l');const d=h('i','pt');d.style.background=col;r.appendChild(d);r.appendChild(h('span','ln',nom));r.appendChild(h('code','',u.replace('https://','')));
   const b=h('button','copie','Copier');b.type='button';b.onclick=async()=>{try{await navigator.clipboard.writeText(u);b.textContent='Copié ✓'}catch(e){b.textContent='Échec'}setTimeout(()=>{b.textContent='Copier'},1800)};r.appendChild(b);l.appendChild(r)});c.appendChild(l)})}
draw();
/* actualisation automatique : nouvelles données toutes les 3 minutes (et au retour sur l'onglet) */
let dernier=Date.now(),occupe=false;
async function actualiser(){if(occupe)return;occupe=true;dernier=Date.now();const bt=$('#actu');bt.classList.add('tourne');
 try{const E=await brut();if(E&&E.ct&&E.ct!==CT&&PW){const d=await dechiffrer(E,PW);CT=E.ct;if(d&&d.updated){D=d;draw();$('#kpis').classList.add('neuf');setTimeout(()=>$('#kpis').classList.remove('neuf'),1300)}}else if(E&&!E.ct&&E.updated&&E.updated!==D.updated){D=E;draw()}else entete()}catch(e){entete()}
 setTimeout(()=>bt.classList.remove('tourne'),400);occupe=false}
$('#actu').addEventListener('click',actualiser);
let largeur=$('#chart').clientWidth,tempo;addEventListener('resize',()=>{clearTimeout(tempo);tempo=setTimeout(()=>{const l=$('#chart').clientWidth;if(Math.abs(l-largeur)>40){largeur=l;courbe(days(range),days(range).map(d=>perDay(site)[d]||0))}},250)});
setInterval(()=>{if(!document.hidden)actualiser()},180000);
setInterval(()=>{if(!document.hidden)entete()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-dernier>60000)actualiser()});
{const b=$('#vmoi'),on=()=>{try{return localStorage.getItem('skipgc')==='t'}catch(e){return false}},maj=()=>{b.textContent=on()?'Mes visites ne sont pas comptées sur cet appareil (réactiver)':'Ne plus compter mes propres visites sur cet appareil'};
 b.addEventListener('click',()=>{try{on()?localStorage.removeItem('skipgc'):localStorage.setItem('skipgc','t')}catch(e){}maj()});maj()}
})();
