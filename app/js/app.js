// Oberfläche: Formular, Bescheidprüfung, Einlesen von Scans
import {IDX,LETZTES_JAHR,RHK,gnd,gruppe,WA,WB,PARTS,MODS} from './tabellen.js';
import {wertzahl,nutzung,kosten,rechne} from './rechenkern.js';
import {ablesen} from './ablesen.js';
import {texte} from './scan.js';
import {lies,schreib,ergebnis,offen,stand} from './faelle.js';
import {bericht} from './bericht.js';
import {sichereDatei,dateiname} from './sichern.js';
import {pruefe} from './pruefung.js';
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
 $('vtext').textContent=son?'Es lässt sich eine ortsübliche Miete ermitteln (dann gilt für Geschäfts- und gemischt genutzte Grundstücke der Reiter Ertragswert)':'Es gibt einen Vergleichswert vom Gutachterausschuss oder Finanzamt (dann gilt das Vergleichswertverfahren)';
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
 ctl?.abort();$('lage').textContent='';B=lies('b')||{};unsicher=lies('u')||[];$('b-obj').value=m.obj??'';$('b-az').value=m.az??'';zeigB()};

/* ---------- Bescheidprüfung ---------- */
let B={},unsicher=[],ctl=null;
// Schlüssel, Beschriftung, Format (y Jahr/Code, n Zahl, e Euro, f Faktor)
const ABS=[['Gebäude',[['code','Gebäudeart','y'],['jahr','Jahr des Stichtags','y'],['bau','Jahr der Bezugsfertigkeit','y'],['gnd','Gesamtnutzungsdauer (Jahre)','n'],['alter','Alter am Stichtag (Jahre)','n'],['rndg','Gewöhnliche Restnutzungsdauer (Jahre)','n'],['rndm','Mindestens 30 % (Jahre)','n'],['rnd','Angesetzte Restnutzungsdauer (Jahre)','n']]],
['Ausstattung',[...PARTS.map((p,i)=>[`t${i}`,`${p[0]}, ${p[1]} %`,'t']),['rhk','Regelherstellungskosten je m²','e']]],
['Gebäudesachwert',[['wf','Wohnfläche (m²)','n'],['bgf','Brutto-Grundfläche (m²)','n'],['idx','Baupreisindex','n'],['hk','Durchschnittliche Herstellungskosten','e'],['reg','Regionalfaktor','f'],['hkr','Regionalisierte Herstellungskosten','e'],['f','Alterswertminderungsfaktor','f'],['geb','Gebäudesachwert','e'],['gar','Garage oder weitere Gebäude','e']]],
['Boden und Ergebnis',[['gf','Grundstücksfläche (m²)','n'],['brw','Bodenrichtwert (€/m²)','n'],['mz','Miteigentumsanteil, Zähler','n'],['mn','Miteigentumsanteil, Nenner','n'],['boden','Bodenwert (Anteil)','e'],['vor','Vorläufiger Sachwert','e'],['wz','Wertzahl oder Sachwertfaktor','f'],['wert','Grundbesitzwert','e']]]];
const KEYS=ABS.flatMap(a=>a[1].flatMap(z=>z[2]==='t'?[z[0]+'r',z[0]+'b']:[z[0]]));
const FAK=new Set(['reg','f','wz','code']);


$('zeilen').innerHTML=ABS.map(a=>`<section><h2>${a[0]}</h2>${a[1].map(([k,l,f])=>`<div class="z" id="z-${k}"><label for="b-${f==='t'?k+'r':k}">${l}</label><span class="st"></span><div class="in"><input type="text" inputmode="decimal" id="b-${f==='t'?k+'r':k}">${f==='t'?`<input type="text" inputmode="decimal" id="b-${k}b" aria-label="${l}, Betrag">`:''}</div><span class="so"></span><span class="tx"></span></div>`).join('')}</section>`).join('');
PARTS.forEach((p,i)=>{$(`b-t${i}r`).placeholder='€/m²';$(`b-t${i}b`).placeholder='Betrag €'});
const zahlB=()=>{const b={};KEYS.forEach(k=>{const r=String(B[k]??'').trim();b[k]=k==='code'?(r.replace(',','.')||null):num(r,FAK.has(k))});return b};
const fmt=(x,e)=>typeof x==='string'?x:e==='e'?de(x,Math.abs(x)<2000&&x%1?2:0)+' €':e==='f'?de(x,3):fr(x);
const RANG={ab:3,hi:2,ok:1},WORT={ab:'Abweichung',hi:'Nachfragen',ok:'Stimmt'};let berText='',ber=null;
function pruefB(){
 const b=zahlB(),{o,ges}=pruefe(b),z={ab:0,hi:0,ok:0},L=[],Z=[];
 KEYS.forEach(k=>$('b-'+k).setAttribute('aria-invalid',Number.isNaN(b[k])));
 ABS.forEach(a=>a[1].forEach(([k,l,f])=>{const e=$('z-'+k),c=(f==='t'?[k+'r',k+'b']:[k]).map(x=>[x,o[x]]).filter(x=>x[1]).sort((x,y)=>RANG[y[1].st]-RANG[x[1].st])[0]?.[1];
  const da=(f==='t'?[k+'r',k+'b']:[k]).some(x=>b[x]!=null),un=(f==='t'?[k+'r',k+'b']:[k]).some(x=>unsicher.includes(x));
  e.className='z '+(c?.st||'');const q=x=>e.querySelector(x);q('.st').textContent=c?WORT[c.st]:da?'':'Fehlt';
  const so=c&&c.st!=='ok'&&c.soll!=null?'Erwartet: '+fmt(c.soll,c.ein):'';q('.so').textContent=so;q('.tx').textContent=[un?'Schlecht lesbar, bitte vergleichen.':'',c?.txt||''].filter(Boolean).join(' ');
  const wieB=(f==='t'?[k+'r',k+'b']:[k]).map(x=>B[x]).filter(Boolean).join(' / ');if(da)Z.push({z:[l+(un?' (schlecht lesbar)':''),wieB,c?.soll!=null&&c.st!=='ok'?fmt(c.soll,c.ein):'',c?WORT[c.st]:'Eingangswert'],art:c?.st,txt:c?.txt||''});
  if(c){z[c.st]++;if(c.st!=='ok')L.push(`${WORT[c.st]}: ${l}. Bescheid: ${(f==='t'?[k+'r',k+'b']:[k]).map(x=>B[x]).filter(Boolean).join(' / ')}. ${so}${so?'. ':''}${c.txt}`)}}));
 const n=z.ab+z.hi+z.ok,leer=!KEYS.some(k=>b[k]!=null);
 $('urteil').textContent=leer?'Noch kein Bescheid':z.ab?`${z.ab} ${z.ab===1?'Abweichung':'Abweichungen'}`:n?(ges?'Keine Abweichung':'Bisher stimmt alles'):'Zu wenig Angaben';
 $('utext').textContent=leer?'Lies die Berechnungsseiten ein oder tippe die Zahlen unten ein.':`${n} Zeilen geprüft, ${z.ok} stimmen${z.hi?`, bei ${z.hi} lohnt sich eine Nachfrage`:''}.${b.wert==null||!ges?' Die Prüfung ist noch unvollständig, es fehlen Angaben bis zum Endwert.':''}`;
 $('gtext').textContent=!ges?'Dafür fehlen noch Angaben, etwa zu Bodenwert, Wertzahl oder Endwert. Meist stehen sie auf der nächsten Seite.':ges.ok?`Nachgerechnet ergeben sich ${eu(ges.soll)}. Das passt zum Bescheid, kleine Unterschiede kommen vom Runden.`:`Nachgerechnet ergeben sich ${eu(ges.soll)}. Der Bescheid liegt ${eu(Math.abs(ges.diff))} ${ges.diff>0?'darüber':'darunter'}.`;
 $('wfhin').textContent=b.bgf&&/^4\./.test(b.code||'')?`Aus der Brutto-Grundfläche folgen rund ${fr(Math.round(b.bgf/1.55*10)/10)} m² Wohnfläche. Vergleiche das mit deinen Unterlagen.`:'Prüfe die Brutto-Grundfläche anhand der Baupläne.';
 ber={Z,ges,leer};stand.b=leer?null:{urteil:$('urteil').textContent,text:$('utext').textContent,gesamt:$('gtext').textContent,auf:Z.filter(z=>z.art==='ab'||z.art==='hi')};ergebnis('b',leer?null:{wert:b.wert??null,soll:ges?.soll??null,ab:z.ab,hi:z.hi});
 berText=`Prüfbericht Sachwertverfahren (§§ 189–191 BewG)\n${$('urteil').textContent}. ${$('utext').textContent}\n${$('gtext').textContent}\n\n${L.join('\n')}`;
 $('ueber').disabled=!(b.code&&RHK[b.code]);$('bcopy').disabled=$('bpdf').disabled=leer}
function zeigB(){KEYS.forEach(k=>$('b-'+k).value=B[k]??'');pruefB()}
const saveB=()=>{schreib('b',KEYS.some(k=>B[k])?B:null);schreib('u',unsicher)};
for(const i of['b-obj','b-az'])$(i).oninput=()=>schreib('m',{obj:$('b-obj').value,az:$('b-az').value});
$('zeilen').addEventListener('input',e=>{const k=e.target.id.slice(2);B[k]=e.target.value;unsicher=unsicher.filter(x=>x!==k);saveB();pruefB()});
$('bleer').onclick=()=>{B={};unsicher=[];$('lage').textContent='';saveB();zeigB()};
$('bdemo').onclick=()=>{unsicher=[];B={code:'4.1',jahr:'2024',bau:'1978',gnd:'80',alter:'46',rndg:'34',rndm:'24',rnd:'34',rhk:'767',wf:'70',bgf:'109',idx:'183,3',hk:'153.241',reg:'1,000',hkr:'153.241',f:'0,425',geb:'65.127',gf:'900',brw:'300',mz:'140',mn:'1.000',boden:'37.800',vor:'102.927',wz:'1,500',wert:'154.391'};
 [720,825,825,720,720,720,825,825,650].forEach((r,i)=>{B[`t${i}r`]=de(r);B[`t${i}b`]=de(Math.round(r*PARTS[i][1]/100))});B.rhk=de(PARTS.reduce((s,_,i)=>s+ +B[`t${i}b`],0));
 const h=Math.round(num(B.rhk)*109*1.833);B.hk=B.hkr=de(h);const g=Math.round(h*.425);B.geb=de(g);B.vor=de(g+37800);const w=wertzahl(g+37800,300);B.wz=de(w,3);B.wert=de(Math.round((g+37800)*w));
 $('lage').textContent='Erfundenes Beispiel mit einem eingebauten Fehler beim Baupreisindex';zeigB()};
const einzeln=x=>x.textContent.replace(/\s+/g,' ').trim();
$('bpdf').onclick=async()=>{const b=$('bpdf'),L=$('md').hidden?$('blage'):$('dlage'),o=offen(),az=$('b-az').value.trim(),{Z,ges}=ber,auf=Z.filter(z=>z.art==='ab'||z.art==='hi');b.disabled=true;L.textContent='';
 try{const pdf=await bericht({titel:'Prüfbericht zum Grundbesitzwert',unter:'Rechnerische Prüfung einer Feststellung im Sachwertverfahren, §§ 189 bis 191 BewG',
  kopf:[['Objekt',$('b-obj').value.trim()||(o?`${o.p.name}, ${o.e.name}`:'')],['Aktenzeichen',az],['Stichtag',B.jahr||''],['Erstellt am',new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})]].filter(k=>k[1]),
  ergebnis:$('urteil').textContent,texte:[$('utext').textContent,$('gtext').textContent],
  abschnitte:[...(auf.length?[{titel:'Auffällige Angaben',tabelle:{breiten:[27,16,17,40],kopf:['Angabe','Bescheid','Erwartet','Erläuterung'],rechts:[1,2],zeilen:auf.map(z=>({z:[z.z[0],z.z[1],z.z[2],`${z.z[3]}: ${z.txt}`],art:z.art}))}}]:[]),
   ...(ges?[{titel:'Rechenweg nach Gesetz',text:'Gerechnet mit den Eingangsgrößen aus dem Bescheid und den amtlichen Tabellen. Eurobeträge sind in jedem Schritt auf volle Euro abgerundet.',tabelle:{breiten:[32,48,20],kopf:['Schritt','Grundlage','Ergebnis'],rechts:[2],zeilen:ges.weg.map((w,i,a)=>({z:[w[0],w[1],fmt(w[2],w[3])],art:i===a.length-1?'fett':''}))}}]:[]),
   {titel:'Alle erfassten Angaben',tabelle:{breiten:[46,20,17,17],kopf:['Angabe','Bescheid','Erwartet','Prüfung'],rechts:[1,2],zeilen:Z.map(z=>({z:z.z,art:z.art}))}},
   {titel:'Von Hand zu prüfen',liste:[...document.querySelectorAll('#mb li')].map(einzeln)},
   {titel:'Hinweise',liste:[einzeln($('frist')),'Quellen: Bewertungsgesetz mit Anlagen 22, 24 und 25 (gesetze-im-internet.de), Baupreisindizes laut BMF-Schreiben.','Die Zahlen wurden von Hand oder per Texterkennung übernommen. Vor der Verwendung mit dem Bescheid vergleichen.']}],
  fuss:['Prüfbericht zum Grundbesitzwert',az].filter(Boolean).join(', ')});
  L.textContent=await sichereDatei(dateiname('Prüfbericht',$('b-obj').value.trim()||o?.e.name,az)+'.pdf',pdf,'application/pdf')||''}
 catch(x){console.warn(x);L.textContent='Der Bericht ließ sich nicht speichern.'}finally{b.disabled=ber.leer}};
$('bcopy').onclick=async()=>{const b=$('bcopy');try{await navigator.clipboard.writeText(berText);b.textContent='Kopiert'}catch{b.textContent='Kopieren nicht möglich'}setTimeout(()=>b.textContent='Als Text kopieren',2000)};
$('ueber').onclick=()=>{const b=zahlB(),c=b.code,t=c[0]==='4'?'etw':+c[0]>4?'son':c[0]==='2'?'dhh':c[0]==='3'?'rmh':c.length>4?'zfh':'efh',T=x=>x==null||Number.isNaN(x)?'':String(x).replace('.',',');
 const s={...base,typ:t,jahr:T(b.jahr),bau:T(b.bau),gf:T(b.gf),brw:T(b.brw),mz:T(b.mz),mn:T(b.mn),reg:b.reg===1?'':T(b.reg),st:PARTS.map((_,i)=>RHK[c].indexOf(b[`t${i}r`])+1||3)};
 if(t==='etw'){s.wart=c;s.wf=T(b.wf??(b.bgf?Math.round(b.bgf/1.55*1000)/1000:null))}else s.bgf=T(b.bgf);
 if(t==='son')s.sart=c;else if(t!=='etw'){const x=+c[2];s.kel=x<2?'1':'0';s.ges=String(x%2);s.dach=c[3]}
 vorher=read();fill(s);$('clear').textContent='Rückgängig';sicht('r');location.hash='rechner';scrollTo(0,0)};
const SICHT={p:'faelle',d:'einheit',v:'vergleichswert',r:'rechner',e:'ertragswert',b:'bescheid',x:'erbschaft'};
function sicht(v){for(const k in SICHT){$('h'+k).hidden=$('m'+k).hidden=k!==v;$('v-'+k)?.setAttribute('aria-pressed',k===v||k==='p'&&(v==='d'||v==='x'))}
 if(v!=='r')$('bar').hidden=true;if(v!=='e')$('e-bar').hidden=true;if(v!=='v')$('g-bar').hidden=true}
const route=()=>sicht(Object.keys(SICHT).find(k=>'#'+SICHT[k]===location.hash)||'r');
for(const k in SICHT)if($('v-'+k))$('v-'+k).onclick=()=>{location.hash=SICHT[k];sicht(k)};
addEventListener('hashchange',route);

/* Scan einlesen */
const druck=(k,x)=>['code','jahr','bau'].includes(k)?String(x):x.toLocaleString('de-DE',{maximumFractionDigits:4,minimumFractionDigits:FAK.has(k)?3:0});
$('datei').onchange=async e=>{const files=[...e.target.files];e.target.value='';if(!files.length)return;const L=$('lage');
 ctl=new AbortController();const my=ctl;$('stop').hidden=false;$('datei').disabled=true;
 try{const{werte,unsicher:u,verfahren}=ablesen(await texte(files,my.signal,t=>{if(!my.signal.aborted)L.textContent=t})),k=KEYS.filter(k=>k in werte);
  if(verfahren==='ertragswert'||verfahren==='vergleichswert')L.textContent=`Das ist ein ${verfahren==='ertragswert'?'Ertragswert':'Vergleichswert'}verfahren. Hier lässt sich bisher nur das Sachwertverfahren prüfen, im Reiter „${verfahren==='ertragswert'?'Ertragswert':'Vergleichswert'}“ kannst du es selbst nachrechnen.`;
  else if(!k.length)L.textContent='Es waren keine passenden Zahlen zu erkennen. Versuche ein schärferes, gerade aufgenommenes Foto der Berechnungsseite.';
  else{B=Object.fromEntries(k.map(k=>[k,druck(k,werte[k])]));unsicher=u;saveB();zeigB();L.textContent=`${k.length} Zahlen abgelesen. Bitte mit dem Papier vergleichen, auch ein Lesefehler sieht wie eine Abweichung aus.`}
 }catch(x){console.warn(x);L.textContent=my.signal.aborted?'Abgebrochen':'Diese Datei lässt sich nicht lesen. Nimm JPG, PNG oder PDF.'}
 finally{$('stop').hidden=true;$('datei').disabled=false}};
$('stop').onclick=()=>{ctl?.abort();$('lage').textContent='Abgebrochen'};
addEventListener('fallwechsel',start);route();start();
