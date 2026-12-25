// Vergleichswertverfahren nach § 183 BewG, Ländererlass vom 20.03.2023 Rz. 11 bis 14. Reine Funktionen, ohne Oberfläche
import {ab,auf} from './rechenkern.js';

/* e: art (preise, flaeche, miete), preise [Kaufpreise], menge (m² Wohnfläche oder Jahresmiete in €), faktor,
   koeff [Umrechnungskoeffizienten], zu, weg (feste Beträge in €), nurGeb (Faktor nur fürs Gebäude), gf, brw, anteil */
export function vergleichswert(e){
 const o={};
 // Rz. 12: Durchschnitt der Vergleichspreise. Rz. 13: Bezugseinheit mal Vergleichsfaktor
 o.basis=ab(e.art==='preise'?e.preise.reduce((a,x)=>a+x,0)/e.preise.length:e.menge*e.faktor);
 // Rz. 14: Abweichungen nach Vorgabe des Gutachterausschusses
 o.koeff=(e.koeff||[]).reduce((a,x)=>a*x,1);o.angepasst=ab(o.basis*o.koeff);
 o.zu=ab(e.zu||0);o.weg=auf(e.weg||0);o.vergleich=Math.max(0,o.angepasst+o.zu-o.weg);
 // § 183 Abs. 2 Satz 2: Bodenwert kommt nur dazu, wenn der Faktor allein das Gebäude abbildet
 o.boden=e.art!=='preise'&&e.nurGeb?ab(ab(e.gf*e.brw)*(e.anteil??1)):0;
 o.wert=o.vergleich+o.boden;return o}

/** § 177 Abs. 2: Sind Daten mit diesem Bezugsjahr für den Stichtag brauchbar? Liefert null oder einen Hinweis */
export function datenalter(stichtag,daten){
 if(stichtag==null||daten==null)return null;
 if(daten>stichtag)return'nach';if(stichtag-daten>3)return'alt';
 return daten===stichtag?'gleich':stichtag-daten===3?'grenze':null}
