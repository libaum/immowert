// Rechenweg als Tabelle, gemeinsam für Nießbrauch, Schenkung und Erbfolge
import {de,eu,fr} from './format.js';

/** Zeilen: [Name, Erklärung, Betrag, Klasse] */
export function tabelle(Z){const tb=document.createElement('table'),b=tb.createTBody();
 for(const z of Z){const r=b.insertRow();r.className=z[3]||'';const c=r.insertCell();c.append(z[0]);if(z[1]){const k=document.createElement('small');k.textContent=z[1];if(z[3]==='e')k.style.color='inherit';c.append(k)}r.insertCell().textContent=z[2]}
 return tb}

/** Rechenweg zu erbschaftsteuer(e)=o. recht: Nießbrauch oder Wohnrecht */
export function steuerweg(e,o,recht=''){
 const tod=e.anlass==='erbfall',x=(b,...z)=>b?[z]:[],pz=y=>de(y,Number.isInteger(+y.toFixed(6))?0:1);
 const zeilen=o.haeuser.flatMap(({h,q,haus,befreit,last,schulden})=>{const teil=q?`Nur zu ${pz(100*(1-q))} % abziehbar, § 10 Abs. 6a`:'',n=e.haeuser?.length>1?`${h.name}: `:'';return[
  [h.name||'Grundbesitzwert',e.anteil<100?`${fr(e.anteil)} % von ${eu(h.wert)}`:'',eu(haus)],
  ...x(befreit,n+(h.nutzung==='miete'?'Vermietete Wohnungen':'Familienheim'),h.nutzung==='miete'?`${pz(100*q)} % steuerfrei, § 13d`:`${pz(100*q)} % steuerfrei, § 13 Abs. 1 Nr. 4${e.verw==='kind'?'c':tod?'b':'a'}`,'− '+eu(befreit)),
  ...x(h.last,recht,teil||'Kapitalwert','− '+eu(last)),...x(h.schulden,n+'Schulden',teil||'§ 10 Abs. 5','− '+eu(schulden))]});
 return tabelle([
  ...zeilen,
  ...x(e.weiteres,'Weiteres Vermögen','','+ '+eu(e.weiteres||0)),...x(o.pausch,'Bestattung und Nachlass',`Pauschale ohne Nachweis${e.anteil<100?', anteilig':''}, § 10 Abs. 5 Nr. 3`,'− '+eu(o.pausch)),
  ...x(e.zugewinn,'Steuerfreier Zugewinnausgleich','§ 5 Abs. 1','− '+eu(e.zugewinn||0)),
  ['Erwerb','',eu(o.erwerb),'t'],...x(o.vor,'Frühere Schenkungen','Letzte zehn Jahre, § 14','+ '+eu(o.vor)),
  ['Persönlicher Freibetrag',`Steuerklasse ${['I','II','III'][o.kl-1]}, § 16`,'− '+eu(o.frei)],...x(o.vers,'Versorgungsfreibetrag','§ 17','− '+eu(o.vers)),
  ['Steuerpflichtiger Erwerb','Auf volle 100 € abgerundet',eu(o.pflichtig),'t'],
  ...x(o.pflichtig,'Steuer nach Tarif',`${o.satz} %, § 19${o.haerte?', gemildert durch Härteausgleich':''}`,eu(o.brutto)),...x(o.vorsteuer,'Steuer auf frühere Schenkungen','Nach heutigen Regeln, § 14','− '+eu(o.vorsteuer)),
  [`Voraussichtliche ${tod?'Erbschaftsteuer':'Schenkungsteuer'}`,o.grenze==='min'?'Mindestens die Steuer ohne frühere Schenkungen':o.grenze==='max'?'Höchstens die Hälfte des Erwerbs':o.klein?'Bis 50 € wird nichts festgesetzt, § 22':o.steuer?`${de(o.steuer/o.erwerb*100,1)} % des Erwerbs`:'Der Erwerb liegt unter den Freibeträgen',eu(o.steuer),'e']])}
