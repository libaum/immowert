// Oberfläche: Reiter „Erbschaft“ der Projektseite: Familie, Stammbaum, Anteil und Steuer je Person
import {erbfolge,pflichtteile,wert,STEUER} from './erbfolge.js';
import {erbschaftsteuer} from './erbschaftsteuer.js';
import {zugewinn,KAUFKRAFT} from './zugewinn.js';
import {steuerweg,tabelle} from './rechenweg.js';
import {lies as hol,schreib,projekt,projekte,titel,verfahren,wert as wertVon} from './faelle.js';
import {num,de,eu} from './format.js';

const $=i=>document.getElementById('f-'+i);
const SEL=['stand','eltern','regel'],ZGELD=['uend','markt','aanf','aerb','uanf','uerb'],ZJAHR=['heirat','aerbj','uerbj'],TXT=['weiteres','rente','andere','vor',...ZGELD,...ZJAHR];
const leer=()=>({stand:'',eltern:'0',regel:'gesetz',haeuser:{},kinder:[],geschwister:[],anteile:{}});
let S=leer(),wer='',zurEinheit=()=>{};// wer: Person, deren Rechenweg offen ist
const el=(t,k,...c)=>{const e=document.createElement(t);if(k)e.className=k;e.append(...c.filter(x=>x!=null));return e};

/* Eine Zeile je Kind oder Geschwister */
function zeilen(art){const kind=art==='kinder';
 $(art).replaceChildren(...S[art].map((x,i)=>{const r=el('div','fz'),feld=(l,e)=>{const f=el('div','f'),b=el('label','',l);e.id=`f-${art}-${x.id}-${l.replace(/[^\p{L}]/gu,'')}`;b.htmlFor=e.id;f.append(b,e);return f};
  const text=(k,m)=>{const e=el('input');e.type='text';e.value=x[k]??'';if(m)e.inputMode=m;else e.maxLength=60;e.oninput=()=>{x[k]=e.value;aendern()};return e};
  const s=el('select');s.append(new Option('Lebt','1'),new Option('Verstorben','0'));s.value=x.lebt?'1':'0';s.onchange=()=>{x.lebt=s.value==='1';zeilen(art);aendern();document.getElementById(s.id)?.focus()};
  const n=text('name');n.placeholder=`${kind?'Kind':'Geschwister'} ${i+1}`;
  const w=el('button','klein','Entfernen');w.type='button';w.ariaLabel=`${x.name||n.placeholder} entfernen`;w.onclick=()=>{S[art].splice(i,1);zeilen(art);aendern();$(art+'-neu').focus()};
  r.append(...[feld('Name',n),feld('Status',s),x.lebt&&kind?feld('Alter',text('alter','numeric')):null,x.lebt?feld('Frühere Schenkungen €',text('vor','decimal')):feld('Eigene Kinder',text('kinder','numeric')),w].filter(Boolean));return r}))}
for(const art of['kinder','geschwister'])$(art+'-neu').onclick=()=>{S[art].push({id:(art==='kinder'?'k':'g')+(1+Math.max(0,...S[art].map(x=>+x.id.slice(1)||0))),name:'',lebt:true,kinder:'',alter:'',vor:''});zeilen(art);aendern();$(art).lastChild.querySelector('input').focus()};

/** Testament: ein Prozentfeld je Person, nur neu aufbauen, wenn sich die Personen ändern */
let feldIds='';
function testament(P){const ids=JSON.stringify(P.map(p=>[p.id,p.name]));if(ids===feldIds)return;feldIds=ids;
 $('anteile').replaceChildren(...P.map(p=>{const f=el('div','f'),l=el('label','',p.name),i=el('input'),u=el('div','u',i,el('span','','%'));i.type='text';i.inputMode='decimal';i.id='f-a-'+p.id;l.htmlFor=i.id;i.value=S.anteile[p.id]??'';i.oninput=()=>{S.anteile[p.id]=i.value;aendern()};f.append(l,u);return f}))}

/* Häuser und Wohnungen im Nachlass: alle Einheiten des Projekts, weitere aus anderen Projekten */
const HAUS={besitz:'allein',eigen:'',nutzung:'andere',flaeche:'',wohnflaeche:'',schulden:''};
const ds=(x,n=1)=>x.toLocaleString('de-DE',{maximumFractionDigits:n})+' %';
let hausIds='';
function haeuser(f,ehe,bad){
 const o=projekt(),alle=projekte().flatMap(p=>p.einheiten.map(e=>({e,id:e.id,name:p===o?titel(p,e):`${titel(p,e)} · ${p.name}`,eigen:p===o}))).sort((a,b)=>b.eigen-a.eigen);
 for(const x of alle){const n=num(x.e.n?.wert??'');x.s={...HAUS,...S.haeuser[x.id]};x.dabei=x.s.dabei??x.eigen;x.wert=n>0?n:wertVon(x.e);x.jahr=+(x.e[verfahren(x.e)||x.e.zuletzt])?.jahr||null}
 const nutz=[['andere','Keine Steuerbefreiung'],['miete','Zum Wohnen vermietet'],...(ehe?[['ehe','Ehepartner wohnt weiter darin']]:[]),...f.kinder.filter(x=>x.lebt).map(x=>[x.id,`${x.name} wohnt selbst darin`])];
 const besitz=[['allein','Nur der verstorbenen Person'],...(ehe?[['haelfte','Beiden je zur Hälfte']]:[]),['anteil','Andere Aufteilung']],D=alle.filter(x=>x.dabei),R=alle.filter(x=>!x.dabei);
 for(const x of D){if(!nutz.some(n=>n[0]===x.s.nutzung))x.s.nutzung='andere';if(!besitz.some(n=>n[0]===x.s.besitz))x.s.besitz='allein'}
 const ids=JSON.stringify([nutz,besitz,D.map(x=>[x.id,x.name,x.wert,x.s.nutzung,x.s.besitz]),R.map(x=>[x.id,x.name])]);
 if(ids!==hausIds){hausIds=ids;const fokus=document.activeElement?.id;
  const setz=(x,k,v)=>{S.haeuser[x.id]={...S.haeuser[x.id],[k]:v};aendern()};
  $('haeuser').replaceChildren(...D.map(x=>{const h=x.s,feld=(k,l,e,u,hin)=>{const b=el('label','',l);e.id=`f-h-${k}-${x.id}`;b.htmlFor=e.id;return el('div','f',b,u?el('div','u',e,el('span','',u)):e,hin?el('small','',hin):null)};
   const wahl=(k,O)=>{const e=el('select');e.append(...O.map(([a,t])=>new Option(t,a)));e.value=h[k];e.onchange=()=>setz(x,k,e.value);return e},text=k=>{const e=el('input');e.type='text';e.inputMode='decimal';e.value=h[k];e.oninput=()=>setz(x,k,e.value);return e};
   const w=el('button','klein','Nicht im Nachlass');w.type='button';w.ariaLabel=`${x.name} aus dem Nachlass nehmen`;w.onclick=()=>{setz(x,'dabei',false);$('haus-neu').focus()};
   const zu=el('button','name',x.wert!=null?'Berechnung ansehen':'Jetzt berechnen');zu.type='button';zu.ariaLabel=`${zu.textContent}: ${x.name}`;zu.onclick=()=>zurEinheit(x.e,x.wert!=null);
   return el('div','hz',el('div','hk',el('b','',x.name),el('span','',x.wert!=null?eu(x.wert):'Wert fehlt, zählt nicht mit'),zu,w),x.wert==null?null:el('div','fz',feld('besitz','Wem gehört es?',wahl('besitz',besitz)),
    h.besitz==='anteil'?feld('eigen','Anteil der verstorbenen Person',text('eigen'),'%'):null,feld('nutzung','Nutzung',wahl('nutzung',nutz)),
    h.nutzung!=='andere'?feld('flaeche','So genutzte Fläche',text('flaeche'),'%','Leer lassen: 100 %'):null,h.nutzung[0]==='k'?feld('wohnflaeche','Wohnfläche',text('wohnflaeche'),'m²','Bis 200 m² steuerfrei'):null,
    feld('schulden','Restschuld',text('schulden'),'€','Nur Teil der verstorbenen Person')))}));
  $('haus-neu').replaceChildren(new Option('Bitte wählen',''),...R.map(x=>new Option(x.name,x.id)));$('f-haus-neu').hidden=!R.length;
  if(fokus?.startsWith('f-h-'))document.getElementById(fokus)?.focus()}
 return D.filter(x=>x.wert!=null).map(x=>{const h=x.s,m=t=>`${x.name}: ${t}`,feld=k=>document.getElementById(`f-h-${k}-${x.id}`),lies=(k,pz,sonst,ok,t)=>{const e=feld(k);if(!e)return sonst;const n=num(h[k],pz)??sonst,f=n!=null&&!ok(n);e.setAttribute('aria-invalid',f);if(f)bad.push(m(t));return n};
  const pz=n=>n>0&&n<=100,eig=h.besitz==='haelfte'?50:lies('eigen',true,h.besitz==='anteil'?null:100,pz,'Den Anteil bitte in Prozent zwischen 0 und 100 eintragen.'),wfl=lies('wohnflaeche',false,null,n=>n>0,'Die Wohnfläche bitte als Zahl über null eintragen.');
  if(eig==null)bad.push('Es fehlt noch: Anteil der verstorbenen Person bei '+x.name);if(wfl==null&&feld('wohnflaeche'))bad.push('Es fehlt noch: Wohnfläche bei '+x.name);
  return{name:x.name,ganz:x.wert,recht:!!x.e.n?.recht,eig,besitz:h.besitz,nutzung:h.nutzung,jahr:x.jahr,wert:Math.round(x.wert*(eig||0)/100),flaeche:lies('flaeche',true,100,pz,'Die Fläche bitte in Prozent zwischen 0 und 100 eintragen.'),wohnflaeche:wfl,schulden:lies('schulden',false,0,n=>n>=0,'Die Restschuld bitte als Zahl eintragen.')}})}
$('haus-neu').addEventListener('input',e=>{e.stopPropagation();const i=$('haus-neu').value;if(!i)return;S.haeuser[i]={...S.haeuser[i],dabei:true};aendern();document.getElementById('f-h-besitz-'+i)?.focus()});

const bruch=q=>q[1]===1?'alles':`${q[0]}/${q[1]}`;
function karte(name,rolle,p,tot){return el('div','ka'+(tot?' tot':p?.anteil>0?' erbt':''),el('b','',name),el('small','',rolle),p?el('span','',p.anteil>0?`${p.quote?bruch(p.quote)+' · ':''}${de(p.anteil*100,Number.isInteger(+(p.anteil*100).toFixed(4))?0:1)} %`:'erbt nichts'):null)}
/** Stammbaum als verschachtelte Liste */
function baum(P,f){const von=id=>P.find(p=>p.id===id),kids=P.filter(p=>p.rolle==='kind'||p.rolle==='enkel').length>0;
 const ast=(x,rolle,rk)=>{const li=el('li','',karte(x.name,x.lebt?rolle:'Verstorben',x.lebt?von(x.id):null,!x.lebt)),k=P.filter(p=>p.von===x.id);if(k.length)li.append(el('ul','',...k.map(p=>el('li','',karte(p.name,rk,p)))));return li};
 const paar=el('div','paar',karte('Verstorbene Person','Vererbt','',true),von('ehe')?karte('Ehepartner','Verheiratet',von('ehe')):null),mitte=el('li','',paar);
 if(f.kinder.length)mitte.append(el('ul','',...f.kinder.map(x=>ast(x,'Kind','Enkel'))));
 const oben=!kids&&P.some(p=>['eltern','geschwister','neffe'].includes(p.rolle));
 const wurzel=oben?el('li','',el('div','paar',...[0,1].map(i=>von('eltern-'+i)?karte(von('eltern-'+i).name,'Lebt',von('eltern-'+i)):karte('Elternteil','Verstorben',null,true))),el('ul','',mitte,...f.geschwister.map(x=>ast(x,'Bruder oder Schwester','Neffe oder Nichte')))):mitte;
 const x=von('andere');return el('div','baum',el('ul','',wurzel),x?.anteil>0?el('div','paar',karte(x.name,'Laut Testament',x)):null)}

/** Eingaben zum Zugewinn: null, wenn nichts eingetragen ist, sonst Werte und was noch fehlt */
function zugewinnAngaben(bad){const v={},dieses=new Date().getFullYear();
 for(const k of ZGELD){v[k]=num(S[k]??'');const f=Number.isNaN(v[k]);$(k).setAttribute('aria-invalid',f);if(f)bad.push('Bitte beim Zugewinn nur Zahlen eintragen.')}
 for(const k of ZJAHR){v[k]=/^\d+$/.test((S[k]??'').trim())?+S[k]:(S[k]??'').trim()?NaN:null;const f=v[k]!=null&&!(v[k]>=1920&&v[k]<=dieses+1);$(k).setAttribute('aria-invalid',f);if(f)bad.push('Jahre beim Zugewinn bitte vierstellig eintragen, etwa 1995.')}
 if([...ZGELD,...ZJAHR].every(k=>v[k]==null))return null;
 const fehlt=[];if(v.heirat==null)fehlt.push('Jahr der Heirat');if(v.uend==null)fehlt.push('Vermögen des Ehepartners heute');if(v.aerb&&v.aerbj==null||v.uerb&&v.uerbj==null)fehlt.push('Jahr der Erbschaft oder Schenkung');
 return{...v,fehlt}}
/** Tabellen zum Zugewinnausgleich im Rechenweg des Ehepartners */
function zugewinnweg(z,o,markt,steuerwert){const b=(o.nachWert!==o.forderung),c=o.steuerfrei!==o.nachWert,s=(n,p,ende)=>[[`Vermögen am Ende, ${n}`,ende,eu(p.ende)],...(p.anfang?[['Vermögen bei der Heirat',`${z.heirat}, an die Kaufkraft angepasst`,'− '+eu(p.anfang)]]:[]),...(p.erbe?[['Geerbt oder geschenkt','An die Kaufkraft angepasst, § 1374 Abs. 2 BGB','− '+eu(p.erbe)]]:[]),[`Zugewinn, ${n}`,'',eu(p.gewinn),'t']];
 return tabelle([...s('verstorbene Person',o.a,z.markt!=null?'Marktwert':'Steuerwert des Nachlasses'),...s('Ehepartner',o.b,''),['Ausgleichsforderung','Hälfte des Unterschieds, § 1378 BGB',eu(o.forderung)],
  ...(b?[['Auf Steuerwerte umgerechnet',`${eu(steuerwert)} ÷ ${eu(markt)}, § 5 Abs. 1 Satz 5`,eu(o.nachWert)]]:[]),...(c?[['Gekürzt wegen Steuerbefreiungen',`${eu(o.rest)} ÷ ${eu(steuerwert)}, § 5 Abs. 1 Satz 6`,eu(o.steuerfrei)]]:[]),['Steuerfreier Zugewinnausgleich','',eu(o.steuerfrei),'e']])}

function rechne(){
 $('innen').hidden=!S.stand;$('ergebnis').replaceChildren();$('msg').textContent='';$('gesamt').textContent='– €';$('lage').textContent=S.stand?'':'Wähle zuerst den Familienstand der verstorbenen Person.';if(!projekt()||!S.stand)return;
 const bad=[],v={},ganz=(x,was)=>{const n=num(x??'');if(n==null)return null;if(!Number.isInteger(n)||n>120){bad.push(`${was} bitte als ganze Zahl eintragen.`);return null}return n};
 for(const k of['weiteres','rente','vor']){v[k]=num(S[k]??'')??0;const f=Number.isNaN(v[k]);$(k).setAttribute('aria-invalid',f);if(f)bad.push('Bitte nur Zahlen eintragen.')}
 const liste=(a,t)=>S[a].map((x,i)=>({id:x.id,name:x.name.trim()||`${t} ${i+1}`,lebt:x.lebt,kinder:x.lebt?0:Math.min(20,ganz(x.kinder,'Die Zahl der Kinder')??0),alter:x.lebt?ganz(x.alter,'Das Alter'):null,vor:x.lebt?num(x.vor??'')??0:0}));
 const f={stand:S.stand,eltern:+S.eltern,kinder:liste('kinder','Kind'),geschwister:liste('geschwister','Geschwister')},ehe=f.stand!=='ledig',test=S.regel==='testament';
 const hatKind=f.kinder.some(x=>x.lebt||x.kinder>0);$('zweite').hidden=hatKind;$('f-rente').hidden=$('f-vor').hidden=!ehe;
 for(const x of[...f.kinder,...f.geschwister])if(Number.isNaN(x.vor))bad.push(`Frühere Schenkungen bei ${x.name} bitte als Zahl eintragen.`);
 const H=haeuser(f,ehe,bad),heim=H.some(h=>h.nutzung!=='andere'&&h.nutzung!=='miete'),kindHeim=H.some(h=>h.nutzung[0]==='k');
 $('test').hidden=!test;const zg=f.stand==='zugewinn'?zugewinnAngaben(bad):null;$('zugewinn').hidden=f.stand!=='zugewinn';
 let P=erbfolge(f);
 if(!P&&!test){$('msg').textContent=bad[0]||'Trage Kinder, Eltern oder Geschwister ein. Ohne sie erben entferntere Verwandte, das rechnet die App nicht.';return}
 P=(P||[]).map(p=>({...p,gesetz:p.quote}));
 if(test){const an=S.andere?.trim()||'Andere Person';testament([...P,{id:'andere',name:an}]);P.push({id:'andere',name:an,rolle:'andere',alter:null,quote:null});let summe=0;
  for(const p of P){const n=num(S.anteile[p.id]??'',true)??0,x=Number.isNaN(n)||n>100;$('a-'+p.id).setAttribute('aria-invalid',x);if(x)bad.push('Anteile bitte in Prozent zwischen 0 und 100 eintragen.');p.quote=null;p.anteil=n/100;summe+=n}
  if(!bad.length&&Math.abs(summe-100)>.1)bad.push(`Die Anteile ergeben zusammen ${de(summe,Number.isInteger(summe)?0:1)} %, es müssen 100 % sein.`);
  const pf=pflichtteile(f,P.some(p=>p.id==='ehe'&&p.anteil>0));P.forEach(p=>p.pflicht=pf[p.id]?wert(pf[p.id]):0)
 }else P.forEach(p=>p.anteil=wert(p.quote));
 if(!bad.length&&!H.length&&!v.weiteres)bad.push('Es fehlt noch: ein Haus oder eine Wohnung mit vollständiger Berechnung');
 if(bad.length){$('msg').textContent=bad[0];return}
 const jahre=[...new Set(H.map(h=>h.jahr).filter(Boolean))].sort(),jahr=jahre.at(-1)||new Date().getFullYear();
 const schuld=H.reduce((a,h)=>a+h.schulden,0),nach=H.reduce((a,h)=>a+h.wert,0)+v.weiteres-schuld;
 const eingabe=p=>({jahr,anlass:'erbfall',verw:STEUER[p.rolle],anteil:p.anteil*100,haeuser:H.map(h=>({...h,nutzung:h.nutzung==='miete'?'miete':h.nutzung===p.id?'selbst':'andere',schulden:h.schulden*p.anteil})),vor:p.id==='ehe'?v.vor:[...f.kinder,...f.geschwister].find(x=>x.id===p.id)?.vor||0,weiteres:v.weiteres*p.anteil,alter:p.rolle==='kind'?p.alter:null,rente:v.rente});
 let Z=null;const E=P.map(p=>{const e=p.anteil>0?eingabe(p):null;let o=e&&erbschaftsteuer(e);
  if(o&&p.id==='ehe'&&zg&&!zg.fehlt.length){const ohne=o.steuer;Z=zugewinn({jahr,heirat:zg.heirat,erblasser:{anfang:zg.aanf,erbe:zg.aerb,erbeJahr:zg.aerbj},ehe:{anfang:zg.uanf,erbe:zg.uerb,erbeJahr:zg.uerbj,ende:zg.uend},steuerwert:nach,markt:zg.markt,befreit:o.befreit,gekuerzt:e.haeuser.reduce((a,h)=>a+h.schulden,0)-o.schulden});e.zugewinn=Z.steuerfrei;o=erbschaftsteuer(e);Z.spart=ohne-o.steuer}
  return{...p,e,o}}),zahl=x=>el('td','',x),fehl=E.filter(p=>p.pflicht>p.anteil+1e-9);
 const kopf=['Person','Anteil','Erhält','Freibeträge','Steuer',...(test?['Pflichtteil']:[])];
 const weg=el('div','weg'),K={},zeig=()=>{const p=E.find(p=>p.id===wer&&p.o);for(const k in K)K[k].setAttribute('aria-expanded',k===p?.id);weg.replaceChildren(...(p?[el('h3','',`Rechenweg: ${p.name}`),steuerweg(p.e,p.o),...(p.id==='ehe'&&Z?[el('h3','','So entsteht der Zugewinnausgleich'),zugewinnweg(zg,Z,zg.markt??nach,nach)]:[])]:[]))};
 const knopf=p=>{const b=K[p.id]=el('button','name',p.name);b.type='button';b.onclick=()=>{wer=wer===p.id?'':p.id;zeig()};return b};
 const summe=E.reduce((a,p)=>a+(p.o?.steuer||0),0);$('gesamt').textContent=eu(summe);$('lage').textContent=`Erbschaftsteuer aller Erben zusammen, bei ${eu(nach)} Nachlass`;
 $('ergebnis').append(el('h3','','Das wird vererbt'),tabelle([...H.map(h=>[h.name,h.eig<100?`${ds(h.eig)} von ${eu(h.ganz)}`:'',eu(h.wert)]),...(v.weiteres?[['Weiteres Vermögen','','+ '+eu(v.weiteres)]]:[]),...(schuld?[['Restschulden','','− '+eu(schuld)]]:[]),['Nachlass','',eu(nach),'e']]));
 $('ergebnis').append(baum(E,f),el('div','quer',el('table','vg',el('thead','',el('tr','',...kopf.map(t=>el('th','',t)))),el('tbody','',
  ...E.filter(p=>p.anteil>0||p.pflicht).map(p=>el('tr','',zahl(p.o?knopf(p):p.name),zahl(`${de(p.anteil*100,1)} %`),zahl(eu(nach*p.anteil)),zahl(p.o?eu(p.o.frei+p.o.vers):'–'),zahl(p.o?eu(p.o.steuer):'–'),test?zahl(p.pflicht?eu(Math.max(0,nach)*p.pflicht):'–'):null)),
  el('tr','t',zahl('Zusammen'),zahl('100 %'),zahl(eu(nach)),zahl(''),zahl(eu(summe)),test?zahl(''):null)))));
 $('ergebnis').append(el('p','sub','Klicke auf einen Namen, um den Rechenweg zu sehen.'),weg);zeig();
 const hin=[];
 const halb=H.filter(h=>h.besitz==='haelfte');
 if(halb.length)hin.push(`${halb.length>1?'Gemeinsame Häuser und Wohnungen':halb[0].name} danach: ${E.filter(p=>p.anteil>0||p.id==='ehe').map(p=>`${p.name} ${ds(p.anteil*50+(p.id==='ehe'?50:0),2)}`).join(', ')}. Die eigene Hälfte des Ehepartners bleibt steuerfrei, weil er sie schon besitzt.`);
 if(jahre.length>1)hin.push(`Die Werte gelten für verschiedene Stichtage (${jahre.join(', ')}). Für einen Erbfall sollten alle dasselbe Jahr haben. Pauschalen rechnet die App nach ${jahr}.`);
 if(fehl.length)hin.push(`Unter dem Pflichtteil: ${fehl.map(p=>p.name).join(', ')}. Pflichtteile lassen sich in Geld verlangen, die Tabelle zieht sie nicht ab. Der Betrag ist mit dem Steuerwert gerechnet, maßgeblich ist der Verkehrswert.`);
 if(ehe&&!hatKind&&!f.eltern&&!f.geschwister.length&&!test)hin.push('Leben noch Großeltern, erben sie neben dem Ehepartner. Das rechnet die App nicht.');
 if(ehe){if(!v.rente)hin.push('Der Freibetrag des Ehepartners enthält 256.000 € Versorgungsfreibetrag. Eine Witwenrente kürzt ihn.');if(Z){hin.push(Z.steuerfrei?`Der Zugewinnausgleich stellt beim Ehepartner ${eu(Z.steuerfrei)} steuerfrei${Z.spart?` und spart ${eu(Z.spart)} Steuer`:''}. Das Finanzamt verlangt Nachweise über das Vermögen bei der Heirat.`:'Aus diesen Angaben ergibt sich kein steuerfreier Zugewinnausgleich.');
   const letztes=+Object.keys(KAUFKRAFT).at(-1);if(jahr>letztes)hin.push(`Die Kaufkraft ist bis ${letztes} hinterlegt, der Zugewinn ist damit gerechnet.`);
   hin.push('Beim Zugewinn nicht enthalten: Schulden bei der Heirat, Lebensversicherungen und Geschenke unter Ehepartnern (§ 1380 BGB).')}
  else if(S.stand==='zugewinn'&&E.some(p=>p.id==='ehe'&&p.o))hin.push(zg?`Für den Zugewinnausgleich fehlt noch: ${zg.fehlt.join(', ')}`:'Der steuerfreie Zugewinnausgleich fehlt noch. Mit Angaben oben kann die Steuer des Ehepartners sinken.')}
 if(heim)hin.push(`Beim Familienheim ist nur der geerbte Anteil dieser Person steuerfrei. Bedingung: Der Verstorbene wohnte dort bis zuletzt, und die Person wohnt danach zehn Jahre selbst dort.${kindHeim?' Bei Kindern gilt das bis 200 m² Wohnfläche.':''} Das geht nur für ein Zuhause je Person. Ausnahmen gibt es bei zwingenden Gründen wie Pflegebedürftigkeit.`);
 if(E.some(p=>p.o?.vor))hin.push('War die früher gezahlte Steuer höher als die hier abgezogene, zählt die gezahlte.');
 if(H.some(h=>h.recht))hin.push(`Nießbrauch oder Wohnrecht ist hier nicht abgezogen, weil ein vorbehaltenes Recht mit dem Tod meist endet.`);
 hin.push('Überschlag nach dem Rechtsstand Dezember 2026. Ersetzt keine Rechts- oder Steuerberatung.');
 $('ergebnis').append(...hin.map(t=>el('p','sub',t)));
}
function aendern(){if(!projekt())return;schreib('f',S);rechne()}
/** Reiter mit dem angesehenen Projekt füllen. oeffne(einheit, hatWert) führt zur Berechnung eines Hauses */
export function zeigeErbfolge(oeffne){zurEinheit=oeffne;wer='';hausIds='';const x=hol('f')||{},l=a=>(Array.isArray(x[a])?x[a]:[]).filter(y=>y&&/^[kg]\d+$/.test(y.id)).map(y=>({id:y.id,name:String(y.name??''),lebt:y.lebt!==false,kinder:String(y.kinder??''),alter:String(y.alter??''),vor:String(y.vor??'')}));
  S={...leer(),...structuredClone(x),kinder:l('kinder'),geschwister:l('geschwister'),anteile:{...x.anteile},haeuser:structuredClone(x.haeuser||{})};feldIds='';
  for(const k of SEL){$(k).value=S[k];if($(k).selectedIndex<0)$(k).value=S[k]=leer()[k]}for(const k of TXT)$(k).value=S[k]??'';zeilen('kinder');zeilen('geschwister');rechne()}
$('form').addEventListener('submit',e=>e.preventDefault());
for(const k of[...SEL,...TXT])$(k).addEventListener('input',()=>{S[k]=$(k).value;aendern()});
