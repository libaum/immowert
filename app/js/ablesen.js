// Ordnet erkannten Text den Feldern der Bescheidprüfung zu. Reine Funktion.
// Hier wird nichts gerechnet, ergänzt oder korrigiert: Was nicht lesbar ist, fehlt im Ergebnis.
// Eingabe: Seiten, jede eine Liste von Wörtern {t, c (Sicherheit 0-100), x0, x1, y0, y1}.

// Gleich lange Vereinfachung, damit Positionen im Text erhalten bleiben
const glatt=s=>[...s.toLowerCase()].map(c=>({ä:'a',ö:'o',ü:'u',ß:'s',é:'e'})[c]||(c.length===1?c:' ')).join('');

// Feld, Beschriftungen, erlaubter Bereich, welche Zahl (e erste, l letzte)
const FELDER=[
 ['code',['gebaudeart'],0,0,'code'],
 ['jahr',['bewertungsstichtag','besteuerungszeitpunkt','feststellungszeitpunkt','stichtag'],1990,2100,'datum'],
 ['bau',['jahr der bezugsfertigkeit','bezugsfertigkeit','bezugsfertig','baujahr'],1000,2100,'jahr'],
 ['gnd',['wirtschaftliche gesamtnutzungsdauer','gesamtnutzungsdauer'],10,100,'e'],
 ['alter',['alter des gebaudes','alter am bewertungsstichtag','alter am stichtag','gebaudealter','alter'],0,1000,'e'],
 ['rnd',['angesetzte restnutzungsdauer','anzusetzende restnutzungsdauer','masgebende restnutzungsdauer','tatsachliche restnutzungsdauer'],1,100,'e'],
 ['rndg',['gewohnliche restnutzungsdauer','restnutzungsdauer'],0,100,'e'],
 ['t0',['ausenwande'],0,0,'teil'],['t1',['dach','dacher'],0,0,'teil'],['t2',['fenster und ausenturen','fenster'],0,0,'teil'],
 ['t3',['innenwande und -turen','innenwande'],0,0,'teil'],['t4',['deckenkonstruktion und treppen','deckenkonstruktion'],0,0,'teil'],
 ['t5',['fusboden'],0,0,'teil'],['t6',['sanitareinrichtungen','sanitareinrichtung'],0,0,'teil'],['t7',['heizung'],0,0,'teil'],
 ['t8',['sonstige technische ausstattung','technische ausstattung'],0,0,'teil'],
 ['rhk',['regelherstellungskosten'],50,20000,'l'],
 ['hkr',['regionalisierte herstellungskosten','regionalisierte durchschnittliche herstellungskosten'],1000,1e9,'l'],
 ['hk',['durchschnittliche herstellungskosten','gebaudeherstellungskosten','herstellungskosten'],1000,1e9,'l'],
 ['wf',['wohnflache'],5,1e5,'e'],['bgf',['brutto-grundflache','brutto - grundflache','bgf'],5,1e6,'e'],
 ['idx',['baupreisindex'],80,400,'l'],['reg',['regionalfaktor'],.3,3,'l'],
 ['f',['alterswertminderungsfaktor','alterswertminderung'],.05,1,'l'],
 ['gar',['gebaudesachwert der garage','gebaudesachwert garage','weitere gebaude'],100,1e9,'l'],
 ['geb',['gebaudesachwert'],100,1e9,'l'],
 ['gf',['grundstucksflache','grundstucksgrose','flache des grundstucks'],1,1e8,'e'],
 ['brw',['bodenrichtwert'],.1,1e5,'l'],['mea',['miteigentumsanteil'],0,0,'bruch'],
 ['boden',['anteiliger bodenwert','bodenwert'],1,1e10,'l'],
 ['vor',['vorlaufiger sachwert'],1000,1e10,'l'],
 ['wz',['sachwertfaktor','wertzahl'],.2,3,'l'],
 ['wert',['festgestellter grundbesitzwert','grundbesitzwert'],1000,1e10,'l'],
 // Nur Trenner: gehören zu keinem Feld, dürfen aber keinem anderen zugeschlagen werden
 ['-',['sachwertverfahren','ertragswertverfahren','vergleichswertverfahren','wagungsanteil','standardstufe'],0,0,'nichts']];
const LABEL=FELDER.flatMap(f=>f[1].map(l=>({f,l,max:l.length<8?0:Math.floor(l.length/8)})));

/** Beste ungefähre Fundstelle von l in s mit höchstens max Lesefehlern */
function finde(s,l,max){
 if(!max){const m=new RegExp(`(?<![a-z])${l}(?![a-z])`).exec(s);return m?{a:m.index,z:m.index+l.length,fehler:0}:null}
 let d=Array.from({length:l.length+1},(_,i)=>[i,0]),best=null;
 for(let j=1;j<=s.length;j++){const n=[[0,j]];
  for(let i=1;i<=l.length;i++){const k=[[d[i-1][0]+(l[i-1]===s[j-1]?0:1),d[i-1][1]],[d[i][0]+1,d[i][1]],[n[i-1][0]+1,n[i-1][1]]];n.push(k.reduce((x,y)=>y[0]<x[0]?y:x))}
  d=n;const[e,a]=n[l.length];
  if(e<=max&&(!best||e<best.fehler)&&!/[a-z]/.test(s[a-1]||' '))best={a,z:j,fehler:e}}
 return best}

const ZAHL=/\d{1,3}(?:\. ?\d{3})+(?:, ?\d+)?(?!\d)|\d+(?:, ?\d+)?/g;
const wert=t=>+t.replace(/[. ]/g,'').replace(',','.');
// Verweise, Daten und Prozentsätze ausblenden, Länge bleibt gleich
const leer=(s,...r)=>r.reduce((x,q)=>x.replace(q,m=>' '.repeat(m.length)),s);
const VERWEIS=[/anlage\s*\d+/gi,/\S?\d+[a-z]?(\s*(bis|und|,|-|–)\s*\d+[a-z]?)*\s*bewg/gi,/§+\s*\d+\s?[a-z]?\b(\s*(abs|satz|s|nr)\.?\s*\d+)*/gi,/(?<![\d.,])(88?|\$+|s{1,2})\s*1[5-9]\d(?![\d.,])/gi,/(standard)?stufe\s*\d/gi,/m\s?[²2](?!\d)/g,/\d{1,2}\. ?\d{1,2}\. ?\d{4}/g,/\d{4}\s*=\s*100/g,/(?<![\d.,])(19|20)\d\d ?:(?= )/g,/[\/÷:]\s*100(?![\d.,])/g];
const PROZENT=/\d+(?:,\d+)?\s*(?:%|prozent|v\. ?h\.?)/gi;
// Verstümmelte Zahl wie „1:5“ oder „1O5“: gilt als unlesbar, nie nur einen Teil davon verwenden
const kaputt=(x,a,z)=>/\d ?[^\s\d()\/÷x×*=+€%] ?$|[a-ln-wyz]$/i.test(x.slice(Math.max(0,a-3),a))||/^( ?[^\s\d()\/÷x×*=+€%] ?\d|[a-ln-wyz])/i.test(x.slice(z,z+3));
const zahlen=(s,ab,bis,prozent)=>{const x=leer(s,...VERWEIS,...(prozent?[]:[PROZENT]));return[...x.matchAll(ZAHL)].filter(m=>m.index>=ab&&m.index<bis).map(m=>({w:wert(m[0]),a:m.index,z:m.index+m[0].length,t:m[0],k:kaputt(x,m.index,m.index+m[0].length)}))};

/** Wörter einer Seite zu Zeilen ordnen, auch über Tabellenspalten hinweg */
export function zeilen(woerter){
 const r=[];
 for(const w of[...woerter].filter(w=>w.t.trim()).sort((a,b)=>a.y0+a.y1-b.y0-b.y1)){const m=(w.y0+w.y1)/2,h=w.y1-w.y0;
  const z=r.slice(-4).filter(z=>Math.abs(z.m-m)<.5*Math.max(z.h,h)).sort((a,b)=>Math.abs(a.m-m)-Math.abs(b.m-m))[0];
  if(z){z.w.push(w);z.m+=(m-z.m)/z.w.length;z.h=Math.max(z.h,Math.min(h,z.h*1.5))}else r.push({m,h,w:[w]})}
 return r.sort((a,b)=>a.m-b.m).map(z=>{let text='';const pos=[];z.w.sort((a,b)=>a.x0-b.x0).forEach(w=>{if(text)text+=' ';pos.push([text.length,text.length+w.t.length,w.c??100]);text+=w.t});return{text,pos}})}

export function ablesen(seiten){
 const werte={},unsicher=new Set(),alles=[];
 const setze=(k,w,z,sicher)=>{if(k in werte){if(werte[k]!==w)unsicher.add(k);return}werte[k]=w;if(!sicher(z)||sicher.folge)unsicher.add(k)};
 for(const seite of seiten){const L=zeilen(seite).map(z=>({...z,s:leer(glatt(z.text),/je\s+(m\S?|quadratmeter)\s*brutto\S*\s?(grund\S*)?/g)}));alles.push(...L.map(z=>z.s));
  L.forEach(z=>{const c=LABEL.map(({f,l,max})=>{const m=finde(z.s,l,max);return m&&{...m,f,g:l.length-3*m.fehler}}).filter(Boolean).sort((a,b)=>b.g-a.g);
   z.l=[];for(const m of c)if(z.l.every(o=>m.z<=o.a||m.a>=o.z))z.l.push(m);z.l.sort((a,b)=>a.a-b.a)});
  L.forEach((z,i)=>{if(!z.l.length)return;
   const sicher=n=>z.pos.filter(p=>p[1]>n.a&&p[0]<n.z).every(p=>p[2]>=70);
   // „Mindestens 30 % der Gesamtnutzungsdauer“ ist eine eigene Zeile
   if(/mindest|30\s*(%|prozent|v\. ?h)/.test(z.s)&&/nutzungsdauer/.test(z.s)){const n=zahlen(z.text,0,1e9).filter(x=>x.k||x.w>=1&&x.w<=60&&x.w!==30).at(-1);if(n&&!n.k)setze('rndm',n.w,n,sicher);return}
   z.l.forEach((m,j)=>{const[k,,min,max,art]=m.f,bis=z.l[j+1]?.a??1e9;let q=z,ab=m.z,ende=bis,sich=sicher;
    const da=(x,a,b)=>/\d/.test(leer(x.text,...VERWEIS,PROZENT).slice(a,b));
    // Zahl in der nächsten Zeile, wenn die Beschriftung umbrochen ist
    if(j===z.l.length-1&&!/\d/.test(z.text.slice(ab))&&L[i+1]&&!L[i+1].l.length&&/\d/.test(L[i+1].text)){q=L[i+1];ab=0;ende=1e9;sich=n=>q.pos.filter(p=>p[1]>n.a&&p[0]<n.z).every(p=>p[2]>=70)}
    if(art==='code'){const c=/(?<![\d.,])(\d{1,2})[.,] ?(\d{1,3})(?![\d.,]*\d)/.exec(q.text.slice(ab,ende));if(c){const a=ab+c.index;setze(k,`${c[1]}.${c[2]}`,{a,z:a+c[0].length},sich)}return}
    if(art==='datum'){const d=/(\d{1,2})\. ?(\d{1,2})\. ?((?:19|20)\d\d)|(?<!\d)((?:19|20)\d\d)(?!\d)/.exec(q.text.slice(ab,ende));if(d){const a=ab+d.index;setze(k,+(d[3]||d[4]),{a,z:a+d[0].length},sich)}return}
    if(art==='jahr'){const d=/(?<![\d.,])(1\d{3}|20\d\d)(?![\d.,]*\d)/.exec(q.text.slice(ab,ende));if(d){const a=ab+d.index;setze(k,+d[1],{a,z:a+4},sich)}return}
    if(art==='bruch'){const d=/(\d[\d.,]*)\s*(?:\/|von|÷|:)\s*(\d[\d.]*)/.exec(q.text.slice(ab,ende));if(d){const a=ab+d.index,p={a,z:a+d[0].length};setze('mz',wert(d[1]),p,sich);setze('mn',wert(d[2]),p,sich)}return}
    if(art==='teil'){const n=zahlen(q.text,ab,ende).slice(-2);if(n.length===2&&!n[0].k&&!n[1].k&&n[0].w>=20&&n[0].w<=6000&&n[1].w<n[0].w){setze(k+'r',n[0].w,n[0],sich);setze(k+'b',n[1].w,n[1],sich)}return}
    if(art==='nichts')return;
    let n=zahlen(q.text,ab,ende,k==='idx').filter(x=>x.k||x.w>=min&&x.w<=max);
    // Jahreszahl vor dem Baupreisindex oder Bodenrichtwert zählt nicht als Wert
    if(k==='brw'&&n.length>1)n=n.filter(x=>!/^(19|20)\d\d$/.test(x.t));
    let t=art==='e'?n[0]:n.at(-1);
    // „Faktor (Formel mit anderen Begriffen) 0,300“: Ergebnis steht am Zeilenende
    if(!t&&j===0&&z.l.length>1&&q===z&&!da(z,ab,bis))t=zahlen(z.text,z.l.at(-1).z,1e9,k==='idx').filter(x=>x.k||x.w>=min&&x.w<=max&&(k!=='f'||/^0,/.test(x.t))).at(-1);
    if(t&&!t.k)setze(k,t.w,t,n.some(x=>x.k)?()=>false:sich)})})}
 const text=alles.join(' ');
 const verfahren=/sachwertverfahren|vorlaufiger sachwert|gebaudesachwert/.test(text)?'sachwert':/ertragswertverfahren|gebaudeertragswert/.test(text)?'ertragswert':/vergleichswertverfahren/.test(text)?'vergleichswert':'unklar';
 // Ohne lesbaren Stichtag das Jahr, das beim Baupreisindex steht
 if(!('jahr'in werte)){const m=/baupreisind\w*[^\d]{0,30}((?:19|20)\d\d)(?!\s*=)/.exec(text);if(m){werte.jahr=+m[1];unsicher.add('jahr')}}
 return{werte,unsicher:[...unsicher],verfahren}}
