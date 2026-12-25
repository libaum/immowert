// Kapitalwert von Nießbrauch und Wohnrecht, §§ 13 bis 16 BewG. Reine Funktionen.
// Neues Jahr: BMF-Schreiben in quellen/bmf/ ablegen, Zeile in vervielfaeltiger.json ergänzen, node tests/pruefe_tabellen.mjs
import V from './vervielfaeltiger.json' with {type:'json'};
export const TAFEL=V,LETZTE_TAFEL=Math.max(...Object.keys(V));

/** Anlage 9a: Vervielfältiger für n volle Jahre, 5,5 % Zinsen, Mittel aus vor- und nachschüssiger Zahlung */
export const zeitfaktor=n=>n>101?18.6:Math.round((1-1.055**-n)/.055*1.0275*1000)/1000;
/** Tabelle zu § 14 Abs. 1: g ist m oder w, alter das vollendete Lebensjahr */
export const lebensfaktor=(jahr,alter,g)=>TAFEL[jahr]?.[g][Math.min(100,alter)]??null;
/** § 14 Abs. 2: Endet das Recht durch Tod innerhalb dieser Jahre, wird nach der wirklichen Dauer berichtigt */
export const berichtigung=alter=>[[30,10],[50,9],[60,8],[65,7],[70,6],[75,5],[80,4],[85,3],[90,2]].find(x=>alter<=x[0])?.[1]??1;

/** e: {jahr, wert, ertrag, kosten, dauer: leben|zeit|beides, personen:[{alter,g}], ende: zuletzt|zuerst, jahre, faktor (eigener Lebensfaktor, wenn für das Jahr keine Tabelle vorliegt)} */
export function niessbrauch(e){
 const netto=Math.max(0,e.ertrag-(e.kosten||0)),grenze=e.wert/18.6,jahreswert=Math.min(netto,grenze);
 let person=null,leben=null,zeit=null;
 if(e.dauer!=='zeit'){if(e.faktor!=null)leben=e.faktor;else{const p=e.personen.map(p=>({...p,f:lebensfaktor(e.jahr,p.alter,p.g)}));person=p.reduce((a,b)=>(e.ende==='zuerst'?b.f<a.f:b.f>a.f)?b:a);leben=person.f}}
 if(e.dauer!=='leben')zeit=zeitfaktor(e.jahre);
 // § 13 Abs. 1 Satz 2: befristet und zusätzlich auf Lebenszeit, dann höchstens der Wert nach § 14
 const faktor=e.dauer==='beides'?Math.min(leben,zeit):leben??zeit,kapital=Math.round(jahreswert*faktor);
 return{netto,grenze,begrenzt:netto>grenze,jahreswert,person,leben,zeit,faktor,kapital,rest:Math.round(e.wert)-kapital}}
