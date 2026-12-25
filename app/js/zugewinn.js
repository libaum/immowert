// Steuerfreier Zugewinnausgleich im Todesfall, § 5 Abs. 1 ErbStG mit §§ 1373 bis 1378 BGB. Reine Funktionen.
// Kaufkraft: BMF-Tabelle (Jahresdurchschnitt). Neues Jahr: in quellen/bmf/ ablegen, Zeile in kaufkraft.json ergänzen, node tests/pruefe_tabellen.mjs
import K from './kaufkraft.json' with {type:'json'};
export const KAUFKRAFT=K;
const JAHRE=Object.keys(K).map(Number),VON=JAHRE[0],BIS=JAHRE.at(-1);
const index=j=>K[Math.min(BIS,Math.max(VON,j))];
/** Betrag aus dem Jahr „von“ in der Kaufkraft des Jahres „bis“ (H E 5.1 Abs. 2 ErbStH). Fehlt das jüngste Jahr, gilt das letzte bekannte */
export const kaufkraft=(betrag,von,bis)=>betrag*index(bis)/index(von);

/** z: {jahr (Tod), heirat, erblasser und ehe je {anfang, erbe, erbeJahr}, ehe.ende (heutiges Vermögen),
 *  steuerwert (Endvermögen des Erblassers nach Steuerwerten), markt (Verkehrswert, sonst null),
 *  befreit (Steuerbefreiungen des Ehepartners), gekuerzt (Schulden, die er deshalb nicht abziehen darf)} */
export function zugewinn(z){const r=Math.round,markt=z.markt??z.steuerwert;
 // § 1374 Abs. 2 BGB: Geerbtes und Geschenktes zählt zum Anfangsvermögen
 const seite=(p,ende)=>{const anfang=r(kaufkraft(p.anfang||0,z.heirat,z.jahr)),erbe=r(p.erbe?kaufkraft(p.erbe,p.erbeJahr,z.jahr):0);return{ende,anfang,erbe,gewinn:Math.max(0,ende-anfang-erbe)}};
 const a=seite(z.erblasser,markt),b=seite(z.ehe,z.ehe.ende),forderung=Math.min(Math.max(0,markt),Math.max(0,a.gewinn-b.gewinn)/2);
 const nachWert=z.steuerwert>0&&markt>z.steuerwert?forderung*z.steuerwert/markt:forderung; // Satz 5
 const rest=Math.max(0,z.steuerwert-(z.befreit||0)+(z.gekuerzt||0)),nachBefreiung=z.steuerwert>0?nachWert*Math.min(1,rest/z.steuerwert):0; // Satz 6
 return{a,b,forderung:r(forderung),nachWert:r(nachWert),rest,steuerfrei:r(nachBefreiung)}}
