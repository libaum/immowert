// Verschenken oder vererben: drei Wege im Vergleich. Reine Funktionen, rechnet mit erbschaftsteuer() und niessbrauch()
import {erbschaftsteuer} from './erbschaftsteuer.js';
import {niessbrauch} from './niessbrauch.js';

/* e: jahr, wert, nutzung (miete, heim, andere), wohnflaeche, verw (kind, enkel, geschwister, neffe, andere), zahl (Beschenkte zu gleichen Teilen),
   rest (weiteres Vermögen, das dieselben Personen später erben), ertrag, kosten (Jahr, ganzes Haus), geber [{alter, g}] ein oder zwei Eigentümer je zur Hälfte
   heim: Das Kind zieht nach dem Erbfall selbst ein (§ 13 Abs. 1 Nr. 4c), nur bei einem Kind und einem Eigentümer
   Liefert je Weg {jetzt, ab10, unter10} als Steuer aller Beteiligten und die Rechnungen für eine Person */
export function schenken(e){
 const G=e.geber.length,teil={jahr:e.jahr,verw:e.verw,anteil:100/e.zahl,flaeche:100,wohnflaeche:e.wohnflaeche,nutzung:e.nutzung==='heim'?'selbst':e.nutzung},wert=e.wert/G,rest=e.rest/G/e.zahl;
 const erbe=(w,vor=0)=>({...teil,anlass:'erbfall',wert:w,weiteres:rest,vor}),gabe=last=>({...teil,anlass:'schenkung',wert,last});
 const wege={erben:[],schenken:[],niess:[]},kapital=[];
 for(const g of e.geber){
  const a=erbe(wert);wege.erben.push({e:a,o:erbschaftsteuer(a),ab10:0,unter10:0});
  const n=niessbrauch({jahr:e.jahr,wert,ertrag:e.ertrag/G,kosten:e.kosten/G,dauer:'leben',personen:[g]});kapital.push(n);
  for(const[k,last]of[['schenken',0],['niess',n.kapital]]){const s=gabe(last),o=erbschaftsteuer(s);
   // Nach zehn Jahren zählt die Schenkung nicht mehr mit, davor wird sie dem Erbe zugerechnet (§ 14 ErbStG)
   wege[k].push({e:s,o,ab10:erbschaftsteuer(erbe(0)).steuer,unter10:erbschaftsteuer(erbe(0,Math.max(0,o.erwerb))).steuer})}}
 const summe=(k,f)=>wege[k].reduce((a,x)=>a+f(x),0)*e.zahl,aus={};
 for(const k in wege){const erst=summe(k,x=>x.o.steuer),erb=k==='erben';aus[k]={jetzt:erb?0:erst,ab10:erb?erst:summe(k,x=>x.ab10),unter10:erb?erst:summe(k,x=>x.unter10),wege:wege[k]};
  aus[k].summe10=aus[k].jetzt+aus[k].ab10;aus[k].summeUnter=aus[k].jetzt+aus[k].unter10}
 return{...aus,kapital}}
/** Günstigste Wege: alle mit der kleinsten Summe. f: summe10 oder summeUnter */
export const guenstig=(o,f)=>{const w=['erben','schenken','niess'],m=Math.min(...w.map(k=>o[k][f]));return w.filter(k=>o[k][f]===m)};
