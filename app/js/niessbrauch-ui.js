// Oberfläche: Abschnitt „Nießbrauch oder Wohnrecht“ in der Detailansicht einer Einheit
import {niessbrauch,berichtigung,TAFEL,LETZTE_TAFEL} from './niessbrauch.js';
import {lies as hol,schreib,offen,stand} from './faelle.js';
import {tabelle} from './rechenweg.js';
import {zeigeSteuer} from './erbschaftsteuer-ui.js';
import {num,de,eu,fr} from './format.js';

const $=i=>document.getElementById('n-'+i);
const SEL=['recht','dauer','zahl','ende','g1','g2'],TXT=['ertrag','kosten','alter1','alter2','jahre','faktor','wert'];
const leer={recht:'',dauer:'leben',zahl:'1',ende:'zuletzt',g1:'',g2:''};
let haupt=null;

/** Liefert die Grundlage für die Steuer: Wert, Kapitalwert, oder was noch fehlt */
function rechne(){
 const s=Object.fromEntries([...SEL,...TXT].map(k=>[k,$(k).value])),jahr=+haupt?.eck.find(x=>x[0]==='Stichtag')?.[1]||null;
 const wohn=s.recht==='wohn',leben=s.dauer!=='zeit',zeit=s.dauer!=='leben',zwei=s.zahl==='2',tafel=!!TAFEL[jahr];
 $('innen').hidden=!haupt||!s.recht;$('ohne').hidden=!!haupt;$('recht').disabled=$('wert').disabled=!haupt;
 $('ergebnis').replaceChildren();$('msg').textContent='';if(!haupt)return null;
 $('h-wert').textContent=`Etwa laut Bescheid. Leer lassen: berechnet ${eu(haupt.wert)}`;
 if(!s.recht){const x=num(s.wert),f=Number.isNaN(x)||x===0;$('wert').setAttribute('aria-invalid',f);return f?{fehlt:'Den anderen Grundbesitzwert bitte als Zahl über null eintragen.'}:{jahr,wert:x??haupt.wert,last:0}}
 $('f-zahl').hidden=$('p1').hidden=!leben||!tafel;$('p2').hidden=$('f-ende').hidden=!leben||!tafel||!zwei;$('f-jahre').hidden=!zeit;$('f-faktor').hidden=!leben||tafel;
 $('l-ertrag').textContent=wohn?'Übliche Jahresmiete der Räume':'Jahresmiete';
 $('h-ertrag').textContent=!wohn&&stand.e?`Kaltmiete für zwölf Monate, laut Ertragswert ${eu(stand.e.miete)}`:wohn?'Kaltmiete für zwölf Monate, die Fremde zahlen würden':'Kaltmiete für zwölf Monate, bei Selbstnutzung die übliche Miete';
 $('h-faktor').textContent=`Für ${jahr} ist keine Tabelle hinterlegt, die letzte gilt für ${LETZTE_TAFEL}. Wert aus dem BMF-Schreiben eintragen.`;
 const need={ertrag:'Jahresmiete'};if(leben&&tafel){need.alter1=zwei?'Alter der ersten Person':'Alter';if(zwei)need.alter2='Alter der zweiten Person'}if(leben&&!tafel)need.faktor='Vervielfältiger';if(zeit)need.jahre='Laufzeit';
 const v={},miss=[],bad=[];
 for(const k of TXT){let x=$('f-'+k)?.hidden||$(k).closest('[hidden]')?null:num($(k).value,k==='faktor'),t='';
  if(Number.isNaN(x)||x===0&&['ertrag','jahre','faktor','wert'].includes(k))t='Bitte nur Zahlen über null eintragen.';
  else if(x!=null&&k.startsWith('alter')&&!(Number.isInteger(x)&&x<=120))t='Das Alter bitte in vollendeten Lebensjahren eintragen.';
  else if(x!=null&&k==='jahre'&&!Number.isInteger(x))t='Die Laufzeit bitte in vollen Jahren eintragen.';
  else if(x!=null&&k==='faktor'&&x>18.6)t='Der Vervielfältiger liegt nie über 18,6.';
  else if(x==null&&need[k])miss.push(need[k]);
  $(k).setAttribute('aria-invalid',!!t);if(t)bad.push(t);v[k]=x}
 if(leben&&tafel&&(!s.g1||zwei&&!s.g2))miss.push('Geschlecht laut Sterbetafel');
 if(bad.length||miss.length){$('msg').textContent=bad[0]||'Es fehlt noch: '+miss.join(', ');return{fehlt:'Im Reiter „Nießbrauch“ fehlen noch Angaben.'}}
 const wert=v.wert??haupt.wert,personen=[{alter:v.alter1,g:s.g1},...(zwei?[{alter:v.alter2,g:s.g2}]:[])];
 const o=niessbrauch({jahr,wert,ertrag:v.ertrag,kosten:v.kosten,dauer:s.dauer,personen,ende:s.ende,jahre:v.jahre,faktor:v.faktor}),wer=p=>`${p.g==='m'?'Mann':'Frau'}, ${p.alter} Jahre`;
 const warum=s.dauer==='zeit'||s.dauer==='beides'&&o.zeit<=o.leben?`Anlage 9a, ${fr(v.jahre)} Jahre Laufzeit`:`${o.person?`Tabelle ${jahr}, ${wer(o.person)}${zwei?s.ende==='zuletzt'?', höherer der beiden Werte':', niedrigerer der beiden Werte':''}`:'Eigene Eingabe'}${s.dauer==='beides'?', höchstens der Wert auf Lebenszeit':''}`;
 const Z=[[wohn?'Übliche Jahresmiete':'Jahresmiete','§ 15 BewG',eu(v.ertrag)],...(v.kosten?[['Kosten des Berechtigten','',`− ${eu(v.kosten)}`]]:[]),
  ['Höchster Jahreswert',`${eu(wert)} ÷ 18,6, § 16 BewG`,eu(o.grenze)],['Jahreswert',o.begrenzt?'Auf den Höchstwert begrenzt':'Unter dem Höchstwert',eu(o.jahreswert),'t'],
  ['Vervielfältiger',warum,de(o.faktor,3)],[`Kapitalwert ${wohn?'des Wohnrechts':'des Nießbrauchs'}`,'Jahreswert × Vervielfältiger',eu(o.kapital),'t'],
  ['Grundbesitzwert',v.wert!=null?'Eigene Eingabe':haupt.titel,eu(wert)],['Wert nach Abzug','Vor Steuerbefreiungen, Schulden und Freibeträgen',eu(o.rest),'e']];
 const hin=['Nicht abziehen, wenn das Recht schon im Grundbesitzwert steckt, etwa durch ein Gutachten (§ 10 Abs. 6b ErbStG).'];
 if(s.dauer==='leben'&&!zwei&&tafel){const n=berichtigung(v.alter1);hin.push(`Stirbt die berechtigte Person nach höchstens ${n} ${n===1?'Jahr':'Jahren'}, rechnet das Finanzamt nach der wirklichen Dauer neu (§ 14 Abs. 2 BewG). Der Abzug sinkt dann.`)}
 $('ergebnis').replaceChildren(tabelle(Z),...hin.map(t=>{const p=document.createElement('p');p.className='sub';p.textContent=t;return p}));
 return{jahr,wert,last:o.kapital,recht:wohn?'Wohnrecht':'Nießbrauch'};
}
/** Felder der offenen Einheit füllen. h: maßgebliches Ergebnis (Sachwert oder Ertragswert) oder null */
export function zeigeNiessbrauch(h){haupt=h;const s={...leer,...hol('n')};for(const k of SEL){$(k).value=s[k];if($(k).selectedIndex<0)$(k).value=leer[k]}for(const k of TXT)$(k).value=s[k]??'';zeigeSteuer(rechne(),true)}
$('form').addEventListener('submit',e=>e.preventDefault());
$('form').addEventListener('input',()=>{if(!offen())return;schreib('n',Object.fromEntries([...SEL,...TXT].map(k=>[k,$(k).value])));zeigeSteuer(rechne())});
