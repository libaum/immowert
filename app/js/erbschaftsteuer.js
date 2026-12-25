// Erbschaft- und Schenkungsteuer für den Erwerb einer Immobilie, ErbStG. Reine Funktionen, unbeschränkte Steuerpflicht.
/** Verhältnis des Erwerbers zum Erblasser oder Schenker: [Bezeichnung, Steuerklasse, Freibetrag], §§ 15 und 16 */
export const VERHAELTNIS={
 ehe:['Ehegatte oder eingetragener Lebenspartner',1,500000],
 kind:['Kind, Stiefkind oder Enkel, dessen Elternteil verstorben ist',1,400000],
 enkel:['Enkel',1,200000],
 urenkel:['Urenkel',1,100000],
 eltern:['Eltern oder Großeltern',1,100000],
 geschwister:['Bruder oder Schwester',2,20000],
 neffe:['Neffe oder Nichte',2,20000],
 schwieger:['Schwiegerkind, Schwiegereltern oder Stiefeltern',2,20000],
 geschieden:['Geschiedener Ehegatte',2,20000],
 andere:['Andere Person, auch unverheiratete Partner',3,20000]};
/** § 19 Abs. 1: Grenze bis einschließlich, Prozentsätze für Steuerklasse I bis III */
export const SAETZE=[[75000,7,15,30],[300000,11,20,30],[600000,15,25,30],[6000000,19,30,30],[13000000,23,35,50],[26000000,27,40,50],[Infinity,30,43,50]];
/** § 17: Ehegatte, und Kinder nach Alter (vollendete Lebensjahre unter der Grenze) */
export const VERSORGUNG={ehe:256000,kind:[[5,52000],[10,41000],[15,30700],[20,20500],[27,10300]]};
/** § 10 Abs. 5 Nr. 3: Pauschale für Bestattung und Nachlassregelung, neuer Betrag ab 2025 (§ 37 Abs. 21) */
export const pauschale=jahr=>jahr>=2025?15000:10300;
export const klasse=(verw,anlass)=>verw==='eltern'&&anlass==='schenkung'?[2,20000]:VERHAELTNIS[verw].slice(1);

/** Tarif mit Härteausgleich, § 19 Abs. 1 und 3 */
export function tarif(x,kl){
 const i=SAETZE.findIndex(z=>x<=z[0]),satz=SAETZE[i][kl],voll=x*satz/100;if(!i)return{satz,steuer:Math.floor(voll),haerte:false};
 const g=SAETZE[i-1][0],grenz=g*SAETZE[i-1][kl]/100+(x-g)*(satz<=30?.5:.75);
 return{satz,steuer:Math.floor(Math.min(voll,grenz)+1e-6),haerte:grenz<voll}}

/** Familienheim (§ 13 Abs. 1 Nr. 4a bis 4c) und vermietete Wohnungen (§ 13d): steuerfreier Teil des Werts, 0 bis 1 */
export function befreiung({anlass,verw,nutzung,flaeche=100,wohnflaeche}){
 if(nutzung==='miete')return .1*flaeche/100;
 if(nutzung!=='selbst')return 0;
 if(verw==='ehe')return flaeche/100;
 return verw==='kind'&&anlass==='erbfall'?flaeche/100*Math.min(1,200/wohnflaeche):0}

/** Mehrere Häuser: haeuser [{name, wert, nutzung, flaeche, wohnflaeche, last, schulden}], sonst stehen diese Angaben direkt in e.
 *  e: {jahr, anlass: erbfall|schenkung, verw, wert, anteil (%), nutzung: miete|selbst|andere, flaeche (%), wohnflaeche, last (Kapitalwert Nießbrauch), schulden, weiteres, vor, alter, rente, zugewinn (steuerfreier Betrag nach § 5)} */
export function erbschaftsteuer(e){
 const r=Math.round,floor100=x=>Math.max(0,Math.floor(x/100)*100),[kl,frei]=klasse(e.verw,e.anlass),tod=e.anlass==='erbfall';
 // § 10 Abs. 6 und 6a: Lasten nur, soweit das Haus steuerpflichtig ist
 const haeuser=(e.haeuser||[e]).map(h=>{const haus=r(h.wert*e.anteil/100),q=befreiung({anlass:e.anlass,verw:e.verw,nutzung:h.nutzung,flaeche:h.flaeche,wohnflaeche:h.wohnflaeche});
  return{h,q,haus,befreit:r(haus*q),last:r((h.last||0)*e.anteil/100*(1-q)),schulden:r((h.schulden||0)*(1-q))}}),su=k=>haeuser.reduce((a,x)=>a+x[k],0);
 const haus=su('haus'),befreit=su('befreit'),last=su('last'),schulden=su('schulden'),pausch=tod?r(pauschale(e.jahr)*e.anteil/100):0;
 const erwerb=haus-befreit-last-schulden+(e.weiteres||0)-pausch-(e.zugewinn||0);
 const vers=!tod?0:e.verw==='ehe'?Math.max(0,VERSORGUNG.ehe-(e.rente||0)):e.verw==='kind'&&e.alter!=null?VERSORGUNG.kind.find(z=>e.alter<z[0])?.[1]??0:0;
 const vor=e.vor||0,o={kl,frei,haeuser,haus,befreit,last,schulden,pausch,erwerb,vers,vor};
 const allein=tarif(floor100(erwerb-frei-vers),kl).steuer;
 const pflichtig=floor100(Math.max(0,erwerb)+vor-frei-vers),t=tarif(pflichtig,kl);let steuer=t.steuer,vorsteuer=0,grenze='';
 if(vor){ // § 14: frühere Erwerbe zusammenrechnen, Steuer darauf abziehen, Mindest- und Höchstbetrag
  vorsteuer=tarif(floor100(vor-frei),kl).steuer;steuer=t.steuer-vorsteuer;
  if(steuer<allein){steuer=allein;grenze='min'}
  const max=Math.floor(Math.max(0,erwerb)/2);if(steuer>max){steuer=max;grenze='max'}}
 if(erwerb<=0)steuer=0;
 const klein=steuer>0&&steuer<=50;if(klein)steuer=0; // § 22
 return{...o,pflichtig,satz:t.satz,haerte:t.haerte,brutto:t.steuer,vorsteuer,grenze,klein,steuer}}
