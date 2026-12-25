// Bescheid und eigene Angaben vergleichen: Was macht jede Abweichung in Euro aus? Reine Funktion, ohne Oberfläche
import {IDX,RHK,gnd,WA,WB,PARTS,gruppe} from './tabellen.js';
import {ab,nutzung,wertzahl} from './rechenkern.js';

export const FEHLT={code:'Gebäudeart',jahr:'Jahr des Stichtags',bau:'Baujahr',bgf:'Wohnfläche oder Brutto-Grundfläche',rhk:'Kosten je m² oder alle neun Bauteile',gf:'Grundstücksfläche',brw:'Bodenrichtwert'};
const tab=c=>gruppe(c)||c==='5.1'?WB:WA,nah=(a,b,t=1e-9)=>Math.abs(a-b)<=t;

function rechnung(x){
 const N=nutzung(x.jahr,x.bau,x.punkte,null,gnd(x.code)),rnd=x.rnd??N.rnd,f=Math.floor(rnd*1000/N.G+1e-9)/1000;
 const geb=ab(ab(x.rhk*x.bgf*x.idx/100)*x.reg*f),vor=geb+x.gar+ab(x.gf*x.brw*x.mea);
 return{rnd,vor,wert:ab(vor*(x.wz??wertzahl(vor,x.brw,tab(x.code))))}}

/* b: Zahlen wie im Bescheid gedruckt (Schlüssel wie in pruefung.js), fehlende null.
   c: eigene Angaben, null heißt keine eigene Angabe: code, bau, wf, bgf, gf, brw, mz, mn, reg, wz, punkte (Modernisierung), st [Stufe je Bauteil]
   Liefert fehlt (Liste der Schlüssel) oder ref (Wert laut Bescheid), neu, zeilen [{k, effekt}], gleich [k], ohne [k] (nicht berechenbar) */
export function abgleich(b,c){
 const h=k=>b[k]!=null&&!Number.isNaN(b[k])&&b[k]!==0,code=RHK[b.code]?b.code:null,woh=/^4\./.test(code||'');
 const stufen=code?PARTS.map((_,i)=>h(`t${i}r`)?RHK[code].indexOf(b[`t${i}r`])+1||null:null):[],alle=stufen.length&&stufen.every(Boolean);
 const bgf=h('bgf')?b.bgf:h('wf')&&woh?b.wf*1.55:null,rhk=h('rhk')?b.rhk:alle?PARTS.reduce((s,p,i)=>s+p[1]*RHK[code][stufen[i]-1],0)/100:null;
 const amt=code?IDX[b.jahr]?.[gruppe(code)]:null,idx=h('idx')?b.idx:amt;
 const fehlt=Object.keys(FEHLT).filter(k=>k==='code'?!code:k==='bgf'?!bgf:k==='rhk'?!rhk:!h(k)||k==='jahr'&&b.jahr<2023);if(!idx&&!fehlt.length)fehlt.push('jahr');
 if(fehlt.length)return{fehlt};
 const x={code,jahr:b.jahr,bau:b.bau,punkte:0,rnd:null,bgf,rhk,idx,reg:h('reg')?b.reg:1,gf:b.gf,brw:b.brw,mea:h('mz')&&h('mn')?b.mz/b.mn:1,gar:h('gar')?b.gar:0,wz:null};
 // Modernisierung steckt im Bescheid nur in der Restnutzungsdauer. Lässt sie sich nicht erklären, bleibt sie fest
 if(h('rnd')){const p=[0,14,18].find(p=>nutzung(b.jahr,b.bau,p,null,gnd(code)).rnd===b.rnd);if(p==null)x.rnd=b.rnd;else x.punkte=p}
 if(h('wz')&&!nah(b.wz,wertzahl(h('vor')?b.vor:rechnung(x).vor,b.brw,tab(code)),.0015))x.wz=b.wz; // örtlicher Faktor
 const A=rechnung(x),P=[],gleich=[],ohne=[],da=k=>c[k]!=null&&!Number.isNaN(c[k]);
 const nimm=(k,istGleich,f)=>istGleich?gleich.push(k):P.push([k,f]);
 if(da('code')&&RHK[c.code]){if(c.code===code)gleich.push('code');else if(!alle)ohne.push('code');
  else P.push(['code',y=>({...y,code:c.code,idx:gruppe(c.code)===gruppe(code)?y.idx:IDX[b.jahr]?.[gruppe(c.code)]??y.idx,rhk:y.rhk+PARTS.reduce((s,p,i)=>s+p[1]*(RHK[c.code][stufen[i]-1]-RHK[code][stufen[i]-1]),0)/100})])}
 if(da('bau')){if(x.rnd!=null&&c.bau!==b.bau&&!da('punkte'))ohne.push('bau');else nimm('bau',c.bau===b.bau,y=>({...y,bau:c.bau}))}
 if(da('punkte'))nimm('rnd',x.rnd==null&&nutzung(b.jahr,b.bau,c.punkte,null,gnd(code)).rnd===A.rnd,y=>({...y,rnd:null,punkte:c.punkte}));
 // Finanzämter runden die Brutto-Grundfläche teils auf volle m²
 if(woh?da('wf'):da('bgf')){const n=woh?c.wf*1.55:c.bgf;nimm(woh?'wf':'bgf',woh&&h('wf')?nah(c.wf,b.wf):nah(n,bgf,woh?.8:1e-9),y=>({...y,bgf:n}))}
 PARTS.forEach((p,i)=>{const s=c.st?.[i];if(!s)return;const k='t'+i;if(!stufen[i])ohne.push(k);
  else nimm(k,s===stufen[i],y=>({...y,rhk:y.rhk+p[1]*(RHK[y.code][s-1]-RHK[y.code][stufen[i]-1])/100}))});
 for(const k of['reg','gf','brw'])if(da(k))nimm(k,nah(c[k],x[k]),y=>({...y,[k]:c[k]}));
 if(da('mz')&&da('mn'))nimm('mz',nah(c.mz/c.mn,x.mea),y=>({...y,mea:c.mz/c.mn}));
 if(da('wz'))nimm('wz',nah(c.wz,x.wz??(h('wz')?b.wz:NaN)),y=>({...y,wz:c.wz}));
 if(amt&&!nah(idx,amt,.05))P.push(['idx',y=>({...y,idx:gruppe(y.code)===gruppe(code)?amt:y.idx})]);
 const zeilen=P.map(([k,f])=>({k,effekt:rechnung(f(x)).wert-A.wert}));
 const alles=rechnung(P.reduce((y,[,f])=>f(y),x)),ref=h('wert')?b.wert:A.wert;
 // rest: was der gedruckte Endwert von der eigenen Rechnung mit denselben Angaben abweicht. Rundung bleibt außen vor
 const rest=ref-A.wert,rund=Math.abs(rest)<=Math.max(50,A.wert*.002);
 return{ref,neu:P.length?alles.wert+(rund?rest:0):rund?ref:A.wert,rest:rund?0:rest,zeilen,gleich,ohne}}
