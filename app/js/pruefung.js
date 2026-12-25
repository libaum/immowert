// Bescheidprüfung: rechnet jede Zeile eines Bescheids nach
import {IDX,RHK,gnd,WA,WB,PARTS,gruppe} from './tabellen.js';
import {ab,wertzahl} from './rechenkern.js';
import {fr} from './format.js';

export function pruefe(b){ // b: Zahlen wie gedruckt, fehlende = null. Reine Funktion, ohne KI
 const o={},h=k=>b[k]!=null&&!Number.isNaN(b[k]),all=(...k)=>k.every(h),near=(a,c,t)=>Math.abs(a-c)<=t+1e-9;
 const set=(k,ok,soll,ein,txt)=>{if(h(k))o[k]={st:ok?'ok':'ab',soll,txt:ok?'':txt,ein}};
 const hin=(k,txt,soll,ein)=>{if(h(k))o[k]={st:'hi',txt,soll,ein}};
 const code=b.code&&RHK[b.code]?b.code:null,G=code?gnd(code):b.gnd,grp=code?gruppe(code):0,tab=grp||code==='5.1'?WB:WA;
 if(b.code)code?o.code={st:'ok',txt:'Kostentabelle in Anlage 24 vorhanden'}:o.code={st:'ab',txt:'Diese Gebäudeart gibt es in Anlage 24 nicht. Lesefehler?'};
 if(h('jahr')&&b.jahr<2023)hin('jahr','Vor 2023 galten andere Regeln. Die Prüfung passt dann nicht.');
 if(code)set('gnd',b.gnd===G,G,'n','Anlage 22 sieht für diese Gebäudeart eine andere Dauer vor.');
 const alt=all('jahr','bau')?Math.max(0,b.jahr-b.bau):h('alter')?b.alter:null;
 if(all('jahr','bau'))set('alter',b.alter===alt,alt,'n','Jahr des Stichtags minus Jahr der Bezugsfertigkeit.');
 let rnd=null;
 if(G&&alt!=null){const g=G-alt,m=G*.3;rnd=Math.max(g,m);
  set('rndg',b.rndg===g||g<0&&b.rndg===0,Math.max(0,g),'n','Gesamtnutzungsdauer minus Alter.');set('rndm',b.rndm===m,m,'n','30 % der Gesamtnutzungsdauer.');
  if(h('rnd')){if(b.rnd===rnd)set('rnd',true,rnd,'n');else if(b.rnd>rnd)hin('rnd','Länger als üblich. Das ist nur bei weitgehender Modernisierung in den letzten zehn Jahren zulässig, frag nach der Begründung.',rnd,'n');else hin('rnd','Kürzer als der Mindestwert. Das ist nur bei einer Abbruchverpflichtung vorgesehen.',rnd,'n')}}
 let ex=0,n=0,gedr=0,ng=0;
 if(code)PARTS.forEach((p,i)=>{const r='t'+i+'r',a='t'+i+'b';
  if(h(r)){const s=RHK[code].indexOf(b[r]);set(r,s>=0,RHK[code].join(' / '),'','Dieser Betrag steht für die Gebäudeart nicht in Anlage 24.');if(s>=0)o[r].txt=`Stufe ${s+1}: ${p[2][s]}`;ex+=b[r]*p[1]/100;n++;
   if(h(a))set(a,near(b[a],b[r]*p[1]/100,1),Math.round(b[r]*p[1]/100),'e',`${fr(b[r])} € × ${p[1]} %`)}
  if(h(a)){gedr+=b[a];ng++}});
 if(n===9)set('rhk',near(b.rhk,ex,1)||ng===9&&near(b.rhk,gedr,1),ex,'e','Summe der neun Bauteile.');
 if(h('wf')&&/^4\./.test(code||''))set('bgf',near(b.bgf,b.wf*1.55,1),b.wf*1.55,'n','Wohnfläche × 1,55.');
 const amt=IDX[b.jahr]?.[grp];if(amt)set('idx',near(b.idx,amt,.05),amt,'n',`Amtlicher Wert für ${b.jahr} laut BMF.`);
 if(all('rhk','bgf','idx')){const x=b.rhk*b.bgf*b.idx/100;set('hk',near(b.hk,x,Math.max(2,x*.0005)),x,'e','Kosten je m² × Brutto-Grundfläche × Baupreisindex ÷ 100.')}
 if(h('reg')&&!near(b.reg,1,0))hin('reg','Abweichend von 1,0. Der Faktor muss vom örtlichen Gutachterausschuss stammen.',1,'f');else if(h('reg'))o.reg={st:'ok',txt:'1,0 gilt, wenn der Gutachterausschuss keinen veröffentlicht hat.'};
 const reg=h('reg')?b.reg:1,hk=h('hkr')?b.hkr:h('hk')?b.hk*reg:null;
 if(h('hk'))set('hkr',near(b.hkr,b.hk*reg,2),b.hk*reg,'e','Herstellungskosten × Regionalfaktor.');
 const R=h('rnd')?b.rnd:rnd;if(R!=null&&G)set('f',near(b.f,R/G,.0011),Math.floor(R/G*1000+1e-9)/1000,'f',`${fr(R)} ÷ ${G} Jahre.`);
 if(hk!=null&&h('f'))set('geb',near(b.geb,hk*b.f,Math.max(2,hk*.0006)),hk*b.f,'e','Herstellungskosten × Alterswertminderungsfaktor.');
 const mea=all('mz','mn')?b.mz/b.mn:1;
 if(all('gf','brw')){const x=b.gf*b.brw*mea;if(h('boden')&&!near(b.boden,x,2)&&!all('mz','mn'))hin('boden','Passt nicht zu Fläche × Bodenrichtwert. Vielleicht fehlt der Miteigentumsanteil.',x,'e');else set('boden',near(b.boden,x,2),x,'e','Fläche × Bodenrichtwert × Miteigentumsanteil.')}
 if(all('geb','boden')){const x=b.geb+b.boden+(b.gar||0);if(h('vor')&&b.vor>x+3&&!h('gar'))hin('vor','Höher als Gebäude plus Boden. Prüfe, ob eine Garage oder ein weiteres Gebäude enthalten ist.',x,'e');else set('vor',near(b.vor,x,3),x,'e','Gebäudesachwert plus Bodenwert.')}
 const wa=all('vor','brw')?wertzahl(b.vor,b.brw,tab):null;
 if(wa!=null&&h('wz'))near(b.wz,wa,.0015)?o.wz={st:'ok',soll:wa,ein:'f',txt:'Entspricht Anlage 25.'}:hin('wz','Weicht von Anlage 25 ab. Das ist richtig, wenn der Faktor vom Gutachterausschuss stammt, sonst ein Fehler.',wa,'f');
 if(all('vor','wz'))set('wert',near(b.wert,b.vor*b.wz,Math.max(2,b.vor*.0006)),b.vor*b.wz,'e','Vorläufiger Sachwert × Wertzahl.');
 // Gesamtrechnung nach Gesetz aus den Eingangsgrößen
 let ges=null;const kos=n===9?ex:b.rhk,ix=amt??b.idx,rr=h('rnd')&&b.rnd>rnd?b.rnd:rnd;
 if(kos&&all('bgf','gf','brw','wert')&&ix&&rr!=null&&G){const hks=ab(kos*b.bgf*ix/100),fak=Math.floor(rr/G*1000+1e-9)/1000,geb=ab(hks*reg*fak),bod=ab(b.gf*b.brw*mea),v=geb+(b.gar||0)+bod,la=wertzahl(v,b.brw,tab),eigen=h('wz')&&o.wz?.st!=='ok',wz=eigen?b.wz:la,s=ab(v*wz);
  // Rechenweg für den Bericht: Schritt, Erklärung, Wert, Format (e Euro, f Faktor)
  const weg=[['Herstellungskosten',`${fr(kos)} €/m² × ${fr(b.bgf)} m² × ${fr(ix)} ÷ 100, § 190 Abs. 3`,hks,'e'],['Regionalfaktor',h('reg')?'laut Bescheid, § 190 Abs. 5':'keiner angegeben, § 190 Abs. 5',reg,'f'],['Alterswertminderungsfaktor',`${fr(rr)} ÷ ${G} Jahre, § 190 Abs. 6`,fak,'f'],['Gebäudesachwert','§ 190 Abs. 3',geb,'e'],
   ...(b.gar?[['Garage oder weitere Gebäude','laut Bescheid, nicht nachgerechnet',b.gar,'e']]:[]),['Bodenwert',`${fr(b.gf)} m² × ${fr(b.brw)} €/m²${all('mz','mn')?` × ${fr(b.mz)}/${fr(b.mn)}`:''}`,bod,'e'],['Vorläufiger Sachwert','§ 189 Abs. 3',v,'e'],['Wertzahl',eigen?'laut Bescheid, weicht von Anlage 25 ab':'Anlage 25, interpoliert',wz,'f'],['Grundbesitzwert','Vorläufiger Sachwert × Wertzahl',s,'e']];
  ges={soll:s,weg,diff:b.wert-s,ok:Math.abs(b.wert-s)<=Math.max(50,s*.002)}}
 return{o,ges}}
