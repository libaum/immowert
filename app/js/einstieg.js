// Einstieg: von der Art der Immobilie zum Verfahren (§ 182 BewG)
import {offen,titel} from './faelle.js';

const $=i=>document.getElementById(i);
// Frage: d Vergleichsdaten, m übliche Miete. Ziel: [Seite, Feld, das dort ausgewählt wird]
const V={seite:'vergleichswert',name:'Vergleichswert'},S={seite:'rechner',name:'Sachwert'},E={seite:'ertragswert',name:'Ertragswert'};
const ARTEN={
 etw:{frage:'d',ja:V,nein:{...S,feld:'t-etw'}},
 haus:{frage:'d',ja:V,nein:{...S,feld:'t-efh',ausser:['t-efh','t-zfh','t-dhh','t-rmh']}},
 teil:{frage:'d',ja:V,nein:{...S,feld:'t-son'}},
 miet:{ziel:{...E,feld:'e-t-miet'}},
 gemischt:{frage:'m',ja:{...E,feld:'e-t-gemischt'},nein:{...S,feld:'t-son'}},
 geschaeft:{frage:'m',ja:{...E,feld:'e-t-geschaeft'},nein:{...S,feld:'t-son'}},
 sonst:{ziel:{...S,feld:'t-son'}},
 leer:{}};
const FRAGEN={
 d:['Gibt es Vergleichsdaten?','Gemeint sind Vergleichsfaktoren oder Kaufpreise vom Gutachterausschuss. Sie stehen meist im Immobilienmarktbericht deiner Stadt oder deines Kreises.','Ja, ich habe passende Daten','Nein, es gibt keine'],
 m:['Gibt es eine übliche Miete?','Gemeint ist die Miete, die für solche Räume in der Gegend üblich ist, auch wenn du sie selbst nutzt.','Ja, sie lässt sich ermitteln','Nein, es gibt keine']};
const GRUND={
 V:'Bei Wohnungen, Läden in geteilten Häusern, Ein- und Zweifamilienhäusern hat es Vorrang (§ 182 Abs. 2 BewG).',
 Sd:'Es gilt hier nur, weil kein Vergleichswert vorliegt (§ 182 Abs. 4 Nr. 1 BewG). Schau vorher in den Marktbericht, denn das Finanzamt nimmt vorhandene Vergleichsdaten.',
 Sm:'Es gilt hier, weil sich keine übliche Miete ermitteln lässt (§ 182 Abs. 4 Nr. 2 BewG).',
 S:'Es gilt für alle sonstigen bebauten Grundstücke (§ 182 Abs. 4 Nr. 3 BewG).',
 Em:'Es gilt, sobald sich eine übliche Miete ermitteln lässt (§ 182 Abs. 3 Nr. 2 BewG).',
 E:'Es gilt für Mietwohnhäuser immer (§ 182 Abs. 3 Nr. 1 BewG).'};
const wahl=n=>document.querySelector(`input[name=${n}]:checked`)?.value;
let ziel=null;

function zeige(){
 const a=ARTEN[wahl('w-art')],f=a?.frage,x=wahl('w-antwort');
 $('w-frage').hidden=!f;
 if(f){const[t,h,ja,nein]=FRAGEN[f];$('w-ft').textContent=t;$('w-fh').textContent=h;$('w-ja').nextSibling.textContent=ja;$('w-nein').nextSibling.textContent=nein}
 ziel=a?.ziel||(f&&x?a[x]:null)||null;
 $('w-ziel').hidden=!ziel;$('w-boden').hidden=wahl('w-art')!=='leer';
 if(ziel){$('w-name').textContent=`Es gilt das ${ziel.name}verfahren`;$('w-grund').textContent=GRUND[ziel.name[0]+(f&&ziel!==a.ja||f==='m'?f:'')];$('w-weiter').textContent=`Weiter zum ${ziel.name}`}
}
$('w-form').addEventListener('submit',e=>e.preventDefault());
$('w-form').addEventListener('input',e=>{if(e.target.name==='w-art')for(const x of document.querySelectorAll('input[name=w-antwort]'))x.checked=false;zeige()});
$('w-weiter').onclick=()=>{if(!ziel)return;
 // Art im Formular vorwählen. Eine schon genauer gewählte Hausart bleibt stehen
 if(ziel.feld&&!(ziel.ausser||[ziel.feld]).some(i=>$(i).checked))$(ziel.feld).click();
 location.hash=ziel.seite;scrollTo(0,0)};
const start=()=>{$('w-form').reset();const o=offen();$('w-text').textContent=o?`Für „${titel(o.p,o.e)}“ in „${o.p.name}“`:'Die Art der Immobilie bestimmt, wie das Finanzamt rechnet';zeige()};
addEventListener('fallwechsel',start);start();
