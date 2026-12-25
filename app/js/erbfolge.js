// Gesetzliche Erbfolge und Pflichtteil, §§ 1371, 1924 ff., 1931, 2303 BGB. Reine Funktionen, Brüche als [Zähler, Nenner].
const ggt=(a,b)=>b?ggt(b,a%b):a,B=(z,n)=>{const g=ggt(z,n)||1;return[z/g,n/g]};
const mal=(a,b)=>B(a[0]*b[0],a[1]*b[1]),minus=(a,b)=>B(a[0]*b[1]-b[0]*a[1],a[1]*b[1]),plus=(a,b)=>B(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
export const wert=q=>q[0]/q[1];

/** Erbe nach Stämmen, § 1924: Lebende erben selbst, für Verstorbene deren Kinder. Verstorbene ohne Kinder zählen nicht. */
function staemme(liste,rest,rolle,rolleKind){
 const S=liste.filter(x=>x.lebt||x.kinder>0),teil=S.length?mal(rest,[1,S.length]):null;
 return S.flatMap(x=>x.lebt?[{id:x.id,name:x.name,rolle,alter:x.alter??null,quote:teil}]:Array.from({length:x.kinder},(_,i)=>({id:`${x.id}-${i}`,von:x.id,name:x.kinder>1?`Kind ${i+1} von ${x.name}`:`Kind von ${x.name}`,rolle:rolleKind,alter:null,quote:mal(teil,[1,x.kinder])})))}

/** f: {stand: ledig|zugewinn|trennung|gemeinschaft, kinder, eltern: 0 bis 2, geschwister}, Listen aus {id, name, lebt, kinder (Zahl), alter}
 *  erhoeht: Erhöhung um 1/4 bei Zugewinngemeinschaft (§ 1371 Abs. 1). Liefert null, wenn erst entferntere Verwandte erben. */
export function erbfolge(f,erhoeht=true){
 const ehe=f.stand!=='ledig',ab=f.kinder.filter(x=>x.lebt||x.kinder>0),ge=f.geschwister.filter(x=>x.lebt||x.kinder>0),zweite=f.eltern>0||ge.length>0;
 let q=[0,1];
 if(ehe){q=ab.length?[1,4]:zweite?[1,2]:[1,1];
  if(f.stand==='zugewinn'&&erhoeht&&q[1]>1)q=plus(q,[1,4]);
  if(f.stand==='trennung'&&(ab.length===1||ab.length===2))q=[1,ab.length+1]}// § 1931 Abs. 4
 const rest=minus([1,1],q),L=ehe?[{id:'ehe',name:'Ehepartner',rolle:'ehe',alter:null,quote:q}]:[];
 if(ab.length)return[...L,...staemme(ab,rest,'kind','enkel')];
 if(zweite){// § 1925: jeder Elternteil die Hälfte, für verstorbene Eltern die Geschwister, sonst der andere Elternteil
  const je=mal(rest,[1,f.eltern===2||f.eltern===1&&ge.length?2:1]);
  L.push(...Array.from({length:f.eltern},(_,i)=>({id:'eltern-'+i,name:f.eltern>1?`Elternteil ${i+1}`:'Elternteil',rolle:'eltern',alter:null,quote:je})));
  if(f.eltern<2)L.push(...staemme(ge,f.eltern?je:rest,'geschwister','neffe'));
  return L}
 return ehe?L:null}

/** Pflichtteil je Person: halber gesetzlicher Erbteil für Abkömmlinge, Eltern und Ehepartner (§ 2303).
 *  Geht der Ehepartner leer aus, zählt für alle der nicht erhöhte Erbteil (§ 1371 Abs. 2). */
export function pflichtteile(f,eheErbt){
 return Object.fromEntries((erbfolge(f,eheErbt)||[]).filter(p=>['ehe','kind','enkel','eltern'].includes(p.rolle)).map(p=>[p.id,mal(p.quote,[1,2])]))}

/** Verhältnis für die Steuer: Enkel erben hier nur für ein verstorbenes Kind, dann gilt der Freibetrag eines Kindes (§ 16 Abs. 1 Nr. 2 ErbStG) */
export const STEUER={ehe:'ehe',kind:'kind',enkel:'kind',eltern:'eltern',geschwister:'geschwister',neffe:'neffe',andere:'andere'};
