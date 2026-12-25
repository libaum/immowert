// Oberfläche: Reiter „Fälle“, Leiste mit der offenen Einheit, Dialog zum Anlegen
import * as F from './faelle.js';
import {eu} from './format.js';
import {zeigeNiessbrauch} from './niessbrauch-ui.js';
import {zeigeErbfolge} from './erbfolge-ui.js';
import {sichereDatei,dateiname} from './sichern.js';

const $=i=>document.getElementById(i);
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))if(n==='on')e.onclick=v;else if(n in e&&n!=='list')e[n]=v;else e.setAttribute(n,v);e.append(...k.filter(x=>x!=null));return e};
const gehe=h=>{location.hash=h;scrollTo(0,0)};
const datum=t=>new Date(t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
let zurueck=null;

function leiste(){const o=F.offen();$('fall').textContent=$('fall').title=o?`${o.e.name} · ${o.p.name}`:'Nicht gespeichert';$('fall').parentNode.classList.toggle('frei',!o);$('fallneu').hidden=!!o;$('fallzu').hidden=!o;
 // Beispielwerte würden echte Eingaben eines Falls überschreiben
 for(const i of['demo','e-demo','g-demo','bdemo'])$(i).hidden=!!o}
function pruefung(b){if(!b)return'Kein Bescheid erfasst';const a=b.mehr?`${eu(Math.abs(b.mehr))} zu ${b.mehr>0?'hoch':'niedrig'}`:b.ab?`${b.ab} ${b.ab===1?'Abweichung':'Abweichungen'}`:b.soll!=null?'Keine Abweichung':'Prüfung unvollständig';return b.wert!=null?`${eu(b.wert)}, ${a}`:a}

function zeige(){leiste();if(location.hash==='#einheit')details();if(location.hash==='#erbschaft')erbschaft();const P=F.projekte(),o=F.offen();
 $('pleer').hidden=P.length>0;$('psichern').disabled=!P.length;
 $('projekte').replaceChildren(...P.map(p=>{const s=F.summe(p),alle=(n,x)=>n===s.n?x:`${x} (${n} von ${s.n} Einheiten)`;
  return el('section',{className:'pr'},
   el('input',{className:'pn',type:'text',value:p.name,maxLength:120,ariaLabel:'Name des Projekts',onchange:e=>{F.benenne(p,e.target.value);zeige()}}),
   ...p.einheiten.map(e=>{const w=F.wert(e),auf=e.id===o?.e.id;
    return el('div',{className:'eh'+(auf?' auf':'')},
     el('input',{type:'text',value:e.name,maxLength:120,ariaLabel:'Name der Einheit',onchange:x=>{F.benenne(e,x.target.value);zeige()}}),
     el('dl',{},el('div',{},el('dt',{},'Berechnet'),el('dd',{},w!=null?`${eu(w)}, ${NAME[F.verfahren(e)]}`:'Noch unvollständig')),
      el('div',{},el('dt',{},'Bescheid'),el('dd',{className:e.erg.b?.ab||e.erg.b?.mehr?'rot':''},pruefung(e.erg.b))),
      el('div',{},el('dt',{},'Geändert'),el('dd',{},datum(e.geaendert)))),
     el('div',{className:'btns'},el('button',{type:'button',className:auf?'':'p',on:()=>{if(!auf)F.oeffne(e.id);teil('u');gehe('einheit')}},'Details'),el('button',{type:'button',ariaLabel:`${e.name} bearbeiten`,on:()=>{if(!auf)F.oeffne(e.id);gehe(formular(e))}},'Bearbeiten'),
      el('button',{type:'button',ariaLabel:`${e.name} löschen`,on:()=>weg(e)},'Löschen')))}),
   p.einheiten.length>1?vergleich(p):null,
   s.nBerechnet>1||s.nBescheid>1?el('p',{className:'su'},[s.nBerechnet>1?`Summe berechnet: ${alle(s.nBerechnet,eu(s.berechnet))}`:'',s.nBescheid>1?`Summe laut Bescheid: ${alle(s.nBescheid,eu(s.bescheid))}`:''].filter(Boolean).join(' · ')):null,
   s.zuvielAnteil?el('p',{className:'warn'},'Die Miteigentumsanteile der Einheiten ergeben zusammen mehr als 1. Bitte in den Einheiten prüfen.'):null,
   el('div',{className:'btns'},el('button',{type:'button',on:()=>dialog('einheit',p)},'Einheit hinzufügen'),p.einheiten.length?el('button',{type:'button',ariaLabel:`Erbschaft für ${p.name}`,on:()=>{if(o?.p!==p)F.oeffne(p.einheiten[0].id);gehe('erbschaft')}},'Erbschaft'):null,el('button',{type:'button',ariaLabel:`Projekt ${p.name} löschen`,on:()=>weg(p)},'Projekt löschen')))}))}

const SEITE={s:'rechner',e:'ertragswert',v:'vergleichswert'},NAME={s:'Sachwert',e:'Ertragswert',v:'Vergleichswert'};
const formular=e=>e.erg.b&&F.wert(e)==null?'bescheid':e.s||e.e||e.v?SEITE[e.zuletzt]:'bewerten';
const zelle=(t,z)=>el(t,{},z);
/** Tabelle mit allen Einheiten eines Projekts, Angaben wie eingetippt */
function vergleich(p){const zahl=x=>+String(x??'').replace(/\./g,'').replace(',','.');
 return el('details',{},el('summary',{},'Einheiten vergleichen'),el('div',{className:'quer'},el('table',{className:'vg'},el('thead',{},el('tr',{},...['Einheit','Fläche','Anteil','Baujahr','Berechnet','Je m²','Bescheid'].map(t=>zelle('th',t)))),
  el('tbody',{},...p.einheiten.map(e=>{const w=F.wert(e),art=F.verfahren(e)||'s',ert=art==='e',x=e[art]||{},wohn=art==='v'||!ert&&x.typ==='etw'&&x.wart!=='h',m=ert?zahl(x.wf)+zahl(x.nf):zahl(wohn?x.wf:x.bgf);
   return el('tr',{},zelle('td',e.name),zelle('td',m>0?`${m.toLocaleString('de-DE')} m²${ert||wohn?'':' BGF'}`:'–'),zelle('td',art==='s'&&x.mz&&x.mn?`${x.mz}/${x.mn}`:'–'),zelle('td',x.bau||'–'),zelle('td',w!=null?eu(w):'–'),zelle('td',w!=null&&m>0?eu(w/m):'–'),zelle('td',e.erg.b?.wert!=null?eu(e.erg.b.wert):'–'))})))))}

/** Detailansicht der offenen Einheit aus dem aktuellen Stand der Formulare */
function details(){const o=F.offen();if(!o){if(location.hash==='#einheit')gehe('faelle');return}
 const e=o.e,S=F.stand,haupt=S[F.verfahren(e)],andere=['v','s','e'].map(k=>S[k]).filter(x=>x&&x!==haupt),b=S.b;
 $('dname').textContent=e.name;$('dproj').textContent=[o.p.name,haupt?.titel].filter(Boolean).join(' · ');$('dwert').textContent=haupt?eu(haupt.wert):'– €';
 $('dhin').textContent=haupt?(andere.length?'Zum Vergleich '+andere.map(x=>`${x.titel}: ${eu(x.wert)}`).join(', '):''):'Für die Berechnung fehlen noch Angaben. Wähle „Bearbeiten“.';
 $('dbear').onclick=()=>gehe(formular(e));
 const teile=()=>{const g=haupt.teile.reduce((a,t)=>a+t[1],0);if(!(g>0))return null;return el('section',{'data-teil':'u'},el('h2',{},'Zusammensetzung'),
   el('div',{className:'bal',ariaHidden:'true'},...haupt.teile.map((t,i)=>el('span',{className:'t'+i,style:`flex-grow:${t[1]/g}`}))),
   el('dl',{className:'leg'},...haupt.teile.map((t,i)=>el('div',{},el('dt',{},el('i',{className:'t'+i}),t[0]),el('dd',{},`${eu(t[1])}, ${Math.round(t[1]/g*100)} %`)))),el('p',{className:'sub'},haupt.hinweis))};
 zeigeNiessbrauch(haupt);
 $('dinhalt').replaceChildren(...[
  haupt&&el('section',{'data-teil':'u'},el('h2',{},'Eckdaten'),el('dl',{className:'eck'},...haupt.eck.map(([k,w])=>el('div',{},el('dt',{},k),el('dd',{},w))))),
  haupt&&teile(),
  el('section',{'data-teil':'w'},el('h2',{},'Rechenweg'),!haupt?el('p',{className:'sub'},'Für die Berechnung fehlen noch Angaben.'):el('table',{},el('tbody',{},...haupt.zeilen.map(z=>el('tr',{className:z[3]||''},el('td',{},z[0],z[1]?el('small',{},z[1]):null),zelle('td',z[2])))))),
  el('section',{'data-teil':'u'},el('h2',{},'Bescheid des Finanzamts'),...(b?[el('p',{className:'dur'},b.urteil),el('p',{},b.text),el('p',{},b.gesamt),b.auf.length?el('ul',{},...b.auf.map(z=>el('li',{},el('strong',{},z.z[0]+': '),`${z.z[1]}${z.z[2]?`, erwartet ${z.z[2]}`:''}. ${z.txt}`))):null]:[el('p',{className:'sub'},'Noch kein Bescheid erfasst.')]),
   el('div',{className:'btns'},el('button',{type:'button',on:()=>gehe('bescheid')},b?'Prüfung ansehen':'Bescheid erfassen'),b?el('button',{type:'button',on:()=>document.getElementById('bpdf').click()},'Prüfbericht als PDF'):null),el('p',{id:'dlage',role:'status'}))].filter(Boolean))}
$('dzur').onclick=$('xzur').onclick=()=>gehe('faelle');$('derb').onclick=()=>gehe('erbschaft');
/* Reiter in den Details, bleibt beim Neuladen stehen */
function teil(t){$('md').dataset.teil=t;for(const b of $('dteile').children)b.setAttribute('aria-pressed',b.dataset.t===t);try{sessionStorage.setItem('dteil',t)}catch{}}
for(const b of $('dteile').children)b.onclick=()=>teil(b.dataset.t);
{let t=null;try{t=sessionStorage.getItem('dteil')}catch{}teil(['u','w','n','t'].includes(t)?t:'u')}
function erbschaft(){const o=F.offen();if(!o){gehe('faelle');return}
 $('xproj').textContent=`${o.p.name} · ${o.p.einheiten.length} ${o.p.einheiten.length===1?'Einheit':'Einheiten'}`;zeigeErbfolge()}

function weg(x){zurueck=F.loesche(x.id);$('ptext').textContent=`„${x.name}“ gelöscht`;$('pundo').hidden=!zurueck;zeige()}
$('pundo').onclick=()=>{zurueck?.();zurueck=null;$('pundo').hidden=true;$('ptext').textContent='Wiederhergestellt';zeige()};

/* Dialog: art „uebernehmen“ (freie Eingaben sichern), „projekt“ (leer beginnen), „einheit“ (zu Projekt p) */
let art=null;
function dialog(a,p){art=a;const P=F.projekte(),neu=a==='projekt';
 $('dtitel').textContent=a==='uebernehmen'?'Eingaben als Fall speichern':neu?'Neues Projekt':`Neue Einheit in „${p.name}“`;
 $('dfp').hidden=a!=='uebernehmen'||!P.length;$('dp').replaceChildren(...P.map(x=>el('option',{value:x.id},x.name)),el('option',{value:''},'Neues Projekt'));$('dp').value=p?.id??P.at(-1)?.id??'';if(neu)$('dp').value='';
 const E=p?.einheiten||[];$('dfv').hidden=!E.length;$('dv').replaceChildren(...E.map(x=>el('option',{value:x.id},`Von „${x.name}“ übernehmen`)),el('option',{value:''},'Leer beginnen'));if(E.length)$('dv').value=E.at(-1).id;
 $('dn').value='';$('de').value='';felder();$('dialog').showModal()}
const felder=()=>{$('dfn').hidden=!!$('dp').value;$('dn').required=!$('dp').value};
$('dp').onchange=felder;
$('dab').onclick=()=>$('dialog').close();
$('dform').onsubmit=e=>{e.preventDefault();const pid=$('dp').value||F.neuesProjekt($('dn').value).id;
 if(art==='uebernehmen')F.uebernimm(pid,$('de').value);else{const x=F.neueEinheit(pid,$('de').value,$('dfv').hidden?null:$('dv').value);F.oeffne(x.id);gehe(formular(x))}
 $('dialog').close();zeige()};

$('fallneu').onclick=()=>dialog('uebernehmen');
$('fallzu').onclick=()=>{F.oeffne(null);zeige()};
$('pneu').onclick=()=>dialog('projekt');
$('psichern').onclick=async()=>{try{$('ptext').textContent=await sichereDatei(dateiname('Immobilienbewertung Sicherung',new Date().toISOString().slice(0,10))+'.json',F.ausgabe(),'application/json')||'';}catch{$('ptext').textContent='Die Datei ließ sich nicht speichern.'}$('pundo').hidden=true};
$('pladen').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('pundo').hidden=true;
 try{const n=F.einlesen(await f.text());$('ptext').textContent=`${n} ${n===1?'Projekt':'Projekte'} hinzugefügt`;zeige()}
 catch(x){$('ptext').textContent=x.message==='voll'?'Der Speicher reicht dafür nicht aus.':'Diese Datei ist keine Sicherung dieser App.'}};
addEventListener('fallwechsel',zeige);
addEventListener('speicherfehler',()=>{$('fall').parentNode.classList.remove('frei');$('fall').textContent='Achtung: Speichern nicht möglich, Eingaben gehen beim Schließen verloren'});
$('v-p').addEventListener('click',zeige);addEventListener('hashchange',zeige);
zeige();
