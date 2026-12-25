// Oberfläche: Vergleichswertverfahren
import {vergleichswert,datenalter} from './vergleichswert.js';
import {lies as hol,schreib,ergebnis,offen,stand} from './faelle.js';
import {num,de,eu,fr} from './format.js';

const $=i=>document.getElementById('g-'+i);
const PREISE=[1,2,3,4,5,6].map(i=>'p'+i),KO=['k1','k2','k3'],KNAME=['Größe','Alter','Weitere Abweichung'];
const TXT=['jahr','dat',...PREISE,'wf','fakw','miete','fakm',...KO,'zu','weg','gf','brw','mz','mn'];
const DEZ=new Set(['fakm',...KO]);
const DEMO={flaeche:{art:'flaeche',jahr:'2026',dat:'2025',wf:'80',fakw:'3.200',k1:'1,05',k2:'0,98',zu:'15.000'},
 preise:{art:'preise',jahr:'2026',dat:'2025',p1:'298.000',p2:'315.000',p3:'325.000',p4:'306.000',wf:'80'},
 miete:{art:'miete',jahr:'2026',dat:'2025',miete:'9.600',fakm:'24,5'}};
let zeilen=[],ist=false,demoJson='',vorher=null;

const art=()=>document.querySelector('input[name=g-art]:checked').value;
const lies=()=>{const s={art:art(),nurGeb:$('nurGeb').checked};TXT.forEach(k=>s[k]=$(k).value);return s};
function setze(s){TXT.forEach(k=>$(k).value=s[k]??'');$('nurGeb').checked=!!s.nurGeb;($('t-'+s.art)||$('t-flaeche')).checked=true}

function zeige(){
 const a=art(),v={},miss=[],bad=[],inv={},geb=a!=='preise'&&$('nurGeb').checked;
 $('b-preise').hidden=a!=='preise';$('b-faktor').hidden=a==='preise';$('b-boden').hidden=!geb;
 for(const k of['wf','fakw'])$('f-'+k).hidden=a!=='flaeche';for(const k of['miete','fakm'])$('f-'+k).hidden=a!=='miete';
 const zu=k=>!$(k).closest('#g-form [hidden]');
 TXT.forEach(k=>v[k]=zu(k)?num($(k).value,DEZ.has(k)):null);
 const need={jahr:'Jahr des Stichtags'};
 if(a==='flaeche')Object.assign(need,{wf:'Wohnfläche',fakw:'Vergleichsfaktor'});
 if(a==='miete')Object.assign(need,{miete:'Jahresmiete',fakm:'Ertragsfaktor'});
 if(geb)Object.assign(need,{gf:'Grundstücksfläche',brw:'Bodenrichtwert'});
 if(v.mz!=null||v.mn!=null)Object.assign(need,{mz:'Miteigentumsanteil',mn:'Miteigentumsanteil'});
 TXT.forEach(k=>{if(Number.isNaN(v[k])||v[k]===0&&k!=='zu'&&k!=='weg'){inv[k]=1;bad.push('Bitte nur Zahlen über null eintragen.')}else if(need[k]&&v[k]==null)miss.push(need[k])});
 const preise=PREISE.map(k=>v[k]).filter(x=>x!=null);if(a==='preise'&&!preise.length)miss.push('mindestens ein Kaufpreis');
 const fehler=(k,t)=>{if(!inv[k]){inv[k]=1;bad.push(t)}};
 for(const k of['jahr','dat'])if(v[k]!=null&&!(Number.isInteger(v[k])&&v[k]>=1000&&v[k]<=2100))fehler(k,'Jahre bitte vierstellig eintragen.');
 if(v.jahr!=null&&v.jahr<2023)fehler('jahr','Vor 2023 galten andere Regeln. Dieses Formular rechnet erst ab Stichtagen im Jahr 2023.');
 for(const k of KO)if(v[k]!=null&&(v[k]<.2||v[k]>5))fehler(k,'Koeffizienten bitte als Faktor eintragen, z. B. 0,95 für 5 % Abschlag.');
 if(v.mz!=null&&v.mn!=null&&v.mz>v.mn)fehler('mz','Der Miteigentumsanteil ist größer als das ganze Grundstück.');
 TXT.forEach(k=>$(k).setAttribute('aria-invalid',!!inv[k]));

 const alter=inv.jahr||inv.dat?null:datenalter(v.jahr,v.dat);
 $('warn').textContent={nach:'Diese Daten sind jünger als der Stichtag. Maßgeblich ist der letzte Bezugsstichtag davor (§ 177 Abs. 2 BewG).',
  alt:'Diese Daten sind über drei Jahre alt. Sie gelten nur weiter, wenn sich die Werte nicht wesentlich geändert haben (§ 177 Abs. 2 BewG).',
  gleich:'Bitte am genauen Datum prüfen: Der Bezugsstichtag der Daten muss vor dem Bewertungsstichtag liegen.',
  grenze:'Bitte am genauen Datum prüfen: Die Daten dürfen höchstens drei Jahre alt sein.'}[alter]||'';$('warn').hidden=!alter;
 $('mittel').textContent=preise.length>1&&!PREISE.some(k=>inv[k])?`${preise.length} Preise, von ${eu(Math.min(...preise))} bis ${eu(Math.max(...preise))}`:preise.length===1?'Der Erlass verlangt eine ausreichende Zahl von Vergleichspreisen. Ein einzelner Preis ist leicht angreifbar.':'';

 let erg=null,o=null;ist=!bad.length&&!miss.length;zeilen=[];
 if(ist){
  const ko=KO.map((k,i)=>[KNAME[i],v[k]]).filter(x=>x[1]!=null),anteil=v.mz!=null?v.mz/v.mn:1;
  o=vergleichswert({art:a,preise,menge:a==='flaeche'?v.wf:v.miete,faktor:a==='flaeche'?v.fakw:v.fakm,koeff:ko.map(x=>x[1]),zu:v.zu,weg:v.weg,nurGeb:geb,gf:v.gf,brw:v.brw,anteil});
  zeilen=[
   a==='preise'?['Durchschnitt der Vergleichspreise',`${preise.length} ${preise.length===1?'Preis':'Preise'}, § 183 Abs. 1`,eu(o.basis)]
    :a==='flaeche'?['Fläche mal Vergleichsfaktor',`${fr(v.wf)} m² × ${fr(v.fakw)} €/m², § 183 Abs. 2`,eu(o.basis)]
    :['Jahresmiete mal Ertragsfaktor',`${eu(v.miete)} × ${fr(v.fakm)}, § 183 Abs. 2`,eu(o.basis)],
   ...(ko.length?[['Nach Umrechnung',ko.map(x=>`${x[0]} × ${fr(x[1])}`).join(', '),eu(o.angepasst)]]:[]),
   ...(o.zu?[['Zuschlag','Fester Betrag','+ '+eu(o.zu)]]:[]),...(o.weg?[['Abschlag','Fester Betrag','− '+eu(o.weg)]]:[]),
   ...(geb?[['Gebäudewert','Der Faktor gilt nur für das Gebäude',eu(o.vergleich),'t'],['Bodenwert',`${fr(v.gf)} m² × ${fr(v.brw)} €/m²${v.mz!=null?` × ${fr(v.mz)}/${fr(v.mn)}`:''}, § 179`,eu(o.boden)]]:[]),
   ['Grundbesitzwert',geb?'Gebäude und Boden':'Boden und Gebäude sind enthalten',eu(o.wert),'e']];
  const demo=JSON.stringify(lies())===demoJson;if(!demo)erg=o.wert;
  $('big').textContent=$('small').textContent=eu(o.wert);$('msg').textContent=demo?'Beispielwerte, bitte durch eigene ersetzen':'';
 }else{$('big').textContent=$('small').textContent='– €';$('msg').textContent=bad[0]||'Es fehlt noch: '+[...new Set(miss)].join(', ')}
 ergebnis('v',erg);
 stand.v=erg==null?null:{titel:'Vergleichswertverfahren',wert:erg,zeilen,...(a==='miete'?{miete:v.miete}:{}),teile:geb?[['Gebäude',o.vergleich],['Boden',o.boden]]:[['Boden und Gebäude',o.wert]],hinweis:geb?'Anteile am Grundbesitzwert':'Der Vergleichswert umfasst Boden und Gebäude, er wird nicht aufgeteilt.',
  eck:[['Grundlage',{preise:'Vergleichspreise',flaeche:'Faktor je m²',miete:'Ertragsfaktor'}[a]],['Stichtag',String(v.jahr)],...(v.dat?[['Stand der Daten',String(v.dat)]]:[]),...(a==='flaeche'?[['Wohnfläche',fr(v.wf)+' m²'],['Wert je m²',eu(erg/v.wf)]]:[]),...(a==='miete'?[['Jahresmiete',eu(v.miete)]]:[]),...(a==='preise'?[['Zahl der Preise',String(preise.length)]]:[])]};
 $('copy').disabled=!ist;
 $('steps').replaceChildren(...(ist?zeilen:[['Noch unvollständig',$('msg').textContent,'']]).map(z=>{const r=document.createElement('tr');r.className=z[3]||'';const c=r.insertCell(),b=r.insertCell();c.append(z[0]);if(z[1]){const s=document.createElement('small');s.textContent=z[1];if(z[3]==='e')s.style.color='inherit';c.append(s)}b.textContent=z[2];return r}));
}

const merke=()=>schreib('v',lies());
const demo=a=>{setze(DEMO[a]);demoJson=JSON.stringify(lies())};
const rueck=x=>{vorher=x;$('clear').textContent=x?'Rückgängig':'Formular leeren'};
$('form').addEventListener('submit',e=>e.preventDefault());
$('form').addEventListener('input',e=>{
 if(e.target.name==='g-art'&&demoJson&&JSON.stringify({...lies(),art:JSON.parse(demoJson).art})===demoJson)demo(art());
 rueck(null);merke();zeige()});
$('demo').onclick=()=>{const alt=lies();demo(art());rueck(alt);merke();zeige()};
$('clear').onclick=()=>{if(vorher){setze(vorher);rueck(null)}else{const alt=lies();setze({art:art()});rueck(alt)}merke();zeige()};
$('copy').onclick=async()=>{if(!ist)return;const b=$('copy'),t=`Vergleichswertverfahren (§ 183 BewG), Stichtag ${$('jahr').value}\n\n`+zeilen.map(z=>`${z[0]}: ${z[2]}${z[1]?` (${z[1]})`:''}`).join('\n');
 try{await navigator.clipboard.writeText(t);b.textContent='Kopiert'}catch{b.textContent='Kopieren nicht möglich'}setTimeout(()=>b.textContent='Berechnung kopieren',2000)};
new IntersectionObserver(x=>{$('bar').hidden=x[0].isIntersecting||!document.getElementById('mv').offsetParent}).observe($('big'));
const start=()=>{rueck(null);demo('flaeche');const s=hol('v');if(s||offen())setze(s||{art:'flaeche'});zeige()};
addEventListener('fallwechsel',start);start();
