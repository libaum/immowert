// Oberfläche: Reiter „Fälle“ (Liste der Projekte), Projektseite mit Häusern und Erbschaft, Details einer Einheit, Dialog zum Anlegen
import * as F from './faelle.js';
import {eu} from './format.js';
import {zeigeNiessbrauch} from './niessbrauch-ui.js';
import {zeigeErbfolge} from './erbfolge-ui.js';
import {sichereDatei,dateiname} from './sichern.js';

const $=i=>document.getElementById(i);
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))if(n==='on')e.onclick=v;else if(n in e&&n!=='list')e[n]=v;else e.setAttribute(n,v);e.append(...k.filter(x=>x!=null));return e};
// Sofort umschalten und füllen, das echte Ereignis kommt erst nach dem Klick
const gehe=h=>{location.hash=h;dispatchEvent(new Event('hashchange'));scrollTo(0,0)};
const datum=t=>new Date(t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
let zurueck=null;

function leiste(){const o=F.offen(),f=$('fall');f.replaceChildren(...(o?[el('a',{href:'#einheit'},F.titel(o.p,o.e)),' · ',el('a',{href:'#projekt'},o.p.name)]:['Nicht gespeichert']));f.title=f.textContent;f.parentNode.classList.toggle('frei',!o);$('fallneu').hidden=!!o;$('fallzu').hidden=!o;f.parentNode.hidden=!o&&['#faelle','#projekt','#erbschaft'].includes(location.hash);
 // Beispielwerte würden echte Eingaben eines Falls überschreiben
 for(const i of['demo','e-demo','g-demo','bdemo'])$(i).hidden=!!o}
function pruefung(b){if(!b)return'Kein Bescheid erfasst';const a=b.mehr?`${eu(Math.abs(b.mehr))} zu ${b.mehr>0?'hoch':'niedrig'}`:b.ab?`${b.ab} ${b.ab===1?'Abweichung':'Abweichungen'}`:b.soll!=null?'Keine Abweichung':'Prüfung unvollständig';return b.wert!=null?`${eu(b.wert)}, ${a}`:a}

const zahlwort=(n,a,b)=>`${n} ${n===1?a:b}`;
const umfang=p=>{const h=F.haeuser(p).length,n=p.einheiten.length;return n?zahlwort(h,'Haus','Häuser')+(n>h?`, ${zahlwort(n,'Einheit','Einheiten')}`:''):'Noch kein Haus'};
function meldung(t,undo=null){zurueck=undo;for(const k of'px'){$(k+'text').textContent=t;$(k+'undo').hidden=!undo}}
function zeige(){leiste();const h=location.hash,P=F.projekte();if(h==='#einheit')details();if(h==='#projekt'||h==='#erbschaft')projektseite(h.slice(1));
 $('pleer').hidden=P.length>0;$('psichern').disabled=!P.length;
 $('projekte').replaceChildren(...P.map(p=>{const s=F.summe(p),ab=p.einheiten.filter(e=>e.erg.b?.ab||e.erg.b?.mehr).length;
  return el('section',{className:'pr'},el('button',{type:'button',className:'pz',on:()=>{meldung('');F.oeffneProjekt(p.id);gehe('projekt')}},
   el('b',{},p.name),el('strong',{},s.nBerechnet?eu(s.berechnet):''),el('span',{},[umfang(p),s.n>s.nBerechnet?`${s.nBerechnet?zahlwort(s.n-s.nBerechnet,'Wert fehlt','Werte fehlen'):'noch ohne Wert'}`:''].filter(Boolean).join(' · ')),
   ab?el('span',{className:'rot'},zahlwort(ab,'Bescheid weicht ab','Bescheide weichen ab')):null))}))}

/** Projektseite: Reiter „projekt“ (Häuser) oder „erbschaft“ */
function projektseite(t){const p=F.projekt();if(!p){gehe('faelle');return}
 const s=F.summe(p);$('mx').dataset.teil=t;for(const b of $('xteile').children)b.setAttribute('aria-pressed',b.dataset.h===t);
 $('xname').textContent=p.name;$('xproj').textContent=[umfang(p),s.nBerechnet?`zusammen ${eu(s.berechnet)}${s.nBerechnet<s.n?` (${s.nBerechnet} von ${s.n} berechnet)`:''}`:''].filter(Boolean).join(', ');
 if(t==='erbschaft'){zeigeErbfolge((e,hat)=>{F.oeffne(e.id);if(hat)teil('u');gehe(hat?'einheit':formular(e))});return}
 $('xhaus').replaceChildren(...F.haeuser(p).map(h=>haus(p,h)),...[
  el('div',{className:'btns'},el('button',{type:'button',className:p.einheiten.length?'':'p',on:()=>dialog('haus',p)},'Haus hinzufügen')),
  s.nBescheid>1?el('p',{className:'su'},`Summe laut Bescheid: ${eu(s.bescheid)}${s.nBescheid<s.n?` (${s.nBescheid} von ${s.n} Einheiten)`:''}`):null,
  p.einheiten.length>1?el('section',{className:'pr'},vergleich(p)):null,
  mehr('Projekt verwalten',el('div',{className:'f'},...feld('Name des Projekts',el('input',{type:'text',id:'xn',value:p.name,maxLength:120,onchange:x=>{F.benenne(p,x.target.value);zeige()}}))),
   el('div',{className:'btns'},el('button',{type:'button',ariaLabel:`Projekt ${p.name} löschen`,on:()=>{meldung(`„${p.name}“ gelöscht`,F.loesche(p.id));gehe('faelle');zeige()}},'Projekt löschen')))].filter(Boolean))}
/** Ein Haus mit seinen Einheiten. Wird es als Ganzes bewertet, gibt es keine zweite Ebene. */
function haus(p,h){const eins=F.allein(p,h.einheiten[0]),i=F.haeuser(p).findIndex(x=>x.name===h.name),andere=F.projekte().filter(x=>x!==p),ids=h.einheiten.map(e=>e.id),mea=F.summe({einheiten:h.einheiten}).zuvielAnteil;
 const ziel=el('select',{id:`hz${i}`},...andere.map(x=>el('option',{value:x.id},x.name)),el('option',{value:''},'Neues Projekt'));
 const dazu=el('button',{type:'button',className:eins?'':'klein',ariaLabel:`Wohnung zu ${h.name} hinzufügen`,on:()=>dialog('einheit',p,h)},'Wohnung hinzufügen');
 return el('section',{className:'hs'},el('h2',{},h.name),...h.einheiten.map(e=>zeile(p,e,eins)),
  mea?el('p',{className:'warn'},'Die Miteigentumsanteile in diesem Haus ergeben zusammen mehr als 1. Bitte in den Einheiten prüfen.'):null,
  eins?null:el('div',{className:'btns'},dazu),
  mehr('Haus verwalten',el('div',{className:'f'},...feld('Name des Hauses',el('input',{type:'text',id:`hn${i}`,value:h.name,maxLength:120,onchange:x=>{F.benenneHaus(p,h.name,x.target.value);zeige()}}))),
   el('div',{className:'f'},...feld('In anderes Projekt verschieben',ziel)),
   el('div',{className:'btns'},el('button',{type:'button',ariaLabel:`${h.name} verschieben`,on:()=>schiebe(ids,h.name,ziel.value,h.name)},'Verschieben'),eins?dazu:null,
    el('button',{type:'button',ariaLabel:`${h.name} löschen`,on:()=>{const z=ids.map(x=>F.loesche(x)).reverse();meldung(`„${h.name}“ gelöscht`,()=>z.forEach(f=>f()));zeige()}},'Haus löschen'))))}
function zeile(p,e,eins){const w=F.wert(e),o=F.offen(),n=F.titel(p,e),auf=()=>{if(F.offen()?.e.id!==e.id)F.oeffne(e.id)};
 return el('div',{className:'eh'+(e.id===o?.e.id?' auf':'')},el('div',{},el('button',{type:'button',className:'lk',ariaLabel:`${n}: Details`,on:()=>{meldung('');auf();teil('u');gehe('einheit')}},eins?'Details ansehen':e.name),
   el('p',{},[w!=null?NAME[F.verfahren(e)]:'Noch unvollständig',e.erg.b?null:'kein Bescheid erfasst'].filter(Boolean).join(', ')),e.erg.b?el('p',{className:e.erg.b.ab||e.erg.b.mehr?'rot':''},'Bescheid: '+pruefung(e.erg.b)):null),
  el('span',{className:'wt'},w!=null?eu(w):'– €'),el('button',{type:'button',className:'klein',ariaLabel:`${n} bearbeiten`,on:()=>{meldung('');auf();gehe(formular(e))}},w!=null?'Bearbeiten':'Berechnen'))}
const feld=(l,e)=>[el('label',{htmlFor:e.id},l),e],mehr=(t,...k)=>el('details',{className:'mehr'},el('summary',{},t),...k);
/** Verschieben und zum Ziel wechseln. pid leer: neues Projekt mit dem Namen n */
function schiebe(ids,n,pid,hausName){const neu=!pid;if(neu)pid=F.neuesProjekt(n).id;const p=F.projekte().find(x=>x.id===pid),quelle=F.projekt(),z=F.verschiebe(ids,pid,F.haeuser(p).some(h=>h.name===hausName)&&ids.length&&F.finde(ids[0]).p!==p?F.hausname(p,hausName):hausName);
 if(!F.offen()||F.offen().p!==p)F.oeffneProjekt(pid);
 // Leer gewordenes Projekt nur entfernen, wenn dort keine Familie eingetragen ist
 const rest=quelle&&quelle!==p&&!quelle.einheiten.length&&!quelle.f?.stand&&!quelle.f?.weiteres?F.loesche(quelle.id):null;
 meldung(`„${n}“ ist jetzt in „${p.name}“.${rest?` Das leere Projekt „${quelle.name}“ ist entfernt.`:''}`,()=>{rest?.();z();if(neu&&!p.einheiten.length)F.loesche(p.id);if(quelle)F.oeffneProjekt(quelle.id)});gehe('projekt');zeige()}

const SEITE={s:'rechner',e:'ertragswert',v:'vergleichswert'},NAME={s:'Sachwert',e:'Ertragswert',v:'Vergleichswert'};
const formular=e=>e.erg.b&&F.wert(e)==null?'bescheid':e.s||e.e||e.v?SEITE[e.zuletzt]:'bewerten';
const zelle=(t,z)=>el(t,{},z);
/** Tabelle mit allen Einheiten eines Projekts, Angaben wie eingetippt */
function vergleich(p){const zahl=x=>+String(x??'').replace(/\./g,'').replace(',','.');
 return el('details',{},el('summary',{},'Einheiten vergleichen'),el('div',{className:'quer'},el('table',{className:'vg'},el('thead',{},el('tr',{},...['Einheit','Fläche','Anteil','Baujahr','Berechnet','Je m²','Bescheid'].map(t=>zelle('th',t)))),
  el('tbody',{},...p.einheiten.map(e=>{const w=F.wert(e),art=F.verfahren(e)||'s',ert=art==='e',x=e[art]||{},wohn=art==='v'||!ert&&x.typ==='etw'&&x.wart!=='h',m=ert?zahl(x.wf)+zahl(x.nf):zahl(wohn?x.wf:x.bgf);
   return el('tr',{},zelle('td',F.titel(p,e)),zelle('td',m>0?`${m.toLocaleString('de-DE')} m²${ert||wohn?'':' BGF'}`:'–'),zelle('td',art==='s'&&x.mz&&x.mn?`${x.mz}/${x.mn}`:'–'),zelle('td',x.bau||'–'),zelle('td',w!=null?eu(w):'–'),zelle('td',w!=null&&m>0?eu(w/m):'–'),zelle('td',e.erg.b?.wert!=null?eu(e.erg.b.wert):'–'))})))))}

/** Detailansicht der offenen Einheit aus dem aktuellen Stand der Formulare */
function details(){const o=F.offen();if(!o){gehe(F.projekt()?'projekt':'faelle');return}
 const e=o.e,S=F.stand,haupt=S[F.verfahren(e)],andere=['v','s','e'].map(k=>S[k]).filter(x=>x&&x!==haupt),b=S.b;
 const eins=F.allein(o.p,e);$('dname').textContent=eins?e.haus:e.name;$('dpfad').textContent=o.p.name;$('dhaus').textContent=eins?'':` › ${e.haus}`;$('dproj').textContent=haupt?.titel||'';$('dwert').textContent=haupt?eu(haupt.wert):'– €';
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
   el('div',{className:'btns'},el('button',{type:'button',on:()=>gehe('bescheid')},b?'Prüfung ansehen':'Bescheid erfassen'),b?el('button',{type:'button',on:()=>document.getElementById('bpdf').click()},'Prüfbericht als PDF'):null),el('p',{id:'dlage',role:'status'})),el('section',{'data-teil':'u'},verwalten(o))].filter(Boolean))}
/** Name, Haus und Löschen der offenen Einheit */
function verwalten({p,e}){const ort=(x,h)=>JSON.stringify([x.id,h]),P=[p,...F.projekte().filter(x=>x!==p)],n=F.titel(p,e);
 const ziel=el('select',{id:'dz'},...P.flatMap(x=>[...F.haeuser(x).filter(h=>x!==p||h.name!==e.haus).map(h=>el('option',{value:ort(x,h.name)},`${h.name} · ${x.name}`)),el('option',{value:ort(x,null)},`Neues Haus · ${x.name}`)]));
 return mehr('Einheit verwalten',el('div',{className:'f'},...feld('Name',el('input',{type:'text',id:'dnn',value:e.name,maxLength:120,onchange:x=>{F.benenne(e,x.target.value);zeige()}}))),
  el('div',{className:'f'},...feld('In anderes Haus verschieben',ziel)),
  el('div',{className:'btns'},el('button',{type:'button',on:()=>{const[pid,h]=JSON.parse(ziel.value),x=F.projekte().find(x=>x.id===pid);schiebe([e.id],n,pid,h??F.hausname(x,e.name===F.GANZ?e.haus:'Neues Haus'))}},'Verschieben'),
   el('button',{type:'button',ariaLabel:`${n} löschen`,on:()=>{meldung(`„${n}“ gelöscht`,F.loesche(e.id));F.oeffneProjekt(p.id);gehe('projekt');zeige()}},'Einheit löschen')))}
for(const b of $('xteile').children)b.onclick=()=>{meldung('');gehe(b.dataset.h)};
for(const k of document.querySelectorAll('.pfad,#fall'))k.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();gehe(a.hash.slice(1))}});
/* Reiter in den Details, bleibt beim Neuladen stehen */
function teil(t){$('md').dataset.teil=t;for(const b of $('dteile').children)b.setAttribute('aria-pressed',b.dataset.t===t);try{sessionStorage.setItem('dteil',t)}catch{}}
for(const b of $('dteile').children)b.onclick=()=>teil(b.dataset.t);
{let t=null;try{t=sessionStorage.getItem('dteil')}catch{}teil(['u','w','n','t'].includes(t)?t:'u')}
for(const k of'px')$(k+'undo').onclick=()=>{const z=zurueck;meldung('Wiederhergestellt');z?.();zeige()};

/* Dialog: art „uebernehmen“ (freie Eingaben sichern), „projekt“ (leer beginnen), „haus“ (zu Projekt p), „einheit“ (zu Haus h in p) */
let art=null,wo=null;
function dialog(a,p,h){art=a;wo=h?.name??null;const P=F.projekte();
 $('dtitel').textContent=a==='uebernehmen'?'Eingaben als Fall speichern':a==='projekt'?'Neues Projekt':a==='haus'?`Neues Haus in „${p.name}“`:`Neue Wohnung in „${h.name}“`;
 $('dfp').hidden=a!=='uebernehmen'||!P.length;$('dp').replaceChildren(...P.map(x=>el('option',{value:x.id},x.name)),el('option',{value:''},'Neues Projekt'));$('dp').value=a==='projekt'?'':p?.id??F.projekt()?.id??P.at(-1)?.id??'';
 const E=h?.einheiten||[];$('dfv').hidden=!E.length;$('dv').replaceChildren(...E.map(x=>el('option',{value:x.id},`Von „${x.name}“ übernehmen`)),el('option',{value:''},'Leer beginnen'));if(E.length)$('dv').value=E.at(-1).id;
 for(const k of['dn','dh','de'])$(k).value='';haeuserwahl();$('dialog').showModal()}
function haeuserwahl(){const p=F.projekte().find(x=>x.id===$('dp').value),H=p?F.haeuser(p):[];$('ds').replaceChildren(...H.map((h,i)=>el('option',{value:String(i)},h.name)),el('option',{value:''},'Neues Haus'));$('ds').value=H.length?String(H.length-1):'';felder()}
function felder(){const neu=!$('dp').value,wahl=art==='uebernehmen'&&$('ds').options.length>1,neuesHaus=art!=='einheit'&&!(wahl&&$('ds').value);
 $('dfn').hidden=!neu;$('dn').required=neu;$('dfs').hidden=!wahl;$('dfh').hidden=!neuesHaus;$('dh').required=neuesHaus&&!neu;
 $('dhh').textContent=neu?'Zum Beispiel die Adresse. Leer lassen: heißt wie das Projekt.':'Zum Beispiel die Adresse';$('deh').textContent=neuesHaus?'Leer lassen, wenn du das ganze Haus bewertest.':'Zum Beispiel „Wohnung 3, 2. OG“. Leer lassen für eine Nummer.'}
$('dp').onchange=haeuserwahl;$('ds').onchange=felder;
$('dab').onclick=()=>$('dialog').close();
$('dform').onsubmit=e=>{e.preventDefault();const pid=$('dp').value||F.neuesProjekt($('dn').value).id,p=F.projekte().find(x=>x.id===pid);
 const h=art==='einheit'?wo:!$('dfs').hidden&&$('ds').value?F.haeuser(p)[+$('ds').value].name:F.hausname(p,$('dh').value);meldung('');
 if(art==='uebernehmen')F.uebernimm(pid,$('de').value,h);else{const x=F.neueEinheit(pid,$('de').value,$('dfv').hidden?null:$('dv').value,h);F.oeffne(x.id);gehe(formular(x))}
 $('dialog').close();zeige()};

$('fallneu').onclick=()=>dialog('uebernehmen');
$('fallzu').onclick=()=>{F.oeffne(null);zeige()};
$('pneu').onclick=()=>dialog('projekt');
$('psichern').onclick=async()=>{try{$('ptext').textContent=await sichereDatei(dateiname('Immobilienbewertung Sicherung',new Date().toISOString().slice(0,10))+'.json',F.ausgabe(),'application/json')||'';}catch{$('ptext').textContent='Die Datei ließ sich nicht speichern.'}$('pundo').hidden=true;$('xtext').textContent='';$('xundo').hidden=true};
$('pladen').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;meldung('');
 try{const n=F.einlesen(await f.text());$('ptext').textContent=`${n} ${n===1?'Projekt':'Projekte'} hinzugefügt`;zeige()}
 catch(x){$('ptext').textContent=x.message==='voll'?'Der Speicher reicht dafür nicht aus.':'Diese Datei ist keine Sicherung dieser App.'}};
addEventListener('fallwechsel',zeige);
addEventListener('speicherfehler',()=>{$('fall').parentNode.hidden=false;$('fall').parentNode.classList.remove('frei');$('fall').textContent='Achtung: Speichern nicht möglich, Eingaben gehen beim Schließen verloren'});
$('v-p').addEventListener('click',zeige);addEventListener('hashchange',zeige);
zeige();
