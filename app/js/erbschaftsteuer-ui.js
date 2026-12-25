// Oberfläche: Schenkung an eine Person, in den Details der Einheit. Erbschaft: erbfolge-ui.js
import {erbschaftsteuer,befreiung,VERHAELTNIS} from './erbschaftsteuer.js';
import {steuerweg} from './rechenweg.js';
import {lies as hol,schreib,offen} from './faelle.js';
import {num,eu} from './format.js';

const $=i=>document.getElementById('t-'+i);
const SEL=['verw','nutzung'],TXT=['anteil','flaeche','schulden','weiteres','vor'];
let G=null;// {jahr, wert, last, recht, fehlt} aus Berechnung und Nießbrauch
$('verw').append(...Object.entries(VERHAELTNIS).map(([k,v])=>new Option(v[0],k)));

function rechne(){
 const s=Object.fromEntries([...SEL,...TXT].map(k=>[k,$(k).value]));
 $('ohne').hidden=!!G;$('innen').hidden=!G;
 $('ergebnis').replaceChildren();$('msg').textContent='';if($('innen').hidden)return;
 $('f-flaeche').hidden=!['miete','selbst'].includes(s.nutzung);$('l-flaeche').textContent=s.nutzung==='miete'?'Vermieteter Anteil':'Selbst genutzter Anteil';
 const miss=[],bad=[],v={};
 if(!s.verw)miss.push('Verhältnis zur Person');if(!s.nutzung)miss.push('Nutzung des Hauses');
 for(const k of TXT){const p=k==='anteil'||k==='flaeche',x=$('f-'+k).hidden?null:num($(k).value,p),t=Number.isNaN(x)?'Bitte nur Zahlen eintragen.':x!=null&&p&&!(x>0&&x<=100)?'Anteile bitte in Prozent zwischen 0 und 100 eintragen.':'';
  $(k).setAttribute('aria-invalid',!!t);if(t)bad.push(t);v[k]=x}
 if(bad.length||G.fehlt||miss.length){$('msg').textContent=bad[0]||G.fehlt||'Es fehlt noch: '+miss.join(', ');return}
 const e={...v,anteil:v.anteil??100,flaeche:v.flaeche??100,jahr:G.jahr,anlass:'schenkung',verw:s.verw,nutzung:s.nutzung,wert:G.wert,last:G.last},o=erbschaftsteuer(e),hin=[];
 if(e.last){const ohne=erbschaftsteuer({...e,last:0}).steuer;hin.push(ohne>o.steuer?`Ohne ${G.recht} wären es ${eu(ohne)}, also ${eu(ohne-o.steuer)} mehr.`:`Ohne ${G.recht} wäre die Steuer gleich hoch.`)}
 if(!e.vor&&!o.steuer&&o.erwerb<o.frei)hin.push(`Vom persönlichen Freibetrag bleiben ${eu(o.frei-Math.max(0,o.erwerb))} übrig. Er gilt je Schenker und steht nach zehn Jahren wieder voll zur Verfügung.`);
 if(s.nutzung==='selbst')hin.push(befreiung(e)?'Steuerfrei nur, wenn das Haus der gemeinsame Lebensmittelpunkt des Paares ist.':'Bei einer Schenkung ist das Familienheim nur für Ehepartner steuerfrei.');
 if(o.vor)hin.push('War die früher gezahlte Steuer höher als die hier abgezogene, zählt die gezahlte.');
 hin.push('Überschlag nach dem Rechtsstand Dezember 2026, ersetzt keine Steuerberatung.');
 $('ergebnis').append(steuerweg(e,o,G.recht),...hin.map(t=>{const p=document.createElement('p');p.className='sub';p.textContent=t;return p}));
}
/** Grundlage aus Berechnung und Nießbrauch übernehmen, bei neu mit Feldern der offenen Einheit */
export function zeigeSteuer(g,neu){G=g;if(neu){const s=hol('t')||{};for(const k of SEL){$(k).value=s[k]??'';if($(k).selectedIndex<0)$(k).value=''}for(const k of TXT)$(k).value=s[k]??''}rechne()}
$('form').addEventListener('submit',e=>e.preventDefault());
$('form').addEventListener('input',()=>{if(!offen())return;schreib('t',Object.fromEntries([...SEL,...TXT].map(k=>[k,$(k).value])));rechne()});
