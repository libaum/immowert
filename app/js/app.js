// Oberfläche: Formular, Bescheidprüfung, Einlesen von Scans
import {IDX,LETZTES_JAHR,RHK,gnd,gruppe,WA,WB,PARTS,MODS} from './tabellen.js';
import {wertzahl,nutzung,kosten,rechne} from './rechenkern.js';
import {ablesen} from './ablesen.js';
import {texte} from './scan.js';
import {lies,schreib,ergebnis,offen,stand,titel,voll} from './faelle.js';
import {bericht} from './bericht.js';
import {sichereDatei,dateiname} from './sichern.js';
import {pruefe} from './pruefung.js';
import {abgleich,FEHLT} from './abgleich.js';
import {num,de,eu,eu2,fr} from './format.js';

const base={jahr:'2026',kel:'1',ges:'0',dach:'1',hf:'1',wart:'4.2',sart:'5.1'};
const DEMO={etw:{...base,typ:'etw',bau:'1995',wf:'95',gf:'800',brw:'450',mz:'125',mn:'1.000'},
haus:{...base,bau:'1985',bgf:'240',gf:'500',brw:'250',gart:'massiv',gm:'18'},
son:{...base,typ:'son',bau:'1990',bgf:'900',gf:'800',brw:'300'}};
const demo=t=>DEMO[t]||{...DEMO.haus,typ:t};
const $=i=>document.getElementById(i);
const TXT=['jahr','bau','wf','bgf','idx','reg','gm','gb','idxg','abj','gf','brw','mz','mn','wz'],SEL=['wart','hf','kel','ges','dach','sart','gart'];
const seg=(n,sel,x)=>`<div class="seg">${[1,2,3,4,5].map(k=>`<label><input type="radio" name="${n}" id="${n}-${k}" value="${k}" aria-label="Stufe ${k}"${k===sel?' checked':''}><b>${k}</b></label>`).join('')}</div>`;
$('one').innerHTML=seg('one',3);
$('parts').innerHTML=`<fieldset class="all"><legend>Alle Bauteile auf einmal</legend>${seg('all',0)}</fieldset>`+PARTS.map((p,i)=>`<fieldset><legend>${p[0]} <span>${p[1]} %</span></legend>${seg('s'+i,3)}<small class="hint" id="d${i}"></small></fieldset>`).join('');
$('mods').innerHTML=MODS.map((m,i)=>`<label class="c"><input type="checkbox" id="m${i}"><span>${m[0]}, ${m[1]} Punkte</span></label>`).join('');

const stufe=i=>+document.querySelector(`input[name=s${i}]:checked`).value;
const setS=(i,v)=>{const x=$(`s${i}-${v}`);if(x)x.checked=true};
const one=()=>+document.querySelector('input[name=one]:checked').value,typ=()=>document.querySelector('input[name=typ]:checked').value;
function read(){const s={typ:typ(),one:one(),vgl:$('vgl').checked,abr:$('abr').checked,st:PARTS.map((_,i)=>stufe(i)),mod:MODS.map((_,i)=>$('m'+i).checked)};[...TXT,...SEL].forEach(k=>s[k]=$(k).value);return s}
function write(s){TXT.forEach(k=>$(k).value=s[k]??'');SEL.forEach(k=>{$(k).value=s[k]??'';if($(k).selectedIndex<0)$(k).selectedIndex=0});($('t-'+s.typ)||$('t-etw')).checked=true;($('one-'+s.one)||$('one-3')).checked=true;$('vgl').checked=!!s.vgl;$('abr').checked=!!s.abr;PARTS.forEach((_,i)=>setS(i,s.st?.[i]||3));MODS.forEach((_,i)=>$('m'+i).checked=!!s.mod?.[i])}
function art(){const t=typ(),wh=t==='etw'&&$('wart').value==='h';
 if(t==='son')return $('sart').value;if(t==='etw'&&!wh)return $('wart').value;
 const f=wh?$('hf').value:{efh:'1',zfh:'1z',dhh:'2',rmh:'3'}[t];
 return f[0]+'.'+((+$('kel').value?0:2)+ +$('ges').value)+$('dach').value+(f[1]?'1':'')}

let zeilen=[],ist=false;
function show(){
 let erg=null,letzte=null;
 const T=typ(),code=art(),etw=T==='etw',son=T==='son',perWf=etw&&$('wart').value!=='h',haus=!son&&!perWf,teile=!son||code==='5.1',B=son,grp=gruppe(code),v={},bad=[],miss=[],gart=son?'':$('gart').value,G=gnd(code);let idxg=false;
 $('fwart').hidden=!etw;$('fhf').hidden=!(etw&&haus);$('fkel').hidden=$('fges').hidden=$('fdach').hidden=!haus;$('fsart').hidden=!son;
 $('fwf').hidden=!perWf;$('fbgf').hidden=perWf;$('std').hidden=!teile;$('std1').hidden=teile;$('garage').hidden=son;$('fgm').hidden=!gart;$('fgb').hidden=!gart||gart.startsWith('tief');
 $('fmea').hidden=!etw&&!son;$('hmea').textContent=etw?'Aus Grundbuch oder Teilungserklärung, z. B. 125 von 1.000':'Nur bei Teileigentum, sonst leer lassen';
 $('hgm').textContent=gart.startsWith('tief')?'Länge × Breite des Stellplatzes, wird mit 1,55 umgerechnet':'Brutto-Grundfläche';
 $('hbgf').textContent=etw?'Nur die Fläche dieser Einheit, Außenmaße':'Alle Geschosse samt Keller und nutzbarem Dachgeschoss, Außenmaße';
 $('harts').textContent=`Gebäudeart ${code} nach Anlage 24, Gesamtnutzungsdauer ${G} Jahre`;
 $('vtext').textContent=son?'Es lässt sich eine ortsübliche Miete ermitteln (dann gilt für Geschäfts- und gemischt genutzte Grundstücke das Ertragswertverfahren)':'Es gibt einen Vergleichswert vom Gutachterausschuss oder Finanzamt (dann gilt das Vergleichswertverfahren)';
 $('fabj').hidden=!$('abr').checked;$('wvgl').hidden=!$('vgl').checked;
 const off=k=>k==='idx'&&!(v.jahr>LETZTES_JAHR)||k==='abj'&&!$('abr').checked||k==='wf'&&!perWf||k==='bgf'&&perWf||k==='gm'&&!gart||k==='idxg'&&!idxg||k==='gb'&&(!gart||gart.startsWith('tief'))||(k==='mz'||k==='mn')&&!etw&&!son;
 TXT.forEach(k=>{v[k]=num($(k).value,'f' in $(k).dataset)});
 idxg=!!gart&&v.jahr>LETZTES_JAHR;$('fidxg').hidden=!idxg;
 const st=PARTS.map((p,i)=>{const n=stufe(i);$('d'+i).textContent=p[2][n-1];return n});
 const punkte=MODS.reduce((a,m,i)=>a+($('m'+i).checked?m[1]:0),0);
 TXT.forEach(k=>{if(off(k))v[k]=null});
 const amt=IDX[v.jahr]?.[grp];
 const selbst=v.jahr>LETZTES_JAHR;$('idx').hidden=!selbst;$('idxv').hidden=selbst;$('idxv').textContent=amt?fr(amt):'–';
 $('hidx').textContent=amt?`Automatisch: amtlicher Wert für ${v.jahr} (2010 = 100)`:selbst?`Für ${v.jahr} ist noch kein amtlicher Wert hinterlegt. Bitte aus dem BMF-Schreiben eintragen, zuletzt ${fr(IDX[LETZTES_JAHR][grp])}`:'Richtet sich nach dem Jahr des Stichtags';
 const need={jahr:'Jahr des Stichtags',bau:'Baujahr',gf:'Grundstücksfläche',brw:'Bodenrichtwert'};
 need[perWf?'wf':'bgf']=perWf?'Wohnfläche':'Brutto-Grundfläche';if(etw||v.mz!=null||v.mn!=null){need.mz='Miteigentumsanteil';need.mn='Nenner des Miteigentumsanteils'}
 if(gart)need.gm='Fläche der Garage';
 if($('abr').checked)need.abj='Jahr des Abbruchs';
 if(v.jahr>LETZTES_JAHR)need.idx='Baupreisindex';if(idxg)need.idxg='Baupreisindex der Garage';
 const inv={};
 TXT.forEach(k=>{if(off(k))return;
  if(Number.isNaN(v[k])||v[k]===0){inv[k]=1;bad.push('Bitte nur Zahlen über null eintragen.')}else if(need[k]&&v[k]==null)miss.push(need[k])});
 const jahrOk=x=>Number.isInteger(x)&&x>=1000&&x<=2100;
 for(const k of['jahr','bau','abj','gb'])if(v[k]!=null&&!inv[k]&&!jahrOk(v[k])){inv[k]=1;bad.push('Jahre bitte vierstellig eintragen.')}
 if(!inv.jahr&&v.jahr!=null&&v.jahr<2023){inv.jahr=1;bad.push('Vor 2023 galten andere Regeln. Dieses Formular rechnet erst ab Stichtagen im Jahr 2023.')}
 if(!inv.jahr&&!inv.bau&&v.jahr&&v.bau>v.jahr){inv.bau=1;bad.push('Das Baujahr liegt nach dem Stichtag.')}
 for(const k of['idx','idxg'])if(!inv[k]&&v[k]!=null&&v[k]<100){inv[k]=1;bad.push('Den Baupreisindex bitte als Index eintragen, z. B. 189,1 statt 1,891.')}
 if(!inv.mz&&!inv.mn&&v.mz&&v.mn&&v.mz>v.mn){inv.mz=1;bad.push('Der Miteigentumsanteil ist größer als 1.')}
 if($('abr').checked&&!inv.abj&&v.abj&&v.jahr&&v.abj<v.jahr){inv.abj=1;bad.push('Das Abbruchjahr liegt vor dem Stichtag.')}
 if(!inv.jahr&&!inv.gb&&v.gb&&v.jahr&&v.gb>v.jahr){inv.gb=1;bad.push('Das Baujahr der Garage liegt nach dem Stichtag.')}
 TXT.forEach(k=>$(k).setAttribute('aria-invalid',!!inv[k]));
 $('orhk').textContent=$('orhk1').textContent=eu2(teile?kosten(code,st):RHK[code][one()-1]);
 const okAge=!inv.jahr&&!inv.bau&&v.jahr&&v.bau&&!inv.abj,abj=$('abr').checked?v.abj:null;
 $('opt').textContent=`${punkte} von 20 Punkten`;
 $('ornd').textContent=okAge?`Restnutzung ${nutzung(v.jahr,v.bau,punkte,abj,G).rnd} Jahre`:'';
 ist=!bad.length&&!miss.length;zeilen=[];
 if(ist){
  const e={...v,code,teile,B,one:one(),gart,st,punkte,abj,idx:v.idx??amt,idx2:IDX[v.jahr]?.[1]??v.idxg,reg:v.reg??1,mz:v.mz??1,mn:v.mn??1},o=letzte=rechne(e);
  zeilen=[
   ['Brutto-Grundfläche',perWf?`${fr(v.wf)} m² Wohnfläche × 1,55`:'eigene Angabe',de(o.bgf,2)+' m²'],
   ['Herstellungskosten',`${de(o.rhk,2)} €/m² × Fläche × ${fr(e.idx)} ÷ 100`,eu(o.hk)],
   ['Regionalfaktor','§ 190 Abs. 5',fr(e.reg)],
   ['Alterswertfaktor',`${o.rnd} ÷ ${o.G} Jahre, ${o.why}`,de(o.f,3)],
   ['Gebäudesachwert','§ 190 Abs. 3',eu(o.geb),'t'],
   ...(gart?[['Garage oder Stellplatz',`${fr(o.gk)} €/m² × ${de(o.gbgf,2)} m² × ${fr(e.idx2)} ÷ 100 × ${fr(e.reg)} × ${de(o.gn.f,3)}`,eu(o.gar)]]:[]),
   ['Bodenwert',`${fr(v.gf)} m² × ${fr(v.brw)} €/m²${v.mz!=null?` × ${fr(v.mz)}/${fr(v.mn)}`:''}`,eu(o.boden)],
   ['Vorläufiger Sachwert','§ 189 Abs. 3',eu(o.vor),'t'],
   ['Wertzahl',v.wz!=null?'Gutachterausschuss':`Anlage 25, Tabelle ${B?'B':'A'}, interpoliert`,de(o.wz,3)],
   ['Grundbesitzwert',perWf?`${eu(o.wert/v.wf)} je m² Wohnfläche`:'',eu(o.wert),'e']];
  $('big').textContent=$('small').textContent=eu(o.wert);if(JSON.stringify(read())!==demoJson)erg=o.wert;
  $('msg').textContent=$('vgl').checked?'Nur Orientierung, ein anderes Verfahren geht vor':JSON.stringify(read())===demoJson?'Beispielwerte, bitte durch eigene ersetzen':'';
  $('hwz').textContent=v.wz!=null?`Aus Anlage 25 wären es ${de(wertzahl(o.vor,v.brw,B?WB:WA),3)}`:`Leer lassen: Anlage 25 ergibt ${de(o.wz,3)}`;
 }else{
  $('big').textContent=$('small').textContent='– €';
  $('msg').textContent=[...new Set(bad)][0]||'Es fehlt noch: '+miss.join(', ');
  $('hwz').textContent='Leer lassen, wenn keiner veröffentlicht ist';
 }
 ergebnis('s',erg);
 stand.s=erg==null?null:{titel:'Sachwertverfahren',wert:erg,zeilen,teile:[['Gebäude',letzte.geb+(letzte.gar||0)],['Boden',letzte.boden]],hinweis:`Anteile am vorläufigen Sachwert von ${eu(letzte.vor)}, vor der Wertzahl`,
  eck:[['Art',document.querySelector('input[name=typ]:checked').nextSibling.textContent],['Gebäudeart',code],['Stichtag',String(v.jahr)],['Baujahr',String(v.bau)],['Restnutzung',`${letzte.rnd} von ${letzte.G} Jahren`],perWf?['Wohnfläche',fr(v.wf)+' m²']:['Brutto-Grundfläche',fr(v.bgf)+' m²'],['Wert je m²',eu(erg/(perWf?v.wf:v.bgf))],['Grundstück',fr(v.gf)+' m²'],['Bodenrichtwert',fr(v.brw)+' €/m²'],...(v.mz!=null?[['Miteigentumsanteil',`${fr(v.mz)} von ${fr(v.mn)}`]]:[]),['Modernisierung',`${punkte} von 20 Punkten`]]};
 $('copy').disabled=!ist;$('copy').style.opacity=ist?1:.5;
 $('steps').replaceChildren(...(ist?zeilen:[['Noch unvollständig',$('msg').textContent,'']]).map(z=>{const r=document.createElement('tr');r.className=z[3]||'';const a=r.insertCell(),b=r.insertCell();a.append(z[0]);if(z[1]){const s=document.createElement('small');s.textContent=z[1];if(z[3]==='e')s.style.color='inherit';a.append(s)}b.textContent=z[2];return r}));
}
let demoJson='';write(demo('etw'));demoJson=JSON.stringify(read());
const save=()=>schreib('s',read());
$('form').addEventListener('submit',e=>e.preventDefault());
$('form').addEventListener('input',e=>{
 if(e.target.name==='typ'&&JSON.stringify({...read(),typ:JSON.parse(demoJson).typ})===demoJson){write(demo(typ()));demoJson=JSON.stringify(read())}
 if(e.target.name==='all')PARTS.forEach((_,i)=>setS(i,e.target.value));
 else if(/^s\d$/.test(e.target.name))document.querySelectorAll('[name=all]').forEach(x=>x.checked=false);
 save();show()});
let vorher=null;
const fill=s=>{write(s);document.querySelectorAll('[name=all]').forEach(x=>x.checked=false);save();show()};
$('clear').onclick=()=>{if(vorher){fill(vorher);vorher=null;$('clear').textContent='Formular leeren'}else{vorher=read();fill({typ:typ()});$('clear').textContent='Rückgängig'}};
$('form').addEventListener('input',()=>{vorher=null;$('clear').textContent='Formular leeren'});
$('demo').onclick=()=>{vorher=read();write(demo(typ()));demoJson=JSON.stringify(read());fill(demo(typ()));$('clear').textContent='Rückgängig'};
$('copy').onclick=async()=>{if(!ist)return;const b=$('copy'),t='Sachwertverfahren (§§ 189–191 BewG), '+document.querySelector('input[name=typ]:checked').nextSibling.textContent+', Gebäudeart '+art()+', Stichtag '+$('jahr').value+'\n\n'+zeilen.map(z=>`${z[0]}: ${z[2]}${z[1]?` (${z[1]})`:''}`).join('\n');
 try{await navigator.clipboard.writeText(t);b.textContent='Kopiert'}catch{b.textContent='Kopieren nicht möglich'}setTimeout(()=>b.textContent='Berechnung kopieren',2000)};
const seen=new IntersectionObserver(x=>{$('bar').hidden=x[0].isIntersecting||!$('mr').offsetParent});seen.observe($('big'));
// Formulare aus der offenen Einheit oder dem freien Bereich füllen. Neue Einheiten beginnen leer, freies Rechnen mit Beispielwerten.
const start=()=>{const m=lies('m')||{};vorher=null;$('clear').textContent='Formular leeren';document.querySelectorAll('[name=all]').forEach(x=>x.checked=false);
 write(lies('s')||(offen()?{typ:'etw'}:demo('etw')));show();
 ctl?.abort();$('lage').textContent='';B=lies('b')||{};C=lies('c')||{};unsicher=lies('u')||[];$('b-obj').value=m.obj??'';$('b-az').value=m.az??'';zeigB()};

/* ---------- Bescheidprüfung ---------- */
let B={},unsicher=[],ctl=null;
// Schlüssel, Beschriftung, Format (y Jahr/Code, n Zahl, e Euro, f Faktor, t Bauteil). Gruppen mit „v“ haben daneben eine eigene Angabe
const ABS=[['Bescheid',[['jahr','Jahr des Stichtags','y'],['wert','Grundbesitzwert','e']]],
['Angaben vergleichen',[['code','Gebäudeart','y'],['bau','Baujahr','y'],['rnd','Restnutzungsdauer (Jahre)','n'],['wf','Wohnfläche (m²)','n'],['bgf','Brutto-Grundfläche (m²)','n'],['gf','Grundstücksfläche (m²)','n'],['brw','Bodenrichtwert (€/m²)','n'],['mz','Miteigentumsanteil, Zähler','n'],['mn','Miteigentumsanteil, Nenner','n'],['reg','Regionalfaktor','f'],['wz','Wertzahl oder Sachwertfaktor','f']],'v'],
['Ausstattung',[...PARTS.map((p,i)=>[`t${i}`,`${p[0]}, ${p[1]} %`,'t']),['rhk','Kosten je m²','e']],'v'],
['Rechnung des Finanzamts',[['gnd','Gesamtnutzungsdauer (Jahre)','n'],['alter','Alter am Stichtag (Jahre)','n'],['rndg','Gewöhnliche Restnutzungsdauer (Jahre)','n'],['rndm','Mindestens 30 % (Jahre)','n'],['idx','Baupreisindex','n'],['hk','Durchschnittliche Herstellungskosten','e'],['hkr','Regionalisierte Herstellungskosten','e'],['f','Alterswertminderungsfaktor','f'],['geb','Gebäudesachwert','e'],['gar','Garage oder weitere Gebäude','e'],['boden','Bodenwert (Anteil)','e'],['vor','Vorläufiger Sachwert','e']],'z']];
const KEYS=ABS.flatMap(a=>a[1].flatMap(z=>z[2]==='t'?[z[0]+'r',z[0]+'b']:[z[0]]));
const FAK=new Set(['reg','f','wz','code']);
// Eigene Angaben, im Formular mit c-, gespeichert unter c: m Modernisierung, t0 bis t8 Stufe je Bauteil
const EIG=['code','bau','m','wf','bgf','gf','brw','mz','mn','reg','wz',...PARTS.map((_,i)=>'t'+i)];
const MODW=[['0','Unter 14 Punkte'],['14','14 bis 17 Punkte'],['18','Ab 18 Punkte']];
const eigFeld=(k,l,f)=>{const id=k==='rnd'?'m':k,wahl=k==='rnd'?MODW:f==='t'?[1,2,3,4,5].map(n=>[String(n),'Stufe '+n]):null;
 if(!EIG.includes(id))return'';
 return wahl?`<select id="c-${id}" aria-label="Eigene Angabe: ${k==='rnd'?'Modernisierung':l}"><option value=""></option>${wahl.map(w=>`<option value="${w[0]}">${w[1]}</option>`).join('')}</select>`:`<input type="text" inputmode="decimal" id="c-${id}" aria-label="Eigene Angabe: ${l}">`};
const zeileB=([k,l,f],v)=>`<div class="z${v?' vgl':''}" id="z-${k}"><label for="b-${f==='t'?k+'r':k}">${l}</label><span class="st"></span><div class="in"${v?' data-l="Bescheid"':''}><input type="text" inputmode="decimal" id="b-${f==='t'?k+'r':k}">${f==='t'?`<input type="text" inputmode="decimal" id="b-${k}b" aria-label="${l}, Betrag">`:''}</div>${v?`<div class="ei" data-l="Deine Angabe">${eigFeld(k,l,f)}</div>`:''}<span class="so"></span><span class="tx"></span></div>`;
$('zeilen').innerHTML=ABS.filter(a=>a[2]!=='z').map(a=>`<section><h2>${a[0]}</h2>${a[2]?`<p class="sub">${a[0]==='Ausstattung'?'Je höher die Stufe, desto höher der Wert. Wähle, was am Stichtag eingebaut war.':'<span id="chin"></span>'}</p><div class="z vgl kopfz" aria-hidden="true"><span></span><b>Bescheid</b><b>Deine Angabe</b><b>Auswirkung</b></div>`:''}${a[1].map(z=>zeileB(z,!!a[2])).join('')}</section>`).join('');
$('einzeln').innerHTML=ABS.find(a=>a[2]==='z')[1].map(z=>zeileB(z)).join('');
PARTS.forEach((p,i)=>{$(`b-t${i}r`).placeholder='€/m²';$(`b-t${i}b`).placeholder='Betrag €'});
const zahlB=()=>{const b={};KEYS.forEach(k=>{const r=String(B[k]??'').trim();b[k]=k==='code'?(r.replace(',','.')||null):num(r,FAK.has(k))});return b};
const fmt=(x,e)=>typeof x==='string'?x:e==='e'?de(x,Math.abs(x)<2000&&x%1?2:0)+' €':e==='f'?de(x,3):fr(x);
const RANG={ab:3,hi:2,ok:1},WORT={ab:'Abweichung',hi:'Nachfragen',ok:'Stimmt'};let berText='',ber=null;
/** Eigene Angaben: was hier steht, sonst was die Sachwertberechnung unter „Bewerten“ enthält. aus: Werte von dort, hin: Hinweis dazu */
let C={};
function eigene(b){
 const c={st:PARTS.map((_,i)=>+C['t'+i]||null),punkte:C.m?+C.m:null},bad=[];
 for(const k of['code','bau','wf','bgf','gf','brw','mz','mn','reg','wz']){const r=String(C[k]??'').trim();c[k]=k==='code'?(r.replace(',','.')||null):num(r,FAK.has(k));if(Number.isNaN(c[k])||c[k]===0||k==='code'&&c[k]&&!RHK[c[k]]){bad.push(k);c[k]=null}}
 let aus=null,hin='Trag ein, was nach deinen Unterlagen anders ist. Leere Felder zählen wie im Bescheid.';
 if(stand.s){const r=read(),n=k=>$(k).closest('[hidden]:not(main)')?null:num($(k).value,FAK.has(k));
  if(b.jahr&&num(r.jahr)!==b.jahr)hin=`Unter „Bewerten“ steht der Stichtag ${r.jahr}, deshalb werden die Angaben von dort nicht übernommen.`;
  else{const p=MODS.reduce((a,m,i)=>a+(r.mod[i]?m[1]:0),0);
   aus={code:art(),punkte:p>=18?18:p>=14?14:0,st:r.typ==='son'&&art()!=='5.1'?PARTS.map(()=>null):r.st};for(const k of['bau','wf','bgf','gf','brw','mz','mn','reg','wz'])aus[k]=n(k);
   hin='Graue Werte kommen aus deiner Berechnung unter „Bewerten“. Du kannst sie hier überschreiben.';
   for(const k in aus)if(k!=='st')c[k]??=aus[k];c.st=c.st.map((x,i)=>x??aus.st[i])}}
 return{c,aus,hin,bad}}
function pruefB(){
 const b=zahlB(),{o,ges}=pruefe(b),z={ab:0,hi:0,ok:0},L=[],Z=[],{c,aus,hin,bad}=eigene(b),A=abgleich(b,c),woh=/^4\./.test(b.code||''),teil=k=>/^t\d$/.test(k);
 KEYS.forEach(k=>$('b-'+k).setAttribute('aria-invalid',Number.isNaN(b[k])));EIG.forEach(k=>$('c-'+k).setAttribute('aria-invalid',bad.includes(k)));
 $('chin').textContent=hin;$('c-wf').hidden=!!b.code&&!woh;$('c-bgf').hidden=woh;
 for(const k of EIG){const w=k==='m'?aus&&MODW.find(m=>+m[0]===aus.punkte)?.[1]:teil(k)?aus?.st[k[1]]&&'Stufe '+aus.st[k[1]]:aus?.[k]!=null?k==='code'?aus.code:k==='bau'?String(aus[k]):fr(aus[k]):'';
  if($('c-'+k).options)$('c-'+k).options[0].textContent=w||'Gleich';else $('c-'+k).placeholder=w||'';$('c-'+k).classList.toggle('vor',!C[k])}
 const eff=new Map((A.zeilen||[]).map(x=>[x.k,x.effekt])),wirkt=e=>e?`${e<0?'Senkt':'Erhöht'} den Wert um ${eu(Math.abs(e))}`:'Ändert den Wert nicht';
 const eigen=k=>k==='idx'?`amtlich ${fr(IDX[b.jahr][gruppe(b.code)])}`:k==='rnd'?MODW.find(m=>+m[0]===c.punkte)[1]:teil(k)?'Stufe '+c.st[k[1]]:k==='mz'?`${fr(c.mz)}/${fr(c.mn)}`:k==='code'?c.code:k==='bau'?String(c.bau):fr(c[k]);
 const steht=k=>teil(k)?'Stufe '+(RHK[b.code].indexOf(b[k+'r'])+1):k==='rnd'?(b.rnd!=null?`${fr(b.rnd)} Jahre`:'keine Angabe'):k==='mz'?(b.mz!=null&&b.mn!=null?`${fr(b.mz)}/${fr(b.mn)}`:'keine Angabe'):B[k]||(k==='wf'&&b.bgf?`rund ${fr(Math.round(b.bgf/1.55*10)/10)}`:'keine Angabe');
 const D=[];
 ABS.forEach(a=>a[1].forEach(([k,l,f])=>{const e=$('z-'+k),ks=f==='t'?[k+'r',k+'b']:[k],c1=ks.map(x=>[x,o[x]]).filter(x=>x[1]).sort((x,y)=>RANG[y[1].st]-RANG[x[1].st])[0]?.[1],vgl=a[2]==='v';
  const da=ks.some(x=>b[x]!=null),un=ks.some(x=>unsicher.includes(x)),n=eff.get(k),nl=k==='mz'?'Miteigentumsanteil':k==='rnd'?'Modernisierung':l.replace(/ \(.*|, \d+ %/,'');
  if(eff.has(k))D.push({k,l:nl,b:steht(k),c:eigen(k),e:n});
  e.className='z'+(vgl?' vgl':'')+' '+(c1?.st||'')+(eff.has(k)&&n?' an':'');const q=x=>e.querySelector(x);
  const rang=c1&&c1.st!=='ok'?WORT[c1.st]:'';
  q('.st').textContent=vgl?(eff.has(k)?wirkt(n):A.gleich?.includes(k)?'Gleich':A.ohne?.includes(k)?'Nicht berechenbar':rang):c1?WORT[c1.st]:da?'':'Fehlt';
  const so=c1&&c1.st!=='ok'&&c1.soll!=null?'Erwartet: '+fmt(c1.soll,c1.ein):'';q('.so').textContent=so;q('.tx').textContent=[un?'Schlecht lesbar, bitte vergleichen.':'',c1?.txt||'',teil(k)&&eff.has(k)?`Deine Stufe ${c.st[k[1]]}: ${PARTS[k[1]][2][c.st[k[1]]-1]}`:'',k==='rnd'?'Deine Angabe sind die Punkte für Modernisierung, wie unter „Bewerten“.':''].filter(Boolean).join(' · ');
  const wieB=ks.map(x=>B[x]).filter(Boolean).join(' / ');if(da)Z.push({z:[l+(un?' (schlecht lesbar)':''),wieB,so?fmt(c1.soll,c1.ein):'',c1?WORT[c1.st]:'Eingangswert'],art:c1?.st,txt:c1?.txt||''});
  if(c1){z[c1.st]++;if(c1.st!=='ok')L.push(`${WORT[c1.st]}: ${l}. Bescheid: ${wieB}. ${so}${so?'. ':''}${c1.txt}`)}}));
 D.sort((x,y)=>Math.abs(y.e)-Math.abs(x.e));
 const n=z.ab+z.hi+z.ok,leer=!KEYS.some(k=>b[k]!=null),mehr=A.fehlt?null:A.ref-A.neu,etwas=!A.fehlt&&(A.gleich.length||A.zeilen.length),liste=x=>new Intl.ListFormat('de').format(x);
 $('urteil').textContent=leer?'Noch kein Bescheid':A.fehlt?(z.ab?`${z.ab} ${z.ab===1?'Abweichung':'Abweichungen'}`:'Noch unvollständig'):mehr?`${eu(Math.abs(mehr))} zu ${mehr>0?'hoch':'niedrig'}`:etwas?'Keine Abweichung':'Jetzt deine Angaben';
 $('utext').textContent=leer?'Lies die Berechnungsseiten ein oder tippe die Zahlen unten ein. Danach vergleichst du sie mit deinen eigenen.':A.fehlt?`Aus dem Bescheid fehlt noch: ${liste(A.fehlt.map(k=>FEHLT[k]))}.`:[
  mehr?`Mit ${D.some(x=>x.k!=='idx')?'deinen Angaben':D.length?'dem amtlichen Baupreisindex':'den Angaben im Bescheid'} ergeben sich ${eu(A.neu)} statt ${eu(A.ref)}.`:etwas?`Es bleibt bei ${eu(A.ref)}.`:'Im Bescheid selbst ist nichts aufgefallen. Trag unten ein, was nach deinen Unterlagen anders ist.',
  A.rest?`Der Endwert im Bescheid passt nicht zu seinen eigenen Zahlen, das macht ${eu(Math.abs(A.rest))} aus.`:'',A.ohne.length?'Einige deiner Angaben lassen sich nicht berechnen, weil im Bescheid Werte dazu fehlen.':''].filter(Boolean).join(' ');
 const v=stand.v&&/^[1-4]\./.test(b.code||'')&&b.wert?stand.v.wert:null,dv=v!=null?b.wert-v:0;
 $('vhin').hidden=v==null;$('vhin').textContent=v==null?'':`Dein Vergleichswert liegt bei ${eu(v)}, das ${dv?`sind ${eu(Math.abs(dv))} ${dv>0?'weniger':'mehr'} als im Bescheid`:'entspricht dem Bescheid'}. Liegen passende Vergleichsdaten vor, haben sie Vorrang vor dem Sachwert (§ 182 BewG).`;
 $('achtung').hidden=!D.some(x=>x.e>0);
 const E=A.rest?[['Endwert passt nicht zur Rechnung',`${eu(A.ref)} gedruckt, ${eu(A.ref-A.rest)} nachgerechnet`,(A.rest>0?'− ':'+ ')+eu(Math.abs(A.rest))]]:[];
 $('abw').replaceChildren(...(D.length||E.length?E.concat(D.map(x=>[x.l,`${x.b} im Bescheid, ${x.k==='idx'?x.c:x.c+' bei dir'}`,x.e?(x.e>0?'+ ':'− ')+eu(Math.abs(x.e)):'0 €'])):[['Noch keine Abweichung','Hier erscheint, was sich auf den Wert auswirkt, das Größte zuerst.','']]).map(x=>{const r=document.createElement('tr'),p=r.insertCell(),q=r.insertCell(),s=document.createElement('small');s.textContent=x[1];p.append(x[0],s);q.textContent=x[2];return r}));
 $('abwsum').hidden=!(D.length&&!A.fehlt);$('abwsum').textContent=D.length&&!A.fehlt?`Alles zusammen: ${eu(A.neu)} statt ${eu(A.ref)}. ${D.length>1?'Die einzelnen Beträge ergeben nicht genau diese Differenz, weil sie sich gegenseitig beeinflussen.':''}`:'';
 $('rtext').textContent=leer?'':`${n} Zeilen nachgerechnet, ${z.ok} stimmen${z.ab?`, ${z.ab} ${z.ab===1?'weicht':'weichen'} ab`:''}${z.hi?`, bei ${z.hi} lohnt sich eine Nachfrage`:''}.`;if(z.ab)$('rechnung').open=true;
 $('gtext').textContent=!ges?'Für die ganze Rechnung fehlen noch Angaben, etwa zu Bodenwert, Wertzahl oder Endwert. Meist stehen sie auf der nächsten Seite.':ges.ok?`Mit den Angaben aus dem Bescheid ergeben sich ${eu(ges.soll)}. Das passt zum Bescheid, kleine Unterschiede kommen vom Runden.`:`Mit den Angaben aus dem Bescheid ergeben sich ${eu(ges.soll)}. Der Bescheid liegt ${eu(Math.abs(ges.diff))} ${ges.diff>0?'darüber':'darunter'}.`;
 ber={Z,ges,leer,D,A};const auf=Z.filter(z=>z.art==='ab'||z.art==='hi');
 stand.b=leer?null:{urteil:$('urteil').textContent,text:$('utext').textContent,gesamt:$('rtext').textContent,auf:[...D.map(x=>({z:[x.l,`${x.b}, ${x.k==='idx'?x.c:'eigene Angabe '+x.c}`,''],txt:wirkt(x.e)+'.'})),...auf.filter(a=>!D.some(x=>x.k==='idx'&&a.z[0].startsWith('Baupreisindex')))]};
 ergebnis('b',leer?null:{wert:b.wert??null,soll:ges?.soll??null,ab:z.ab,hi:z.hi,mehr});
 berText=`Prüfbericht Sachwertverfahren (§§ 189–191 BewG)\n${$('urteil').textContent}. ${$('utext').textContent}\n${D.map(x=>`\n${x.l}: ${x.b} im Bescheid, ${x.c}${x.k==='idx'?'':' eigene Angabe'}. ${wirkt(x.e)}.`).join('')}\n\n${$('rtext').textContent}\n${L.join('\n')}`;
 $('ueber').disabled=!(b.code&&RHK[b.code]);$('bcopy').disabled=$('bpdf').disabled=leer}
function zeigB(){KEYS.forEach(k=>$('b-'+k).value=B[k]??'');EIG.forEach(k=>$('c-'+k).value=C[k]??'');pruefB()}
const saveB=()=>{schreib('b',KEYS.some(k=>B[k])?B:null);schreib('u',unsicher);schreib('c',EIG.some(k=>C[k])?C:null)};
for(const i of['b-obj','b-az'])$(i).oninput=()=>schreib('m',{obj:$('b-obj').value,az:$('b-az').value});
for(const x of['zeilen','einzeln'])$(x).addEventListener('input',e=>{const k=e.target.id.slice(2);if(e.target.id[0]==='c')C[k]=e.target.value;else{B[k]=e.target.value;unsicher=unsicher.filter(x=>x!==k)}saveB();pruefB()});
$('bleer').onclick=()=>{B={};C={};unsicher=[];$('lage').textContent='';saveB();zeigB()};
$('bdemo').onclick=()=>{unsicher=[];B={code:'4.1',jahr:'2024',bau:'1978',gnd:'80',alter:'46',rndg:'34',rndm:'24',rnd:'34',rhk:'767',wf:'70',bgf:'109',idx:'177,9',hk:'153.241',reg:'1,000',hkr:'153.241',f:'0,425',geb:'65.127',gf:'900',brw:'300',mz:'140',mn:'1.000',boden:'37.800',vor:'102.927',wz:'1,500',wert:'154.391'};
 [720,825,825,720,720,720,825,825,650].forEach((r,i)=>{B[`t${i}r`]=de(r);B[`t${i}b`]=de(Math.round(r*PARTS[i][1]/100))});B.rhk=de(PARTS.reduce((s,_,i)=>s+ +B[`t${i}b`],0));
 const h=Math.round(num(B.rhk)*109*1.779);B.hk=B.hkr=de(h);const g=Math.round(h*.425);B.geb=de(g);B.vor=de(g+37800);const w=wertzahl(g+37800,300);B.wz=de(w,3);B.wert=de(Math.round((g+37800)*w));
 C={wf:'64',t2:'2',brw:'280'};$('lage').textContent='Erfundenes Beispiel mit drei Angaben, die von den eigenen Unterlagen abweichen';zeigB()};
const einzeln=x=>x.textContent.replace(/\s+/g,' ').trim();
$('bpdf').onclick=async()=>{const b=$('bpdf'),L=$('md').hidden?$('blage'):$('dlage'),o=offen(),az=$('b-az').value.trim(),{Z,ges,D,A}=ber,auf=Z.filter(z=>z.art==='ab'||z.art==='hi');b.disabled=true;L.textContent='';
 try{const pdf=await bericht({titel:'Prüfbericht zum Grundbesitzwert',unter:'Prüfung einer Feststellung im Sachwertverfahren, §§ 189 bis 191 BewG',
  kopf:[['Objekt',$('b-obj').value.trim()||(o?voll(o):'')],['Aktenzeichen',az],['Stichtag',B.jahr||''],['Erstellt am',new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})]].filter(k=>k[1]),
  ergebnis:$('urteil').textContent,texte:[$('utext').textContent,$('rtext').textContent,$('vhin').textContent].filter(Boolean),
  abschnitte:[...(D.length?[{titel:'Abweichungen von den eigenen Angaben',text:'Jede Zeile zeigt, wie sich der Grundbesitzwert ändert, wenn nur diese Angabe ersetzt wird. '+$('abwsum').textContent,tabelle:{breiten:[34,22,24,20],kopf:['Angabe','Bescheid','Eigene Angabe','Auswirkung'],rechts:[3],zeilen:D.map(x=>({z:[x.l,x.b,x.c,x.e?(x.e>0?'+ ':'− ')+eu(Math.abs(x.e)):'0 €']}))}}]:[]),...(auf.length?[{titel:'Auffällig in der Rechnung des Finanzamts',tabelle:{breiten:[27,16,17,40],kopf:['Angabe','Bescheid','Erwartet','Erläuterung'],rechts:[1,2],zeilen:auf.map(z=>({z:[z.z[0],z.z[1],z.z[2],`${z.z[3]}: ${z.txt}`],art:z.art}))}}]:[]),
   ...(ges?[{titel:'Rechenweg nach Gesetz',text:'Gerechnet mit den Eingangsgrößen aus dem Bescheid und den amtlichen Tabellen. Eurobeträge sind in jedem Schritt auf volle Euro abgerundet.',tabelle:{breiten:[32,48,20],kopf:['Schritt','Grundlage','Ergebnis'],rechts:[2],zeilen:ges.weg.map((w,i,a)=>({z:[w[0],w[1],fmt(w[2],w[3])],art:i===a.length-1?'fett':''}))}}]:[]),
   {titel:'Alle erfassten Angaben',tabelle:{breiten:[46,20,17,17],kopf:['Angabe','Bescheid','Erwartet','Prüfung'],rechts:[1,2],zeilen:Z.map(z=>({z:z.z,art:z.art}))}},
   {titel:'Von Hand zu prüfen',liste:[...document.querySelectorAll('#mb li')].map(einzeln)},
   {titel:'Hinweise',liste:[einzeln($('frist')),'Quellen: Bewertungsgesetz mit Anlagen 22, 24 und 25 (gesetze-im-internet.de), Baupreisindizes laut BMF-Schreiben.','Die Zahlen wurden von Hand oder per Texterkennung übernommen. Vor der Verwendung mit dem Bescheid vergleichen.']}],
  fuss:['Prüfbericht zum Grundbesitzwert',az].filter(Boolean).join(', ')});
  L.textContent=await sichereDatei(dateiname('Prüfbericht',$('b-obj').value.trim()||(o?titel(o.p,o.e):''),az)+'.pdf',pdf,'application/pdf')||''}
 catch(x){console.warn(x);L.textContent='Der Bericht ließ sich nicht speichern.'}finally{b.disabled=ber.leer}};
$('bcopy').onclick=async()=>{const b=$('bcopy');try{await navigator.clipboard.writeText(berText);b.textContent='Kopiert'}catch{b.textContent='Kopieren nicht möglich'}setTimeout(()=>b.textContent='Als Text kopieren',2000)};
$('ueber').onclick=()=>{const b=zahlB(),c=b.code,t=c[0]==='4'?'etw':+c[0]>4?'son':c[0]==='2'?'dhh':c[0]==='3'?'rmh':c.length>4?'zfh':'efh',T=x=>x==null||Number.isNaN(x)?'':String(x).replace('.',',');
 const s={...base,typ:t,jahr:T(b.jahr),bau:T(b.bau),gf:T(b.gf),brw:T(b.brw),mz:T(b.mz),mn:T(b.mn),reg:b.reg===1?'':T(b.reg),st:PARTS.map((_,i)=>RHK[c].indexOf(b[`t${i}r`])+1||3)};
 if(t==='etw'){s.wart=c;s.wf=T(b.wf??(b.bgf?Math.round(b.bgf/1.55*1000)/1000:null))}else s.bgf=T(b.bgf);
 if(t==='son')s.sart=c;else if(t!=='etw'){const x=+c[2];s.kel=x<2?'1':'0';s.ges=String(x%2);s.dach=c[3]}
 vorher=read();fill(s);$('clear').textContent='Rückgängig';sicht('r');location.hash='rechner';scrollTo(0,0)};
const SICHT={w:'bewerten',p:'faelle',d:'einheit',v:'vergleichswert',r:'rechner',e:'ertragswert',b:'bescheid',x:'projekt'};
function sicht(v){for(const k in SICHT){$('h'+k).hidden=$('m'+k).hidden=k!==v;$('v-'+k)?.setAttribute('aria-pressed',k===v||k==='p'&&(v==='d'||v==='x')||k==='w'&&['v','r','e'].includes(v))}
 if(v==='b')pruefB();if(v!=='r')$('bar').hidden=true;if(v!=='e')$('e-bar').hidden=true;if(v!=='v')$('g-bar').hidden=true}
// Erbschaft ist ein Reiter der Projektseite
const route=()=>sicht(location.hash==='#erbschaft'?'x':Object.keys(SICHT).find(k=>'#'+SICHT[k]===location.hash)||'w');
for(const k in SICHT)if($('v-'+k))$('v-'+k).onclick=()=>{location.hash=SICHT[k];sicht(k)};
addEventListener('hashchange',route);

/* Scan einlesen */
const druck=(k,x)=>['code','jahr','bau'].includes(k)?String(x):x.toLocaleString('de-DE',{maximumFractionDigits:4,minimumFractionDigits:FAK.has(k)?3:0});
$('datei').onchange=async e=>{const files=[...e.target.files];e.target.value='';if(!files.length)return;const L=$('lage');
 ctl=new AbortController();const my=ctl;$('stop').hidden=false;$('datei').disabled=true;
 try{const{werte,unsicher:u,verfahren}=ablesen(await texte(files,my.signal,t=>{if(!my.signal.aborted)L.textContent=t})),k=KEYS.filter(k=>k in werte);
  if(verfahren==='ertragswert'||verfahren==='vergleichswert')L.textContent=`Das ist ein ${verfahren==='ertragswert'?'Ertragswert':'Vergleichswert'}verfahren. Hier lässt sich bisher nur das Sachwertverfahren prüfen, unter „Bewerten“ kannst du es selbst nachrechnen.`;
  else if(!k.length)L.textContent='Es waren keine passenden Zahlen zu erkennen. Versuche ein schärferes, gerade aufgenommenes Foto der Berechnungsseite.';
  else{B=Object.fromEntries(k.map(k=>[k,druck(k,werte[k])]));unsicher=u;saveB();zeigB();L.textContent=`${k.length} Zahlen abgelesen. Bitte mit dem Papier vergleichen, auch ein Lesefehler sieht wie eine Abweichung aus.`}
 }catch(x){console.warn(x);L.textContent=my.signal.aborted?'Abgebrochen':'Diese Datei lässt sich nicht lesen. Nimm JPG, PNG oder PDF.'}
 finally{$('stop').hidden=true;$('datei').disabled=false}};
$('stop').onclick=()=>{ctl?.abort();$('lage').textContent='Abgebrochen'};
addEventListener('fallwechsel',start);route();start();
// Der Vergleichswert steht erst fest, wenn alle Formulare geladen sind
addEventListener('load',pruefB);
