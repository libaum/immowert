// Sachwertverfahren nach §§ 189 bis 191 BewG. Reine Funktionen, ohne Oberfläche
import {RHK,gnd,WA,WB,MOD,GAR,PARTS} from './tabellen.js';

const r3=x=>Math.round((x+1e-9)*1000)/1000;
function pos(a,x){if(x<=a[0])return[0,0,0];const n=a.length-1;if(x>=a[n])return[n,n,0];let i=0;while(x>a[i+1])i++;return[i,i+1,(x-a[i])/(a[i+1]-a[i])]}
export function wertzahl(v,b,T=WA){const[r,s,t]=pos(T.v,v),[c,d,u]=pos(T.b,b),h=k=>r3(T.w[k][c]+(T.w[k][d]-T.w[k][c])*u);return r3(h(r)+(h(s)-h(r))*t)}
export function nutzung(jahr,bau,punkte,abj,G=80){const alter=Math.max(0,jahr-bau),min=G*.3;let rnd=G-alter,why=`${G} Jahre minus Alter`;
 if(punkte>=14){const[a0,x,y]=MOD[G],i=Math.floor((alter-a0)/5),l=punkte>=18?y:x;if(i>=0){const v=l[Math.min(i,l.length-1)];if(v>rnd){rnd=v;why='verlängert durch Modernisierung'}}}
 if(rnd<min){rnd=min;why=`Mindestwert: 30 % von ${G} Jahren`}
 if(abj!=null&&abj-jahr<rnd){rnd=Math.max(0,abj-jahr);why='begrenzt durch Abbruchverpflichtung'}
 return{alter,rnd,G,why,f:Math.floor(rnd*1000/G+1e-9)/1000}}
// H B 177 ErbStH 2019: jeder Schritt wird zugunsten des Steuerpflichtigen auf volle Euro gerundet, Werte ab, Abzüge auf
export const ab=x=>Math.floor(x+1e-6);
export const auf=x=>Math.ceil(x-1e-6);
export const kosten=(c,st)=>PARTS.reduce((s,p,i)=>s+p[1]*RHK[c][st[i]-1],0)/100;
export function rechne(e){const o={G:gnd(e.code)};
 o.bgf=e.wf?e.wf*1.55:e.bgf;o.rhk=e.teile?kosten(e.code,e.st):RHK[e.code][e.one-1];
 o.hk=ab(o.rhk*o.bgf*e.idx/100);Object.assign(o,nutzung(e.jahr,e.bau,e.punkte,e.abj,o.G));o.geb=ab(o.hk*e.reg*o.f);
 o.gar=0;if(e.gart){const[c,k]=GAR[e.gart],t=c==='14.3';o.gbgf=t?e.gm*1.55:e.gm;o.gk=k;o.gn=t?o:nutzung(e.jahr,e.gb??e.bau,0,e.abj,gnd(c));o.gar=ab(ab(k*o.gbgf*e.idx2/100)*e.reg*o.gn.f)}
 o.boden=ab(e.gf*e.brw*e.mz/e.mn);o.vor=o.geb+o.gar+o.boden;
 o.wz=e.wz??wertzahl(o.vor,e.brw,e.B?WB:WA);o.wert=ab(o.vor*o.wz);return o}
