// Projekte mit Einheiten: Datenhaltung ohne Oberfläche. Alles liegt im lokalen Speicher dieses Geräts.
// Ist eine Einheit geöffnet, lesen und schreiben die Formulare dort, sonst im freien Bereich.
// Je Einheit: s Sachwertformular, e Ertragswertformular, v Vergleichswertformular, b Bescheidzahlen, c eigene Angaben dazu, y Verschenken oder vererben (Seite ausgebaut, Angaben bleiben erhalten), u unsichere Felder, m Angaben zum Bericht, n Nießbrauch, t Steuer, erg Ergebnisse
const KEY='faelle-v1',FREI={s:'sachwert-v2',e:'ertragswert-v1',v:'vergleichswert-v1',b:'bescheid-v1',c:'bescheid-eigen-v1',y:'schenken-v1',u:'bescheid-unsicher-v1',m:'bericht-v1'};
const hol=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const melde=n=>globalThis.dispatchEvent?.(new Event(n));
const id=()=>crypto.randomUUID(),name=(x,ersatz)=>String(x??'').trim().slice(0,120)||ersatz;
let D=null;
const daten=()=>D??=sauber(hol(KEY));
function sichern(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch{melde('speicherfehler');return false}}
const ab=()=>sichern(KEY,daten());

// Fremde oder beschädigte Daten auf die erwartete Form bringen
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:null,zahl=x=>Number.isFinite(x)?x:null;
function einheit(x,kennung,haus){x=obj(x)||{};const r=obj(x.erg)||{},b=obj(r.b);
 return{id:kennung||id(),name:name(x.name,'Einheit'),haus:name(x.haus,haus),geaendert:zahl(x.geaendert)??Date.now(),zuletzt:['e','v'].includes(x.zuletzt)?x.zuletzt:'s',s:obj(x.s),e:obj(x.e),v:obj(x.v),b:obj(x.b),c:obj(x.c),y:obj(x.y),n:obj(x.n),t:obj(x.t),u:Array.isArray(x.u)?x.u.map(String):null,m:obj(x.m),
  erg:{s:zahl(r.s),e:zahl(r.e),v:zahl(r.v),b:b&&{wert:zahl(b.wert),soll:zahl(b.soll),ab:zahl(b.ab)??0,hi:zahl(b.hi)??0,mehr:zahl(b.mehr)}}}}
// neu: Sicherung hinzufügen, alle Einheiten bekommen neue Kennungen
function sauber(x,neu){const ids={},gibt=new Set(),kenn=i=>{const k=!neu&&typeof i==='string'&&/^[\w-]{8,64}$/.test(i)&&!gibt.has(i)?i:id();gibt.add(k);if(i)ids[i]=k;return k};const o=obj(x)?.offen,d={v:1,offen:null,projekt:null,projekte:[]};
 for(const p of Array.isArray(x?.projekte)?x.projekte:[]){if(!obj(p))continue;
 const pn=name(p.name,'Projekt'),pid=kenn(p.id);if(!neu&&p.id&&p.id===x.projekt)d.projekt=pid;
  d.projekte.push({id:pid,name:pn,f:obj(p.f)||altFamilie(p.einheiten),einheiten:(Array.isArray(p.einheiten)?p.einheiten:[]).map(q=>{const e=einheit(q,kenn(q?.id),pn);if(o&&q?.id===o)d.offen=e.id;return e})})}
 for(const p of d.projekte)if(p.f)p.f={...p.f,haeuser:Object.fromEntries(Object.entries(obj(p.f.haeuser)||{}).filter(([k,v])=>ids[k]&&obj(v)).map(([k,v])=>[ids[k],v]))};
 return d}
// Bis 0.4.2 lag die Familie in jeder Einheit und galt nur für diese
function altFamilie(E){const mit=(Array.isArray(E)?E:[]).filter(q=>obj(q?.f)?.stand);if(!mit.length)return null;
 const teil=({besitz,eigen,nutzung,flaeche,wohnflaeche,schulden},erste)=>({besitz,eigen,flaeche,wohnflaeche,schulden,nutzung:erste||!/^k/.test(nutzung)?nutzung:'andere'});
 return{...mit[0].f,haeuser:Object.fromEntries(mit.map((q,i)=>[q.id,teil(q.f,!i)]))}}

/** Aktueller Stand der Formulare für die Detailansicht, wird von app.js (s, b), ertrag.js (e) und vergleich.js (v) gefüllt */
export const stand={s:null,e:null,v:null,b:null};

export const projekte=()=>daten().projekte;
export const finde=i=>{for(const p of projekte())for(const e of p.einheiten)if(e.id===i)return{p,e};return null};
export const offen=()=>finde(daten().offen);
/** Projekt, das gerade angesehen wird: das der offenen Einheit, sonst das zuletzt geöffnete */
export const projekt=()=>offen()?.p||projekte().find(p=>p.id===daten().projekt)||null;

/* Haus: Name an der Einheit, alle Einheiten eines Projekts mit demselben Hausnamen gehören zusammen. Alte Fälle ohne Haus: Name des Projekts. */
export const GANZ='Ganzes Haus';
export const haeuser=p=>[...new Set(p.einheiten.map(e=>e.haus))].map(n=>({name:n,einheiten:p.einheiten.filter(e=>e.haus===n)}));
/** Wird das Haus als Ganzes bewertet, steht nur der Name des Hauses da */
export const allein=(p,e)=>e.name===GANZ&&p.einheiten.filter(x=>x.haus===e.haus).length===1;
export const titel=(p,e)=>allein(p,e)?e.haus:haeuser(p).length>1?`${e.name}, ${e.haus}`:e.name;
/** Voller Name für Berichte: Projekt, Haus, Wohnung ohne Doppelungen */
export const voll=({p,e})=>[...new Set([p.name,e.haus,allein(p,e)?'':e.name])].filter(Boolean).join(', ');
function frei(p,n,ohne){const da=new Set(p.einheiten.filter(e=>e.haus!==ohne).map(e=>e.haus));let x=n,i=2;while(da.has(x))x=`${n} (${i++})`;return x}

// k „f“: Familie und Nachlass, gilt für das ganze Projekt
export function lies(k){if(k==='f')return projekt()?.f??null;const o=offen();return o?o.e[k]:hol(FREI[k])}
export function schreib(k,v){if(k==='f'){const p=projekt();if(!p)return false;p.f=v;return ab()}
 const o=offen();if(!o)return sichern(FREI[k],v);
 o.e[k]=v;o.e.geaendert=Date.now();if(k==='s'||k==='e'||k==='v')o.e.zuletzt=k;return ab()}
export function ergebnis(k,v){const o=offen();if(!o||JSON.stringify(o.e.erg[k])===JSON.stringify(v))return;o.e.erg[k]=v;ab()}

export function oeffne(i){const d=daten();d.offen=i;d.projekt=offen()?.p.id??d.projekt;ab();melde('fallwechsel')}
/** Projekt ansehen. Eine offene Einheit aus einem anderen Projekt wird geschlossen. */
export function oeffneProjekt(i){const d=daten(),o=offen();d.projekt=i;if(o&&o.p.id!==i)oeffne(null);else ab()}
export function neuesProjekt(n){const p={id:id(),name:name(n,'Neues Projekt'),f:null,einheiten:[]};projekte().push(p);ab();return p}

// Was alle Einheiten eines Grundstücks gemeinsam haben. Fläche, Miete und Anteil gehören zur einzelnen Einheit.
const GEMEINSAM={s:['typ','wart','hf','kel','ges','dach','sart','jahr','bau','idx','idxg','reg','gf','brw','mn','st','one','mod','abr','abj'],e:['art','code','anteil','jahr','bau','vpi','gf','brw','frei','zins','mod','abr','abj'],v:['art','jahr','dat','fakw','fakm','nurGeb','gf','brw','mn']};
const teil=(x,k)=>x&&Object.fromEntries(k.filter(q=>q in x).map(q=>[q,structuredClone(x[q])]));
export function neueEinheit(pid,n,vorlage,haus){const p=projekte().find(p=>p.id===pid),v=vorlage&&finde(vorlage)?.e,h=name(haus??v?.haus,p.name),m=p.einheiten.filter(e=>e.haus===h).length;
 const e=einheit({name:name(n,m?`Wohnung ${m+1}`:GANZ),haus:h,zuletzt:v?.zuletzt,s:v&&teil(v.s,GEMEINSAM.s),e:v&&teil(v.e,GEMEINSAM.e),v:v&&teil(v.v,GEMEINSAM.v)});p.einheiten.push(e);ab();return e}
/** Frei eingegebene Werte in eine neue Einheit verschieben */
export function uebernimm(pid,n,haus){const w=Object.fromEntries(Object.keys(FREI).map(k=>[k,hol(FREI[k])])),e=neueEinheit(pid,n,null,haus),vor=daten().offen,vorP=daten().projekt;
 Object.assign(e,w);daten().offen=e.id;daten().projekt=pid;if(!ab()){daten().offen=vor;daten().projekt=vorP;finde(e.id).p.einheiten.pop();return null}
 Object.values(FREI).forEach(k=>sichern(k,null));melde('fallwechsel');return e}
export function benenne(x,n){x.name=name(n,x.name);ab()}
export function benenneHaus(p,alt,n){const neu=frei(p,name(n,alt),alt);for(const e of p.einheiten)if(e.haus===alt)e.haus=neu;ab();return neu}
/** Freier Hausname im Projekt */
export const hausname=(p,n)=>frei(p,name(n,p.name));

/** Einheiten in ein Projekt und Haus verschieben. Angaben zum Haus in der Erbschaft ziehen mit. Liefert die Funktion zum Rückgängigmachen. */
export function verschiebe(ids,zielId,haus){const ziel=projekte().find(p=>p.id===zielId),schritte=[];
 for(const i of ids){const{p,e}=finde(i),altHaus=e.haus,j=p.einheiten.indexOf(e),q=p.f?.haeuser?.[i],z=ziel.f?.haeuser?.[i];
  p.einheiten.splice(j,1);ziel.einheiten.push(e);e.haus=haus;
  if(p!==ziel){if(q){const{dabei,...r}=q;if(!dabei)delete p.f.haeuser[i];if(!z){if(/^(k|ehe)/.test(r.nutzung))r.nutzung='andere';ziel.f={...ziel.f,haeuser:{...ziel.f?.haeuser,[i]:r}}}}}
  schritte.unshift(()=>{const w=finde(i);if(!w)return;w.p.einheiten.splice(w.p.einheiten.indexOf(w.e),1);p.einheiten.splice(j,0,w.e);w.e.haus=altHaus;
   if(p!==ziel){if(q)p.f.haeuser={...p.f.haeuser,[i]:q};if(ziel.f?.haeuser){if(z)ziel.f.haeuser[i]=z;else delete ziel.f.haeuser[i]}}})}
 if(offen())daten().projekt=offen().p.id;ab();melde('fallwechsel');
 return()=>{schritte.forEach(f=>f());if(offen())daten().projekt=offen().p.id;ab();melde('fallwechsel')}}

/** Löscht Projekt oder Einheit und gibt eine Funktion zum Rückgängigmachen zurück */
export function loesche(i){const war=daten().offen,p=projekte().findIndex(p=>p.id===i),l=p>=0?projekte():finde(i)?.p.einheiten,j=p>=0?p:l?.findIndex(e=>e.id===i);
 if(!l)return null;const[x]=l.splice(j,1);if(war&&!finde(war))oeffne(null);else ab();
 return()=>{l.splice(j,0,x);ab();if(war&&daten().offen==null&&finde(war))oeffne(war)}}

/** Welches Verfahren den Wert liefert: das zuletzt bearbeitete, sonst das erste vollständige. s, e, v oder undefined */
export const verfahren=e=>[e.zuletzt,'v','s','e'].find(k=>e.erg[k]!=null);
export const wert=e=>e.erg[verfahren(e)]??null;
export function summe(p){const E=p.einheiten,w=E.map(wert).filter(x=>x!=null),b=E.map(e=>e.erg.b?.wert).filter(x=>x!=null),n=x=>+String(x??'').replace(/\./g,'').replace(',','.');
 const mea=H=>H.map(e=>e.s&&['etw','son'].includes(e.s.typ)?n(e.s.mz)/n(e.s.mn):0).filter(x=>x>0&&Number.isFinite(x)).reduce((a,x)=>a+x,0);
 return{n:E.length,berechnet:w.reduce((a,x)=>a+x,0),nBerechnet:w.length,bescheid:b.reduce((a,x)=>a+x,0),nBescheid:b.length,zuvielAnteil:haeuser(p).some(h=>mea(h.einheiten)>1.0001)}}

export const ausgabe=()=>JSON.stringify({art:'immobilienbewertung-sicherung',...daten(),offen:null,projekt:null},null,1);
/** Sicherung hinzufügen. Vorhandene Projekte bleiben unverändert. Liefert die Zahl der neuen Projekte. */
export function einlesen(text){const x=JSON.parse(text);if(x?.art!=='immobilienbewertung-sicherung'||!Array.isArray(x.projekte))throw new Error('keine Sicherung');
 const n=sauber(x,true).projekte,alt=projekte().length;projekte().push(...n);if(!ab()){projekte().length=alt;throw new Error('voll')}return n.length}
export const _neuLaden=()=>{D=null}; // nur für Tests
