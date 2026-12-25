// Ertragswertverfahren nach §§ 184 bis 188 BewG. Reine Funktionen, ohne Oberfläche
import {BWK,ZINS,gnd,instAnteil} from './tabellen.js';
import {ab,auf,nutzung} from './rechenkern.js';

const runde=(x,n)=>Math.round(x*10**n+1e-7)/10**n;

// Anlage 23 mit Anpassung nach § 187 Abs. 3: Euro je Wohnung, Stellplatz und m²
export function saetze([alt,neu]){const i=(x,n)=>runde(x*neu/alt,n);
 return{verwWohnung:i(BWK.verwWohnung,0),verwPlatz:i(BWK.verwPlatz,0),instM2:i(BWK.instM2,1),instPlatz:i(BWK.instPlatz,0)}}

// Anlage 21, Zins in Prozent. Vier Nachkommastellen erst für Stichtage ab 2025 (§ 265 Abs. 16), davor zwei
export function vervielfaeltiger(zins,jahre,stichtag){
 if(jahre<=0)return 0;
 const q=1+zins/100;return runde(zins?(q**jahre-1)/(q**jahre*(q-1)):jahre,stichtag>=2025?4:2)}

// § 188 Abs. 2 Satz 2, gewerbe: Anteil der Nutzfläche an der gesamten Wohn- und Nutzfläche (0 bis 1)
export const zinssatz=(art,gewerbe)=>art==='gemischt'?gewerbe>.5?ZINS.gemischt100:ZINS.gemischt50:ZINS[art];

/* e: art (miet, gemischt, geschaeft), code (Gebäudeart, nur bei geschaeft), jahr, bau, punkte, abj,
   mieteW, wohnungen, wf, platzW (Wohnen), mieteG, nf, platzG, anteil (Gewerbe, Instandhaltung in Prozent),
   gf, brw, frei (selbständig nutzbare Teilfläche in m²), zins (oder null), vpi [Oktober 2001, Oktober Vorjahr] */
export function ertragswert(e){
 const G=e.art==='geschaeft'?gnd(e.code):80,s=saetze(e.vpi),anteil=e.art==='geschaeft'?instAnteil(e.code):e.anteil??100;
 const o={G,s,anteil,...nutzung(e.jahr,e.bau,e.punkte,e.abj,G)};
 o.roh=ab(e.mieteW+e.mieteG);
 o.verw=auf(e.wohnungen*s.verwWohnung)+auf(e.platzW*s.verwPlatz)+auf(e.mieteG*BWK.verwGewerbe/100);
 o.inst=auf(e.wf*s.instM2)+auf(e.nf*s.instM2*anteil/100)+auf((e.platzW+e.platzG)*s.instPlatz);
 o.ausfall=auf(e.mieteW*BWK.ausfallWohnen/100)+auf(e.mieteG*BWK.ausfallGewerbe/100);
 o.bwk=o.verw+o.inst+o.ausfall;o.rein=o.roh-o.bwk;
 o.boden=ab(e.gf*e.brw);o.bodenZ=ab((e.gf-(e.frei||0))*e.brw);
 o.gewerbe=e.wf+e.nf?e.nf/(e.wf+e.nf):0;
 o.zins=e.zins??zinssatz(e.art,o.gewerbe);o.verz=auf(o.bodenZ*o.zins/100);
 o.gre=Math.max(0,o.rein-o.verz);o.v=vervielfaeltiger(o.zins,o.rnd,e.jahr);
 o.geb=ab(o.gre*o.v);o.wert=o.boden+o.geb;return o}
