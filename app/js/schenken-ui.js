// Oberfläche: Verschenken oder vererben? (IDs mit y-)
import {schenken,guenstig} from './schenken.js';
import {berichtigung,TAFEL} from './niessbrauch.js';
import {VERHAELTNIS} from './erbschaftsteuer.js';
import {steuerweg,tabelle} from './rechenweg.js';
import {lies as hol,schreib,offen,stand,verfahren} from './faelle.js';
import {bericht} from './bericht.js';
import {sichereDatei,dateiname} from './sichern.js';
import {num,eu,de} from './format.js';

const $=i=>document.getElementById('y-'+i);
const TXT=['wert','wohnflaeche','rest','ertrag','kosten','alter1','alter2'],SEL=['jahr','nutzung','verw','zahl','geber','g1','g2'],PERS=['kind','enkel','geschwister','neffe','andere'];
const WEG={erben:'Vererben',schenken:'Verschenken',niess:'Verschenken mit Nießbrauch'};
const leer={jahr:'2026',nutzung:'miete',verw:'kind',zahl:'1',geber:'1',g1:'',g2:''};
const DEMO={...leer,wert:'800.000',rest:'400.000',ertrag:'30.000',kosten:'',alter1:'65',g1:'m'};
let demoJson='',vorher=null,ber=null;
$('jahr').append(...Object.keys(TAFEL).map(j=>new Option(j,j)));$('verw').append(...PERS.map(k=>new Option(VERHAELTNIS[k][0],k)));$('zahl').append(...[1,2,3,4,5,6].map(n=>new Option(n===1?'Eine Person':`${n} Personen zu gleichen Teilen`,n)));

const lies=()=>Object.fromEntries([...SEL,...TXT].map(k=>[k,$(k).value]).concat([['heim',$('heim').checked]]));
function setze(s){for(const k of TXT)$(k).value=s[k]??'';for(const k of SEL){$(k).value=s[k]??leer[k];if($(k).selectedIndex<0)$(k).value=leer[k]}$('heim').checked=!!s.heim}
/** Was die offene Einheit schon weiß: Wert und Jahresmiete */
function bekannt(){const o=offen();if(!o)return{};const h=stand[verfahren(o.e)],n=num(o.e.n?.wert??'');return{wert:n>0?n:h?.wert,ertrag:h?.miete??(num(o.e.n?.ertrag??'')||null)}}

function zeige(){
 const s=lies(),K=bekannt(),v={},bad=[],miss=[],zwei=s.geber==='2',heimGeht=s.nutzung==='selbst'&&s.verw==='kind'&&s.zahl==='1'&&!zwei;
 $('p2').hidden=!zwei;$('f-heim').hidden=!heimGeht;$('f-wohnflaeche').hidden=!heimGeht||!s.heim;
 $('l-alter1').textContent=zwei?'Alter der ersten Person':'Alter';
 for(const k of['wert','ertrag'])$(k).placeholder=K[k]?de(K[k]):'';
 $('h-wert').textContent=K.wert?'Grauer Wert: aus deiner Berechnung':'Grundbesitzwert, etwa aus „Bewerten“ oder laut Bescheid';
 const need={wert:'Wert der Immobilie',ertrag:'Jahresmiete',alter1:'Alter',alter2:'Alter der zweiten Person',wohnflaeche:'Wohnfläche'};
 for(const k of TXT){let x=$(k).closest('#y-form [hidden]')?null:num($(k).value),t='';
  if(Number.isNaN(x)||x===0&&['wert','ertrag','wohnflaeche'].includes(k))t='Bitte nur Zahlen über null eintragen.';
  else if(x!=null&&k.startsWith('alter')&&!(Number.isInteger(x)&&x<=120))t='Das Alter bitte in vollendeten Lebensjahren eintragen.';
  else if(x==null&&!$(k).closest('#y-form [hidden]')){x=K[k]??null;if(x==null&&need[k])miss.push(need[k])}
  $(k).setAttribute('aria-invalid',!!t);if(t)bad.push(t);v[k]=x}
 if(!s.g1||zwei&&!s.g2)miss.push('Geschlecht laut Sterbetafel');
 const ist=!bad.length&&!miss.length,demo=JSON.stringify(s)===demoJson;ber=null;
 $('pdf').disabled=!ist;$('wege').hidden=!ist;$('erg').replaceChildren();$('hin').replaceChildren();
 if(!ist){$('big').textContent='– €';$('msg').textContent=bad[0]||'Es fehlt noch: '+miss.join(', ');return}
 const e={jahr:+s.jahr,wert:v.wert,nutzung:heimGeht&&s.heim?'heim':s.nutzung==='miete'?'miete':'andere',wohnflaeche:v.wohnflaeche,verw:s.verw,zahl:+s.zahl,rest:v.rest||0,ertrag:v.ertrag,kosten:v.kosten||0,geber:[{alter:v.alter1,g:s.g1},...(zwei?[{alter:v.alter2,g:s.g2}]:[])]},o=schenken(e);
 const best=guenstig(o,'summe10'),name=k=>`„${WEG[k]}“`,vort=o.erben.summe10-o[best[0]].summe10,und=x=>new Intl.ListFormat('de').format(x);
 $('big').textContent=vort?`${eu(vort)} weniger`:best.length===3?'Kein Unterschied':'Vererben reicht';
 $('msg').textContent=(demo?'Beispielwerte, bitte durch eigene ersetzen. ':'')+(vort?`So viel Steuer spart ${und(best.map(name))} gegenüber dem Vererben, wenn danach mindestens zehn Jahre bis zum Erbfall vergehen.`:best.length===3?`Bei allen drei Wegen sind es ${eu(o.erben.summe10)} Steuer.`:'Verschenken spart hier keine Steuer.');
 const tab=(f,sp)=>tabelle(['erben','schenken','niess'].map(k=>[WEG[k],k==='erben'?'Alles im Erbfall':`${eu(o[k].jetzt)} jetzt, ${eu(o[k][sp])} im Erbfall`,eu(o[k][f]),guenstig(o,f).includes(k)&&guenstig(o,f).length<3?'e':''])),h=t=>Object.assign(document.createElement('h3'),{textContent:t});
 $('erg').append(h('Erbfall nach mindestens zehn Jahren'),tab('summe10','ab10'),h('Erbfall vor Ablauf von zehn Jahren'),tab('summeUnter','unter10'));
 const H=[];
 if(o.niess.summeUnter<o.schenken.summeUnter||o.niess.jetzt<o.schenken.jetzt){const n=e.geber.map(g=>berichtigung(g.alter)),m=Math.min(...n);H.push(`Endet der Nießbrauch durch Tod schon nach höchstens ${m} ${m===1?'Jahr':'Jahren'}${zwei&&n[0]!==n[1]?` (zweite Person: ${n[n[0]===m?1:0]})`:''}, berichtigt das Finanzamt den Abzug und die Steuer steigt (§ 14 Abs. 2 BewG).`)}
 if(e.nutzung==='heim')H.push('Vererben ist hier begünstigt, weil das Kind selbst einzieht. Es muss unverzüglich einziehen und zehn Jahre dort wohnen, sonst entfällt die Befreiung (§ 13 Abs. 1 Nr. 4c ErbStG).');
 if(zwei)H.push('Jede Person verschenkt ihre Hälfte und behält den Nießbrauch nur daran, bis zum eigenen Tod.');
 H.push('Gerechnet wird mit dem heutigen Wert. Steigt er bis zum Erbfall, wird Vererben teurer als hier gezeigt.','Beim Verschenken gehört die Miete ab sofort den Beschenkten. Mit Nießbrauch bleibt sie beim bisherigen Eigentümer.','Nicht enthalten: Einkommensteuer, Notar, Grundbuch, frühere Schenkungen und Schulden auf dem Haus. Rechtsstand Dezember 2026, ersetzt keine Steuerberatung.');
 $('hin').append(...H.map(t=>Object.assign(document.createElement('p'),{className:'n',textContent:t})));
 // Rechenweg für eine beschenkte Person, bei zwei Eigentümern für die Hälfte der ersten Person
 $('fuer').textContent=e.zahl>1||zwei?`Gezeigt ist der Teil, den eine Person ${zwei?'vom ersten Eigentümer ':''}bekommt.`:'';
 const n=o.kapital[0],kapZ=[['Jahresmiete nach Kosten',zwei?'Hälfte der ersten Person':'§ 15 BewG',eu(n.netto)],['Jahreswert',n.begrenzt?'Begrenzt auf Wert ÷ 18,6, § 16 BewG':'§ 16 BewG',eu(n.jahreswert)],['Kapitalwert des Nießbrauchs',`× ${de(n.faktor,3)} nach Tabelle ${e.jahr}, § 14 BewG`,eu(n.kapital),'t']];
 $('w-inhalt').replaceChildren(...['erben','schenken','niess'].map(k=>{const d=document.createElement('details'),z=o[k].wege[0];d.append(Object.assign(document.createElement('summary'),{textContent:`${WEG[k]}: ${k==='erben'?'Steuer im Erbfall':'Steuer jetzt'}`}),...(k==='niess'?[tabelle(kapZ)]:[]),steuerweg(z.e,z.o,'Nießbrauch'));return d}));
 ber={e,o,s,H,best,vort}}

const merke=()=>schreib('y',lies()),rueck=x=>{vorher=x;$('clear').textContent=x?'Rückgängig':'Formular leeren'};
$('form').addEventListener('submit',e=>e.preventDefault());
$('form').addEventListener('input',()=>{rueck(null);merke();zeige()});
$('clear').onclick=()=>{if(vorher){setze(vorher);rueck(null)}else{const a=lies();setze({});rueck(a)}merke();zeige()};
$('demo').onclick=()=>{const a=lies();setze(DEMO);rueck(a);merke();zeige()};
$('pdf').onclick=async()=>{if(!ber)return;const b=$('pdf'),L=$('lage'),{e,o,H}=ber,u=offen(),text=i=>$(i).selectedOptions[0].textContent;b.disabled=true;L.textContent='';
 const T=(titel,f,sp)=>({titel,tabelle:{breiten:[40,20,20,20],kopf:['Weg','Steuer jetzt','Im Erbfall','Zusammen'],rechts:[1,2,3],zeilen:['erben','schenken','niess'].map(k=>({z:[WEG[k],eu(o[k].jetzt),eu(o[k][sp]),eu(o[k][f])],art:guenstig(o,f).includes(k)?'fett':''}))}});
 const weg=(t,box)=>({titel:'Rechenweg: '+t,tabelle:{breiten:[36,42,22],kopf:['Schritt','Grundlage','Ergebnis'],rechts:[2],zeilen:[...box.querySelectorAll('tr')].map(r=>({z:[r.cells[0].firstChild.textContent,r.cells[0].querySelector('small')?.textContent||'',r.cells[1].textContent],art:r.className==='e'?'fett':''}))}});
 try{const pdf=await bericht({titel:'Verschenken oder vererben?',unter:'Überschlag der Erbschaft- und Schenkungsteuer für eine Immobilie',
  kopf:[['Objekt',u?`${u.p.name}, ${u.e.name}`:''],['Wert',eu(e.wert)],['Empfänger',`${text('verw')}, ${text('zahl')}`],['Eigentümer',e.geber.map(g=>`${g.g==='m'?'Mann':'Frau'}, ${g.alter} Jahre`).join(' und ')],['Weiteres Erbe',e.rest?eu(e.rest):''],['Jahresmiete',eu(e.ertrag)],['Erstellt am',new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})]].filter(k=>k[1]),
  ergebnis:$('big').textContent,texte:[$('msg').textContent],
  abschnitte:[T('Erbfall nach mindestens zehn Jahren','summe10','ab10'),T('Erbfall vor Ablauf von zehn Jahren','summeUnter','unter10'),{titel:'Hinweise',liste:[...H,$('fuer').textContent&&'Rechenweg: '+$('fuer').textContent].filter(Boolean)},...['erben','schenken','niess'].map((k,i)=>weg(WEG[k],$('w-inhalt').children[i]))],fuss:'Verschenken oder vererben'});
  L.textContent=await sichereDatei(dateiname('Verschenken oder vererben',u?.e.name)+'.pdf',pdf,'application/pdf')||''}
 catch(x){console.warn(x);L.textContent='Die Datei ließ sich nicht speichern.'}finally{b.disabled=!ber}};
const start=()=>{rueck(null);setze(DEMO);demoJson=JSON.stringify(lies());$('demo').hidden=!!offen();$('lage').textContent='';const s=hol('y');if(s||offen())setze(s||{});zeige()};
addEventListener('fallwechsel',start);addEventListener('seite',e=>{if(e.detail==='y')zeige()});start();
