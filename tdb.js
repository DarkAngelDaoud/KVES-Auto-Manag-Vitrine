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
/* un clic appartient à la vitrine qui commence son nom (auto-manag-vers-coach-mass = Auto-Manag) */
const match=(p,s)=>{if(s==='all')return true;const e=/^(auto-manag|coach-mass)-/i.exec(p||'');return e?(e[1].toLowerCase()==='auto-manag'?'auto':'cm')===s:(s==='auto'?/auto-manag/i:/coach-mass/i).test(p||'')};
/* passages d'une vitrine à l'autre : le même visiteur ne compte qu'une fois dans « Tout » */
const versSite=p=>/-vers-coach-mass$/i.test(p||'')?'cm':/-vers-auto-manag$/i.test(p||'')?'auto':null;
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
function perDay(s){if(s==='all'){const a=net('auto'),c=net('cm'),m={};for(const k in a)m[k]=(m[k]||0)+a[k];for(const k in c)m[k]=(m[k]||0)+c[k];return m}const m={};(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',s))return;(x.stats||[]).forEach(d=>{m[d.day]=(m[d.day]||0)+(d.daily||0)})});return m}
function arrivees(s){const m={};(D.hits||[]).forEach(x=>{if(x.event&&versSite(x.path)===s)(x.stats||[]).forEach(d=>{m[d.day]=(m[d.day]||0)+(d.daily||0)})});return m}
function net(s){const m=perDay(s),a=arrivees(s);for(const d in a)if(m[d])m[d]=Math.max(0,m[d]-a[d]);return m}
/* passages au départ de la vitrine s */
const passages=(s,ds)=>{const m=arrivees(s==='auto'?'cm':'auto');return sum(ds.map(d=>m[d]||0))};
/* visites d'hier jusqu'à la même heure que la dernière mise à jour : comparer à la journée entière ferait croire à une baisse */
function hierMemeHeure(s){const u=new Date(D.updated),auj=iso(new Date());if(iso(u)!==auj)return null;const h=u.getUTCHours(),part=u.getUTCMinutes()/60,h0=new Date(u);h0.setUTCDate(h0.getUTCDate()-1);const j=iso(h0);let n=0,vu=false;
 (D.hits||[]).forEach(x=>{const v=!x.event&&match(x.path||'',s)?1:x.event&&s==='all'&&versSite(x.path)?-1:0;if(!v)return;(x.stats||[]).forEach(d=>{if(d.day!==j||!Array.isArray(d.hourly))return;if(v>0)vu=true;d.hourly.forEach((q,i)=>{n+=v*(i<h?q||0:i===h?(q||0)*part:0)})})});return vu?Math.max(0,Math.round(n)):null}
const iso=d=>d.toISOString().slice(0,10);
function days(n){const out=[],end=new Date(Math.max(Date.now(),+new Date(D.updated)));for(let i=n-1;i>=0;i--){const d=new Date(end);d.setUTCDate(d.getUTCDate()-i);out.push(iso(d))}return out}
function seg(box,items,cur,on){const k=Math.max(0,items.findIndex(x=>x[0]===cur));if(box.childElementCount===items.length+1){box.style.setProperty('--k',k);[...box.querySelectorAll('button')].forEach((b,i)=>b.setAttribute('aria-pressed',String(items[i][0]===cur)));return}
 box.replaceChildren();box.style.setProperty('--n',items.length);box.style.setProperty('--k',k);const pa=h('i','pastille');pa.setAttribute('aria-hidden','true');box.appendChild(pa);items.forEach(([v,l])=>{const b=h('button','',l);b.type='button';b.setAttribute('aria-pressed',String(v===cur));b.onclick=()=>{on(v)};box.appendChild(b)})}
const pct=(a,b)=>b?Math.round(a/b*100):0,sum=a=>a.reduce((x,y)=>x+y,0);
const URL_V={auto:'https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/',cm:'https://darkangeldaoud.github.io/KVES-Coach-Mass-Vitrine/'};
/* réseaux sociaux : lien court (?ref=) ou trace laissée par le réseau (l.facebook.com, lnkd.in…) */
const RS=[['facebook','Facebook','fb','#1877F2'],['instagram','Instagram','ig','#E1306C'],['tiktok','TikTok','tt','#111111'],['youtube','YouTube','yt','#FF0000'],['whatsapp','WhatsApp','wa','#25D366'],['whatsapp-pro','WhatsApp Business','wapro','#128C7E'],['snapchat','Snapchat','snap','#F7D400'],['linkedin','LinkedIn','in','#0A66C2'],['x','X','x','#536471'],['threads','Threads','th','#7A4FF0'],['google-profil','Fiche Google','g','#34A853']];
const LIENS=new Set(['facebook','instagram','instagram-bio','whatsapp','whatsapp-pro','snapchat','linkedin','tiktok-bio','youtube','x','threads','google-profil']);
/* étiquette « réseau » ou « réseau-nom-de-la-vidéo » d'abord, puis la trace laissée par le site d'origine */
const ETIQ=/^(whatsapp-pro|google-profil|facebook|instagram|tiktok|youtube|whatsapp|snapchat|linkedin|threads|x)(?:-(.+))?$/;
function reseau(n){const e=ETIQ.exec(n);if(e)return e[1];if(/whatsapp-?(pro|business)|w4b/.test(n))return 'whatsapp-pro';if(/whatsapp|(^|\W)wa\.me/.test(n))return 'whatsapp';if(/facebook|(^|\W)fb\.(me|com)|^fb$/.test(n))return 'facebook';if(/instagram/.test(n))return 'instagram';if(/linkedin|lnkd\.in/.test(n))return 'linkedin';if(/snapchat|^snap$/.test(n))return 'snapchat';if(/tiktok/.test(n))return 'tiktok';if(/youtube|youtu\.be/.test(n))return 'youtube';if(/(^|\.|\/)threads\.(net|com)/.test(n))return 'threads';if(/twitter|(^|\.|\/)t\.co($|\/)|(^|\.|\/)x\.com/.test(n))return 'x';return null}
const INTERNE=/kves-(auto-manag|coach-mass)-vitrine/;
const FAM=[['social','Réseaux sociaux'],['liens','QR codes, vidéos et appli'],['recherche','Recherche (Google…)'],['sites','Autres sites'],['direct','Accès direct']];
const AUTRES={'qr':'QR code','qr-affiche':'QR affiche','qr-carte':'QR carte de visite','qr-flyer':'QR flyer','qr-video':'QR dans les vidéos','video-fr':'Vidéo en français','video-darija':'Vidéo en darija','video-arabe':'Vidéo en arabe','app':'Application','app-qr':'Appli : QR code','app-partage':'Appli : lien partagé'};
function classer(n){if(!n)return{fam:'direct',cle:'direct',nom:'Accès direct'};if(INTERNE.test(n))return{fam:'sites',cle:'interne',nom:'Ton autre vitrine'};const r=reseau(n);if(r){const x=RS.find(c=>c[0]===r);return{fam:r==='google-profil'?'recherche':'social',cle:r,nom:x[1],lien:LIENS.has(n)}}
 if(AUTRES[n])return{fam:'liens',cle:n,nom:AUTRES[n]};if(/^qr/.test(n))return{fam:'liens',cle:n,nom:'QR '+n.slice(2).replace(/^-/,'')};
 if(/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|qwant|yandex|baidu)\./.test(n)||/^(google|bing|duckduckgo)$/.test(n))return{fam:'recherche',cle:'recherche',nom:'Recherche (Google, Bing…)'};
 return{fam:'sites',cle:'site:'+n,nom:n.replace(/^https?:\/\//,'').replace(/^www\./,'')}}
/* provenances de la période choisie (refs7 / refs30 / refs90 depuis la mise à jour du workflow ; sinon 90 jours) */
let refsPeriode=true;
function refsDe(x){const k='refs'+range;if(x[k])return x[k];refsPeriode=false;return x.refs||[]}
function sources(s=site){refsPeriode=true;const m=new Map();(D.hits||[]).forEach(x=>{if(x.event||!match(x.path||'',s))return;refsDe(x).forEach(r=>{const n=(r.name||'').trim().toLowerCase();if(TEST(n)||(s==='all'&&INTERNE.test(n)))return;const c=classer(n),e=m.get(c.cle)||{...c,count:0,lien:0,trace:0};e.count+=r.count;if(c.fam==='social')c.lien?e.lien+=r.count:e.trace+=r.count;m.set(c.cle,e)})});
 if(s==='all')(D.hits||[]).forEach(x=>{if(!x.event||!versSite(x.path))return;(x['refs'+range]||[]).forEach(r=>{const n=(r.name||'').trim().toLowerCase();if(!/^[a-z0-9-]{1,40}$/.test(n)||TEST(n))return;const e=m.get(classer(n).cle);if(e)e.count=Math.max(0,e.count-r.count)})});
 return [...m.values()].filter(e=>e.count>0).sort((a,b)=>(a.fam==='direct')-(b.fam==='direct')||b.count-a.count)}
function barre(v,mx,coul){const b=h('span','barre');b.setAttribute('aria-hidden','true');if(v){const i=h('i',coul);i.style.width=Math.max(2,v/mx*100)+'%';b.appendChild(i)}return b}
function draw(){
 seg($('#sites'),SITES,site,v=>{if(v===site)return;site=v;garder();draw()});seg($('#range'),RANGES,range,v=>{if(v===range)return;range=v;garder();draw()});
 const m=perDay(site),ds=days(range),vals=ds.map(d=>m[d]||0),tot=sum(vals);
 const prevDs=days(range*2).slice(0,range),prev=sum(prevDs.map(d=>m[d]||0)),m1=perDay('all'),j1=Object.keys(m1).filter(d=>m1[d]).sort()[0],avant=!!j1&&prevDs[0]>=j1; // comparer seulement si le compteur tournait déjà pendant toute la période d'avant
 const src=sources(),stot=sum(src.map(x=>x.count)),soc=sum(src.filter(x=>x.fam==='social').map(x=>x.count)),best=src.find(x=>x.fam!=='direct');
 // chiffres clés utiles
 const k=$('#kpis');k.replaceChildren();let ki=0;
 const kpi=({lbl,val,evo,note,spark})=>{const e=h('div','kpi');e.style.animationDelay=(ki++*60)+'ms';e.appendChild(h('span','lbl',lbl));const v=h('b');e.appendChild(v);
  if(Array.isArray(val))compte(v,val[0],'kpi'+ki,val[1]||'',val[2]||0);else v.textContent=val;
  const pd=h('div','pied');if(evo)pd.appendChild(h('span','evo '+evo[1],evo[0]));if(note)pd.appendChild(h('span','',note));e.appendChild(pd);if(spark)e.appendChild(spark);k.appendChild(e)};
 const ecart=(a,b)=>{if(!b)return null;const d=Math.round((a-b)/b*100);return [(d>0?'+':d<0?'−':'')+Math.abs(d)+' %',d>0?'up':d<0?'down':'']};
 kpi({lbl:'Visites · '+range+' jours',val:[tot],evo:avant?ecart(tot,prev):null,note:avant&&prev?'vs '+range+' j d’avant':'environ '+frd(tot/debut(ds).length,1)+' par jour',spark:spark(vals.slice(-debut(ds).length))});
 const auj=m[ds[ds.length-1]]||0,hm=hierMemeHeure(site),hier=hm!=null?hm:m[ds[ds.length-2]]||0,dh=auj-hier;
 kpi({lbl:'Aujourd’hui',val:[auj],evo:[(dh>0?'+':dh<0?'−':'±')+Math.abs(dh),dh>0?'up':dh<0?'down':''],note:hm!=null?'vs hier à la même heure ('+fr(hier)+')':'vs hier, journée entière ('+fr(hier)+')'});
 const ct=contacts(site,ds),nc=ct.n,pl=(n,m)=>fr(n)+' '+m+(n>1&&m!=='WhatsApp'?'s':'');
 kpi({lbl:'Contacts',val:[nc],evo:avant?ecart(nc,contacts(site,prevDs).n):null,note:nc?[[ct.wa,'WhatsApp'],[ct.tel,'appel'],[ct.mail,'e-mail']].filter(x=>x[0]).map(x=>pl(...x)).join(' · '):'clics sur le bouton « Écrire »'});
 const ap=appli(site,ds);kpi({lbl:'Vers l’application',val:[ap.n],note:ap.taux!=null?frd(Math.min(100,ap.taux),0)+' % des visites'+(ds[0]<=DEB_APPLI?' depuis le 20 déc.':''):'clics comptés depuis le 19 déc.'});
 objectifCarte();
 kpi({lbl:'Réseaux sociaux',val:[pct(soc,stot),' %'],note:best?'1re source : '+best.nom+' ('+pct(best.count,stot)+' %)':'pas encore de provenance'});
 retenirCarte({ds,tot,prev,avant,src,ct,ap});parcoursCarte(tot,ct,ap);videosCarte();qrCarte();compareCarte(ds,avant?prevDs:null);sourcesCarte(src,stot);courbe(ds,vals,m);lists();reseauxCarte(src);quandCarte(ds);liensCarte();entete();observer();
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
 if(passages('auto',ds)||passages('cm',ds))tb.appendChild(tr('Vers l’autre vitrine',x=>fr(passages(x.s,ds))));
 tb.appendChild(tr('Première source',x=>x.b?x.b.nom:'–'));
 tb.appendChild(tr('Meilleur jour',x=>x.mt?new Date(x.top+'T00:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})+' ('+fr(x.mt)+')':'–'));
 t.appendChild(tb);c.appendChild(t);const np=passages('auto',ds)+passages('cm',ds);if(np)c.appendChild(h('p','note',fr(np)+' passage'+(np>1?'s':'')+' d’une vitrine à l’autre : ces visiteurs comptent dans les deux colonnes, mais une seule fois dans « Tout ».'))}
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
 const parts=site==='all'?[['auto',net('auto')],['cm',net('cm')]]:[[site,perDay(site)]];
 ds.forEach((d,i)=>{let base=H-P.b;const lb=Math.min(36,bw*0.7),x=P.l+i*bw+(bw-lb)/2,jour=new Date(d+'T00:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'});
  parts.forEach(([k,pm])=>{const v=pm[d]||0;if(!v)return;const hh=(H-P.t-P.b)*v/mx;base-=hh;const r=el('rect',{x,y:base,width:Math.max(1,lb),height:Math.max(1,hh),rx:Math.min(3,bw*0.2),class:'bar s-'+k,'data-i':i});r.style.animationDelay=Math.round(i*Math.min(18,500/ds.length))+'ms';svg.appendChild(r)})});
 ds.forEach((d,i)=>{const c=el('rect',{x:P.l+i*bw,y:P.t,width:bw,height:H-P.t-P.b,class:'col','data-i':i});svg.insertBefore(c,svg.firstChild)});
 if(ds.length>=14){const m=perDay(site),moy=ds.map(d=>{let t=0;for(let k=0;k<7;k++){const q=new Date(d+'T00:00:00Z');q.setUTCDate(q.getUTCDate()-k);t+=m[iso(q)]||0}return t/7}),pts=moy.map((v,i)=>i<6?null:[P.l+i*bw+bw/2,H-P.b-(H-P.t-P.b)*v/mx]).filter(Boolean);svg.appendChild(el('path',{class:'moy',pathLength:1,d:'M'+pts.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' L')}))}
 interactif(svg,ds,parts);
 const step=Math.ceil(ds.length/(W<600?4:7));ds.forEach((d,i)=>{if(i%step===0&&ds.length-1-i>=step*0.8||i===ds.length-1)svg.appendChild(el('text',{x:i===ds.length-1?W-P.r:P.l+i*bw+bw/2,y:H-8,'text-anchor':i===ds.length-1?'end':'middle',class:'ax'},new Date(d+'T00:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})))});
 const vieux=$('#chart svg');vieux?vieux.replaceWith(svg):$('#chart').prepend(svg);$('#bulle').hidden=true;
 const lg=$('#legende');lg.replaceChildren();parts.forEach(([k,pm])=>{const s=h('span','lg');s.appendChild(h('i','s-'+k));s.appendChild(document.createTextNode(COUL[k]+' '));s.appendChild(h('b','',fr(sum(ds.map(d=>pm[d]||0)))));lg.appendChild(s)});if(ds.length>=14){const s=h('span','lg');s.appendChild(h('i','l-moy'));s.appendChild(document.createTextNode('Moyenne 7 jours'));lg.appendChild(s)}}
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
 const a=l.filter(x=>x.n),z0=l.filter(x=>!x.n).map(x=>x.nom),z=z0.length>4?[...z0.slice(0,3),(z0.length-3)+' autres canaux']:z0;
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
 (D.hits||[]).forEach(x=>{const g=!x.event&&match(x.path||'',site)?1:x.event&&site==='all'&&versSite(x.path)?-1:0;if(!g)return;(x.stats||[]).forEach(d=>{if(!set.has(d.day))return;const w=(new Date(d.day+'T00:00:00Z').getUTCDay()+6)%7;j[w]+=g*(d.daily||0);if(Array.isArray(d.hourly)){avecH=true;d.hourly.forEach((v,i)=>{if(i<24)hr[i]+=g*(v||0)})}})});for(const t of [j,hr])t.forEach((v,i)=>{t[i]=Math.max(0,v)});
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
/* ---------- À retenir : quelques phrases utiles, prudentes quand il y a peu de visites ---------- */
const VU='kves-tdb-vu';let BASE=null;try{BASE=JSON.parse(localStorage.getItem(VU)||'null')}catch(e){}
const totalContacts=d=>contacts('all',[d]).n;
/* nouveautés depuis la dernière ouverture du tableau sur cet appareil */
function depuis(){if(!BASE||!BASE.jour||!BASE.at)return null;const m=perDay('all'),J=Object.keys(m).filter(d=>d>=BASE.jour);const v=sum(J.map(d=>m[d]))-(BASE.v||0);const jc=new Set(J);(D.hits||[]).forEach(x=>(x.stats||[]).forEach(d=>{if(d.day>=BASE.jour)jc.add(d.day)}));const c=sum([...jc].map(totalContacts))-(BASE.c||0);return{v:Math.max(0,v),c:Math.max(0,c),at:BASE.at}}
function noterVu(){const d=iso(new Date(D.updated)),m=perDay('all');try{localStorage.setItem(VU,JSON.stringify({at:D.updated,jour:d,v:m[d]||0,c:totalContacts(d)}))}catch(e){}}
const PEU=30;
function retenirCarte({ds,tot,prev,avant,src,ct,ap}){const c=$('#retenir');c.hidden=false;c.replaceChildren(h('h2','','À retenir'));
 const L=[],pl=(n,m)=>fr(n)+' '+m+(n>1?'s':''),dp=depuis();
 c.appendChild(h('p','sous-t',(dp&&(dp.v||dp.c)?'Depuis ta dernière ouverture : +'+pl(dp.v,'visite')+(dp.c?' et +'+pl(dp.c,'contact'):'')+' · ':'')+range+' derniers jours · '+SITES.find(x=>x[0]===site)[1]));
 if(!tot){c.appendChild(h('p','empty','Pas encore de visite sur cette période : partage un de tes liens, plus bas.'));return}
 if(tot<PEU)L.push(['info','Encore peu de visites','Avec '+pl(tot,'visite')+', ces chiffres donnent une idée, pas une certitude.']);
 if(avant&&prev){const d=Math.round((tot-prev)/prev*100);L.push(Math.abs(d)<10?['info','Visites stables',fr(tot)+' contre '+fr(prev)+' sur les '+range+' jours d’avant.']:d>0?['bon','Tes visites progressent',fr(tot)+' contre '+fr(prev)+' sur les '+range+' jours d’avant (+'+d+' %).']:['alerte','Tes visites baissent',fr(tot)+' contre '+fr(prev)+' sur les '+range+' jours d’avant (−'+Math.abs(d)+' %).'])}
 const cr=contactsReseaux(),R=RS.map(([k,nom])=>({nom,n:(src.find(x=>x.cle===k)||{}).count||0,c:cr[k]||0})).filter(x=>x.n||x.c),mc=[...R].sort((a,b)=>b.c-a.c||b.n-a.n)[0],mv=[...R].sort((a,b)=>b.n-a.n)[0];
 if(mc&&mc.c)L.push(['bon',mc.nom+' t’apporte le plus de contacts',pl(mc.c,'contact')+' pour '+pl(mc.n,'visite')+'. Continue à y publier'+(mv.nom!==mc.nom?' ; '+mv.nom+' amène plus de visites, mais moins de contacts':'')+'.']);
 else if(mv)L.push(['info',mv.nom+' t’amène le plus de visites',pl(mv.n,'visite')+', sans contact pour l’instant : termine tes publications par une invitation à t’écrire.']);
 const di=src.find(x=>x.fam==='direct'),st=sum(src.map(x=>x.count));if(di&&st>=PEU&&di.count/st>.4)L.push(['alerte','Beaucoup de visites sans provenance',pct(di.count,st)+' % en accès direct : utilise un lien différent par canal pour savoir d’où elles viennent.']);
 if(tot>=PEU&&ap.taux!=null&&ap.taux<20)L.push(['alerte','Peu de visiteurs ouvrent l’application',frd(ap.taux,0)+' % seulement : montre le bouton « Ouvrir l’application » dans tes vidéos.']);
 if(OBJ&&OBJ.visites_par_mois){const now=new Date(),mo=iso(now).slice(0,7),m=perDay('all'),v=sum(Object.keys(m).filter(d=>d.startsWith(mo)).map(d=>m[d])),jr=now.getUTCDate(),n=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,0)).getUTCDate(),reste=OBJ.visites_par_mois-v;if(reste>0)L.push(['info','Il manque '+pl(reste,'visite')+' pour l’objectif du mois','Soit environ '+fr(Math.ceil(reste/(n-jr+1)))+' par jour jusqu’à la fin du mois, les deux vitrines ensemble.'])}
 const ul=h('ul','retenir');L.slice(0,4).forEach(([ton,t,d],i)=>{const li=h('li',ton);li.style.animationDelay=(i*90)+'ms';const ic=h('span','ic',ton==='bon'?'✓':ton==='alerte'?'!':'i');ic.setAttribute('aria-hidden','true');li.appendChild(ic);const z=h('div');z.appendChild(h('b','',t));z.appendChild(h('span','',d));li.appendChild(z);ul.appendChild(li)});c.appendChild(ul)}
/* ---------- Parcours : sur 100 visites, combien vont plus loin ---------- */
function parcoursCarte(tot,ct,ap){const c=$('#parcours');c.hidden=false;c.replaceChildren(h('h2','','Que font tes visiteurs ?'),h('p','sous-t','Sur 100 visites · '+range+' derniers jours'));
 if(!tot){c.appendChild(h('p','empty','Pas encore de visite sur cette période.'));return}
 const tc=Math.min(100,ct.n/tot*100),E=[['Regardent la vitrine',100,fr(tot)+' visites','bleu'],['Ouvrent l’application',ap.taux==null?null:Math.min(100,ap.taux),fr(ap.n)+' clic'+(ap.n>1?'s':''),'vert'],['Te contactent',tc,fr(ct.n)+' contact'+(ct.n>1?'s':''),'vert']];
 const ol=h('ol','entonnoir');E.forEach(([nom,v,d,coul],i)=>{const li=h('li');const t=h('div','et');t.appendChild(h('span','',nom));const n=h('b');if(v==null)n.textContent='–';else compte(n,v,'par'+i,'',v&&v<10?1:0);t.appendChild(n);li.appendChild(t);const b=barre(v||0,100,coul);const g=b.querySelector('i');if(g)g.style.animationDelay=(i*140)+'ms';li.appendChild(b);li.appendChild(h('small','',d));ol.appendChild(li)});c.appendChild(ol);
 if(tot<PEU)c.appendChild(h('p','note','Moins de '+PEU+' visites : ces taux peuvent encore beaucoup bouger.'))}
/* ---------- Vidéos et publications : un lien par vidéo (?ref=tiktok-nom-de-la-video) ---------- */
const GEN=new Set(['bio','profil','page','pro']),nomVideo=n=>{const e=ETIQ.exec(n);if(e&&e[2]&&!GEN.has(e[2])&&e[1]!=='google-profil')return RS.find(x=>x[0]===e[1])[1]+' · '+e[2].replace(/-/g,' ');return /^video-/.test(n)?AUTRES[n]||'Vidéo '+n.slice(6).replace(/-/g,' '):null};
function videos(){const m=new Map();(D.hits||[]).forEach(x=>{if(!match(x.path||'',site)&&!(site==='all'))return;const k=!x.event?'v':typeContact(x.path)?'c':/-appli$/i.test(x.path||'')?'a':site==='all'&&versSite(x.path)?'p':null;if(!k)return;(k==='v'?refsDe(x):x['refs'+range]||[]).forEach(r=>{const n=(r.name||'').trim().toLowerCase(),nom=!TEST(n)&&nomVideo(n);if(!nom)return;const e=m.get(n)||{nom,v:0,c:0,a:0,p:0};e[k]+=r.count;m.set(n,e)})});return [...m.values()].map(e=>({...e,v:Math.max(0,e.v-e.p)})).sort((a,b)=>b.c-a.c||b.a-a.a||b.v-a.v)}
const slug=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
let CREA={r:'tiktok',v:'auto',n:''};
function videosCarte(){const c=$('#videos');c.hidden=false;if(c.contains(document.activeElement)&&/INPUT|SELECT/.test(document.activeElement.tagName)){c.querySelector('.vliste').replaceWith(videosListe());return}
 c.replaceChildren(h('h2','','Quelles vidéos marchent le mieux ?'),h('p','sous-t','Un lien par vidéo · '+range+' derniers jours'),videosListe());
 const f=h('div','createur');f.appendChild(h('h3','mini-t','Créer le lien d’une vidéo'));const g=h('div','champs');
 const sel=(lbl,opts,val,on)=>{const l=h('label','',lbl),x=document.createElement('select');opts.forEach(([v,t])=>{const o=h('option','',t);o.value=v;x.appendChild(o)});x.value=val;x.addEventListener('change',()=>{on(x.value);maj()});l.appendChild(x);g.appendChild(l)};
 sel('Réseau',RS.filter(x=>!/whatsapp|google/.test(x[0])).map(x=>[x[0],x[1]]),CREA.r,v=>{CREA.r=v});sel('Vitrine',[['auto','Auto-Manag'],['cm','Coach-Mass']],CREA.v,v=>{CREA.v=v});
 const l=h('label','large','Nom de la vidéo'),i=document.createElement('input');i.type='text';i.maxLength=40;i.autocomplete='off';i.placeholder='facture en 20 secondes';i.value=CREA.n;i.addEventListener('input',()=>{CREA.n=i.value;maj()});l.appendChild(i);g.appendChild(l);f.appendChild(g);
 const r=h('div','resultat'),code=h('code'),b=h('button','copie','Copier');r.setAttribute('aria-live','polite');b.type='button';r.appendChild(code);r.appendChild(b);f.appendChild(r);let url='';
 const maj=()=>{const n=slug(CREA.n).slice(0,39-CREA.r.length).replace(/-+$/,'');url=n&&!GEN.has(n)?URL_V[CREA.v]+'?ref='+CREA.r+'-'+n:'';code.textContent=url?url.replace('https://',''):'Écris un nom pour voir le lien.';b.disabled=!url};
 b.onclick=async()=>{try{await navigator.clipboard.writeText(url);b.textContent='Copié ✓'}catch(e){b.textContent='Échec'}setTimeout(()=>{b.textContent='Copier'},1800)};maj();
 f.appendChild(h('p','note','Sur TikTok et Instagram, le lien n’est pas cliquable sous la vidéo : place dans ta bio celui de la vidéo du moment.'));c.appendChild(f)}
function videosListe(){const z=h('div','vliste'),V=videos();if(!V.length){z.appendChild(h('p','empty','Aucune vidéo suivie pour l’instant. Crée un lien ci-dessous et utilise-le à la place du lien habituel.'));return z}
 const mx=Math.max(1,...V.map(x=>x.v)),ol=h('ol','classement podium');V.slice(0,8).forEach((x,i)=>{const li=h('li','row'),t=h('span','nom');t.appendChild(h('span','rang',String(i+1)));t.appendChild(document.createTextNode(x.nom));li.appendChild(t);const n=h('span','n',fr(x.v)+' visite'+(x.v>1?'s':''));n.appendChild(h('small','','· '+fr(x.a)+' vers l’appli · '+fr(x.c)+' contact'+(x.c>1?'s':'')));li.appendChild(n);li.appendChild(barre(x.v,mx,i===0?'vert':'bleu'));ol.appendChild(li)});z.appendChild(ol);return z}
/* ---------- QR codes par support : PNG hors ligne (niveau M, sans logo sur les modules) ---------- */
const QR_SUPPORTS=[['qr-affiche','Affiche'],['qr-carte','Carte de visite'],['qr-flyer','Flyer'],['qr-video','Vidéo']];
let QR_SEL={v:'auto',s:'qr-affiche'};
function qrCarte(){const c=$('#qrcodes');if(!c)return;if(typeof QR==='undefined'){c.hidden=true;return}
 c.hidden=false;if(c.contains(document.activeElement)&&/SELECT/.test(document.activeElement.tagName))return;
 c.replaceChildren(h('h2','','QR codes par support'),h('p','sous-t','Prêts à imprimer · hors ligne (niveau M, sans logo sur les modules)'));
 const gr=h('div','qr-grille'),gauche=h('div'),champs=h('div','champs qr-champs');
 const sel=(lbl,opts,val,on)=>{const l=h('label','',lbl),x=document.createElement('select');opts.forEach(([v,t])=>{const o=h('option','',t);o.value=v;x.appendChild(o)});x.value=val;x.addEventListener('change',()=>{on(x.value);maj()});l.appendChild(x);champs.appendChild(l)};
 sel('Vitrine',[['auto','Auto-Manag'],['cm','Coach-Mass']],QR_SEL.v,v=>{QR_SEL.v=v});
 sel('Support',QR_SUPPORTS,QR_SEL.s,v=>{QR_SEL.s=v});
 gauche.appendChild(champs);
 const r=h('div','resultat'),code=h('code');r.setAttribute('aria-live','polite');r.appendChild(code);gauche.appendChild(r);
 const act=h('div','qr-actions'),cp=h('button','copie','Copier le lien'),dl=h('a','copie','Télécharger PNG (1024 px)');cp.type='button';act.appendChild(cp);act.appendChild(dl);gauche.appendChild(act);
 const info=h('p','note');gauche.appendChild(info);
 const prev=h('div','qr-prev'),img=document.createElement('img'),cap=h('small','note');cap.hidden=true;prev.appendChild(img);prev.appendChild(cap);
 gr.appendChild(gauche);gr.appendChild(prev);c.appendChild(gr);
 let url='';
 const maj=()=>{const sObj=QR_SUPPORTS.find(x=>x[0]===QR_SEL.s)||QR_SUPPORTS[0],nomS=sObj[1];
  url=URL_V[QR_SEL.v]+'?ref='+QR_SEL.s;code.textContent=url.replace('https://','');
  const legende=COUL[QR_SEL.v]+' KVES · '+nomS,fichier='kves-qr-'+QR_SEL.v+'-'+QR_SEL.s+'.png';
  try{const data=QR.dataUrl(url,1024,legende);img.src=data;img.alt='QR code '+legende;dl.href=data;dl.download=fichier;dl.hidden=false;cap.hidden=true;cap.textContent=''}
  catch(e){img.removeAttribute('src');img.alt='';dl.hidden=true;cap.hidden=false;cap.textContent='Erreur de génération du QR code.'}
  info.textContent=url.length+' caractères · les QR codes avec logo intégré dans les applications utilisent /q (58 caractères max).'};
 cp.onclick=async()=>{try{await navigator.clipboard.writeText(url);cp.textContent='Copié ✓'}catch(e){cp.textContent='Échec'}setTimeout(()=>{cp.textContent='Copier le lien'},1800)};
 maj()}
/* les barres se dessinent quand la carte arrive à l'écran */
let VUE=null;function observer(){if(CALME||!('IntersectionObserver' in window))return;document.documentElement.classList.add('anime');if(!VUE)VUE=new IntersectionObserver(L=>L.forEach(x=>{if(x.isIntersecting){x.target.classList.add('vu');VUE.unobserve(x.target)}}),{rootMargin:'0px 0px -40px 0px'});document.querySelectorAll('.card:not(.vu)').forEach(x=>VUE.observe(x))}
draw();noterVu();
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
