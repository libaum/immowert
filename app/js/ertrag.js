// Oberfläche: Ertragswertverfahren
import {VPI,LETZTES_JAHR,MODS,gnd} from './tabellen.js';
import {nutzung} from './rechenkern.js';
import {ertragswert,zinssatz} from './ertragswert.js';
import {lies as hol,schreib,ergebnis,offen,stand} from './faelle.js';
import {num,de,eu,fr} from './format.js';

const $=i=>document.getElementById('e-'+i);
const PFLICHT={jahr:'Jahr des Stichtags',bau:'Baujahr',gf:'Grundstücksfläche',brw:'Bodenrichtwert'};
const TXT=['jahr','bau','vpi','mieteW','wohnungen','wf','platzW','mieteG','nf','platzG','gf','brw','frei','abj','zins'],SEL=['code','anteil'];
const leer={art:'miet',code:'6.1',anteil:'100'};
const DEMO={
 miet:{...leer,jahr:'2026',bau:'1983',mieteW:'86.400',wohnungen:'10',wf:'900',platzW:'10',gf:'1.000',brw:'400'},
 gemischt:{...leer,art:'gemischt',jahr:'2026',bau:'1995',mieteW:'48.000',wohnungen:'6',wf:'450',platzW:'6',mieteG:'36.000',nf:'250',platzG:'4',gf:'900',brw:'500'},
 geschaeft:{...leer,art:'geschaeft',jahr:'2026',bau:'2005',mieteG:'120.000',nf:'1.000',platzG:'20',gf:'1.500',brw:'350'}};
let zeilen=[],ist=false,demoJson='',vorher=null;

$('mods').innerHTML=MODS.map((m,i)=>`<label class="c"><input type="checkbox" id="e-m${i}"><span>${m[0]}, ${m[1]} Punkte</span></label>`).join('');
const art=()=>document.querySelector('input[name=e-art]:checked').value;
const lies=()=>{const s={art:art(),abr:$('abr').checked,mod:MODS.map((_,i)=>$('m'+i).checked)};[...TXT,...SEL].forEach(k=>s[k]=$(k).value);return s};
function setze(s){TXT.forEach(k=>$(k).value=s[k]??'');SEL.forEach(k=>{$(k).value=s[k]??leer[k];if($(k).selectedIndex<0)$(k).selectedIndex=0});
 ($('t-'+s.art)||$('t-miet')).checked=true;$('abr').checked=!!s.abr;MODS.forEach((_,i)=>$('m'+i).checked=!!s.mod?.[i])}

function zeige(){
 const a=art(),v={},miss=[],bad=[],inv={},G=a==='geschaeft'?gnd($('code').value):80;
 $('f-code').hidden=a!=='geschaeft';$('f-anteil').hidden=a==='geschaeft';$('f-abj').hidden=!$('abr').checked;
 $('harts').textContent=`Gesamtnutzungsdauer ${G} Jahre`;
 TXT.forEach(k=>v[k]=k==='abj'&&!$('abr').checked?null:num($(k).value,k==='zins'||k==='vpi'));
 const amt=VPI[v.jahr],neu=v.jahr>LETZTES_JAHR,[basis,letzter]=VPI[LETZTES_JAHR];
 $('f-vpi').hidden=!neu;if(!neu)v.vpi=null;
 $('h-vpi').textContent=neu?`Oktober ${v.jahr-1}, Basis 2020 = 100, aus dem BMF-Schreiben, zuletzt ${fr(letzter)}`:'';
 const need={...PFLICHT};
 if(neu)need.vpi='Verbraucherpreisindex';if($('abr').checked)need.abj='Jahr des Abbruchs';
 const w=v.mieteW||v.wf||v.wohnungen,g=v.mieteG||v.nf;
 if(w||a!=='geschaeft'){need.mieteW='Jahresmiete Wohnen';need.wohnungen='Zahl der Wohnungen';need.wf='Wohnfläche'}
 if(g||a!=='miet'){need.mieteG='Jahresmiete Gewerbe';need.nf='Nutzfläche'}
 TXT.forEach(k=>{if(Number.isNaN(v[k])||v[k]===0&&need[k]){inv[k]=1;bad.push('Bitte nur Zahlen über null eintragen.')}else if(need[k]&&v[k]==null)miss.push(need[k])});
 const fehler=(k,t)=>{if(!inv[k]){inv[k]=1;bad.push(t)}};
 for(const k of['jahr','bau','abj'])if(v[k]!=null&&!(Number.isInteger(v[k])&&v[k]>=1000&&v[k]<=2100))fehler(k,'Jahre bitte vierstellig eintragen.');
 for(const k of['wohnungen','platzW','platzG'])if(v[k]!=null&&!Number.isInteger(v[k]))fehler(k,'Wohnungen und Stellplätze bitte als ganze Zahl eintragen.');
 if(v.jahr!=null&&v.jahr<2023)fehler('jahr','Vor 2023 galten andere Regeln. Dieses Formular rechnet erst ab Stichtagen im Jahr 2023.');
 if(v.jahr&&v.bau>v.jahr)fehler('bau','Das Baujahr liegt nach dem Stichtag.');
 if(v.abj!=null&&v.jahr&&v.abj<v.jahr)fehler('abj','Das Abbruchjahr liegt vor dem Stichtag.');
 if(v.frei!=null&&v.gf!=null&&v.frei>=v.gf)fehler('frei','Die Teilfläche muss kleiner sein als das Grundstück.');
 if(v.vpi!=null&&v.vpi<100)fehler('vpi','Den Verbraucherpreisindex bitte als Index eintragen, z. B. 123,0.');
 if(v.zins!=null&&(v.zins<.1||v.zins>15))fehler('zins','Den Zinssatz bitte in Prozent eintragen, z. B. 3,5.');
 TXT.forEach(k=>$(k).setAttribute('aria-invalid',!!inv[k]));

 // Passt die Auswahl zu den Flächen? (§ 181 Abs. 3, 6 und 7)
 const fl=(v.wf||0)+(v.nf||0),gew=fl?(v.nf||0)/fl:null,passt=gew==null?a:gew<.2?'miet':gew>.8?'geschaeft':'gemischt';
 const NAME={miet:'Mietwohnhaus',gemischt:'Wohnen und Gewerbe gemischt',geschaeft:'Geschäftshaus'};
 const warn=!inv.wf&&!inv.nf&&v.wf!=null&&v.nf!=null&&passt!==a;$('warn').hidden=!warn;
 if(warn)$('warn').textContent=`Nach den Flächen sind ${de(gew*100)} % Gewerbe. Dafür passt „${NAME[passt]}“.`;
 const zinsG=zinssatz(a,gew||0);$('h-zins').textContent=`Leer lassen: gesetzlich ${de(zinsG,1)} %`;
 const punkte=MODS.reduce((n,m,i)=>n+($('m'+i).checked?m[1]:0),0);
 $('opt').textContent=`${punkte} von 20 Punkten`;
 $('ornd').textContent=v.jahr&&v.bau&&!inv.jahr&&!inv.bau&&!inv.abj?`Restnutzung ${nutzung(v.jahr,v.bau,punkte,v.abj,G).rnd} Jahre`:'';

 let erg=null,letzte=null;ist=!bad.length&&!miss.length;zeilen=[];
 if(ist){
  const n=k=>v[k]??0,e={...v,art:a,code:$('code').value,anteil:+$('anteil').value,punkte,vpi:amt??[basis,v.vpi]};
  for(const k of['mieteW','wohnungen','wf','platzW','mieteG','nf','platzG','frei'])e[k]=n(k);
  const o=letzte=ertragswert(e),s=o.s,x=(m,t)=>m?[t]:[],pl=e.platzW+e.platzG;
  zeilen=[
   ['Rohertrag',e.mieteW&&e.mieteG?`${eu(e.mieteW)} Wohnen, ${eu(e.mieteG)} Gewerbe`:'Jahresmiete, § 186',eu(o.roh)],
   ['Verwaltungskosten',[...x(e.wohnungen,`${fr(e.wohnungen)} × ${s.verwWohnung} €`),...x(e.platzW,`${fr(e.platzW)} Plätze × ${s.verwPlatz} €`),...x(e.mieteG,`3 % von ${eu(e.mieteG)}`)].join(', '),'− '+eu(o.verw)],
   ['Instandhaltung',[...x(e.wf,`${fr(e.wf)} m² × ${de(s.instM2,2)} €`),...x(e.nf,`${fr(e.nf)} m² × ${de(s.instM2,2)} €${o.anteil<100?` × ${o.anteil} %`:''}`),...x(pl,`${fr(pl)} Plätze × ${s.instPlatz} €`)].join(', '),'− '+eu(o.inst)],
   ['Mietausfallwagnis',[...x(e.mieteW,'2 % Wohnen'),...x(e.mieteG,'4 % Gewerbe')].join(', '),'− '+eu(o.ausfall)],
   ['Reinertrag','§ 185 Abs. 1',eu(o.rein),'t'],
   ['Bodenwertverzinsung',`${de(o.zins,Number.isInteger(o.zins*10)?1:2)} % von ${eu(o.bodenZ)}${v.zins!=null?', Gutachterausschuss':''}`,'− '+eu(o.verz)],
   ['Gebäudereinertrag',o.rein<o.verz?'Mindestens null':'§ 185 Abs. 2',eu(o.gre)],
   ['Vervielfältiger',`Anlage 21, ${fr(o.rnd)} Jahre Restnutzung, ${o.why}`,de(o.v,v.jahr>=2025?4:2)],
   ['Gebäudeertragswert','§ 185 Abs. 3',eu(o.geb),'t'],
   ['Bodenwert',`${fr(v.gf)} m² × ${fr(v.brw)} €/m²`,eu(o.boden)],
   ['Grundbesitzwert',o.geb?`${de(o.wert/o.roh,1)}-fache Jahresmiete`:'Mindestens der Bodenwert, § 184 Abs. 3',eu(o.wert),'e']];
  $('big').textContent=$('small').textContent=eu(o.wert);if(JSON.stringify(lies())!==demoJson)erg=o.wert;
  $('msg').textContent=JSON.stringify(lies())===demoJson?'Beispielwerte, bitte durch eigene ersetzen':'';
 }else{
  $('big').textContent=$('small').textContent='– €';
  $('msg').textContent=bad[0]||'Es fehlt noch: '+miss.join(', ');
 }
 ergebnis('e',erg);
 const jm=letzte?.roh,wfl=v.wf||0,nfl=v.nf||0;
 stand.e=erg==null?null:{titel:'Ertragswertverfahren',wert:erg,miete:jm,zeilen,teile:[['Gebäude',letzte.geb],['Boden',letzte.boden]],hinweis:'Anteile am Grundbesitzwert',
  eck:[['Art',{miet:'Mietwohnhaus',gemischt:'Wohnen und Gewerbe',geschaeft:'Geschäftshaus'}[a]],['Stichtag',String(v.jahr)],['Baujahr',String(v.bau)],['Restnutzung',`${letzte.rnd} von ${letzte.G} Jahren`],...(wfl?[['Wohnfläche',fr(wfl)+' m²'],['Wohnungen',fr(v.wohnungen)]]:[]),...(nfl?[['Nutzfläche',fr(nfl)+' m²']]:[]),['Jahresmiete',eu(jm)],['Miete je m² und Monat',de(jm/12/(wfl+nfl),2)+' €'],['Wert je m²',eu(erg/(wfl+nfl))],['Grundstück',fr(v.gf)+' m²'],['Bodenrichtwert',fr(v.brw)+' €/m²'],['Liegenschaftszins',fr(letzte.zins)+' %']]};
 $('copy').disabled=!ist;
 $('steps').replaceChildren(...(ist?zeilen:[['Noch unvollständig',$('msg').textContent,'']]).map(z=>{const r=document.createElement('tr');r.className=z[3]||'';const c=r.insertCell(),b=r.insertCell();c.append(z[0]);if(z[1]){const s=document.createElement('small');s.textContent=z[1];if(z[3]==='e')s.style.color='inherit';c.append(s)}b.textContent=z[2];return r}));
}

const merke=()=>schreib('e',lies());
const demo=a=>{setze(DEMO[a]);demoJson=JSON.stringify(lies())};
const rueck=x=>{vorher=x;$('clear').textContent=x?'Rückgängig':'Formular leeren'};
$('form').addEventListener('submit',e=>e.preventDefault());
$('form').addEventListener('input',e=>{
 if(e.target.name==='e-art'&&demoJson&&JSON.stringify({...lies(),art:JSON.parse(demoJson).art})===demoJson)demo(art());
 rueck(null);merke();zeige()});
$('demo').onclick=()=>{const alt=lies();demo(art());rueck(alt);merke();zeige()};
$('clear').onclick=()=>{if(vorher){setze(vorher);rueck(null)}else{const alt=lies();setze({art:art()});rueck(alt)}merke();zeige()};
$('copy').onclick=async()=>{if(!ist)return;const b=$('copy'),t=`Ertragswertverfahren (§§ 184–188 BewG), ${document.querySelector('input[name=e-art]:checked').nextSibling.textContent}, Stichtag ${$('jahr').value}\n\n`+zeilen.map(z=>`${z[0]}: ${z[2]}${z[1]?` (${z[1]})`:''}`).join('\n');
 try{await navigator.clipboard.writeText(t);b.textContent='Kopiert'}catch{b.textContent='Kopieren nicht möglich'}setTimeout(()=>b.textContent='Berechnung kopieren',2000)};
new IntersectionObserver(x=>{$('bar').hidden=x[0].isIntersecting||!document.getElementById('me').offsetParent}).observe($('big'));
const start=()=>{rueck(null);demo('miet');const s=hol('e');if(s||offen())setze(s||{art:'miet'});zeige()};
addEventListener('fallwechsel',start);start();
