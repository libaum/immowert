// Prüfbericht als PDF (A4). Bekommt fertige Texte, rechnet nichts.
const BIB=new URL('../lesen/pdf-lib.esm.min.js',import.meta.url).href;
// Die eingebauten PDF-Schriften kennen nur den westeuropäischen Zeichensatz
const EXTRA='€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
export const latein=s=>[...String(s??'').replace(/\u2212/g,'–').replace(/[\u00a0\u202f\t\n]/g,' ').normalize('NFC')].map(c=>{const ok=c=>c>=' '&&c<='~'||c>='\u00a1'&&c<='\u00ff'||EXTRA.includes(c);return ok(c)?c:[...c.normalize('NFD')].filter(ok).join('')||'?'}).join('');

/** d: {titel, unter, kopf:[[Name, Wert]], ergebnis, texte:[…], abschnitte:[{titel, text?, liste?, tabelle?:{breiten, kopf, zeilen:[{z:[…], art?}], rechts:[Spalten]}}], fuss} */
export async function bericht(d){
 const{PDFDocument,StandardFonts,rgb}=await import(BIB),doc=await PDFDocument.create(),F=await doc.embedFont(StandardFonts.Helvetica),X=await doc.embedFont(StandardFonts.HelveticaBold);
 doc.setTitle(latein(d.titel));doc.setLanguage('de-DE');doc.setCreator('Immobilienbewertung nach BewG');
 const W=595.28,H=841.89,L=56,R=W-48,U=64,schwarz=rgb(0,0,0),grau=rgb(.33,.33,.33),mint=rgb(.722,.961,.816),rot=rgb(.69,0,.125),linie=rgb(.8,.8,.8);let s,y;
 const neu=()=>{s=doc.addPage([W,H]);y=H-56},platz=h=>{if(y-h<U)neu()};
 const breite=(t,g,f)=>f.widthOfTextAtSize(t,g);
 const umbruch=(t,g,f,b)=>{const z=[];let a='';for(let w of latein(t).split(' ')){while(breite(w,g,f)>b){let n=w.length;while(n>1&&breite(w.slice(0,n),g,f)>b)n--;if(a){z.push(a);a=''}z.push(w.slice(0,n));w=w.slice(n)}const v=a?a+' '+w:w;if(breite(v,g,f)>b){z.push(a);a=w}else a=v}z.push(a);return z};
 const absatz=(t,{g=10,f=F,c=schwarz,x=L,b=R-L,nach=6}={})=>{for(const z of umbruch(t,g,f,b)){platz(g*1.4);y-=g*1.4;s.drawText(z,{x,y:y+g*.35,size:g,font:f,color:c})}y-=nach};
 neu();
 absatz(d.titel,{g:20,f:X,nach:2});absatz(d.unter,{c:grau,nach:12});
 for(const[k,v]of d.kopf){const z=umbruch(v,10,F,R-L-120);platz(z.length*14);s.drawText(latein(k),{x:L,y:y-10,size:10,font:X});for(const t of z){y-=14;s.drawText(t,{x:L+120,y:y+4,size:10,font:F})}}
 y-=12;const er=umbruch(d.ergebnis,17,X,R-L-28),tx=d.texte.flatMap(t=>umbruch(t,10,F,R-L-28)),h=er.length*22+tx.length*14+24;platz(h);
 s.drawRectangle({x:L,y:y-h,width:R-L,height:h,color:mint});let q=y-12;for(const t of er){q-=20;s.drawText(t,{x:L+14,y:q+3,size:17,font:X});q-=2}for(const t of tx){q-=14;s.drawText(t,{x:L+14,y:q+2,size:10,font:F})}y-=h+18;
 for(const a of d.abschnitte){platz(80);absatz(a.titel,{g:13,f:X,nach:4});if(a.text)absatz(a.text,{c:grau,g:9.5});
  for(const l of a.liste||[]){platz(26);s.drawText('•',{x:L,y:y-10.5,size:10,font:F});absatz(l,{x:L+12,b:R-L-12,nach:3})}
  if(a.tabelle){const t=a.tabelle,g=9,sum=t.breiten.reduce((p,c)=>p+c),bs=t.breiten.map(b=>b/sum*(R-L)),xs=bs.map((_,i)=>L+bs.slice(0,i).reduce((p,c)=>p+c,0));
   const reihe=(z,f,c,strich)=>{const ein=i=>t.rechts?.includes(i-1)&&!t.rechts.includes(i)?10:0,zz=z.map((v,i)=>umbruch(v,g,f,bs[i]-8-ein(i))),h=Math.max(...zz.map(v=>v.length))*12+7;if(y-h<U){neu();if(f!==X||z!==t.kopf)reihe(t.kopf,X,schwarz,schwarz)}
    zz.forEach((v,i)=>v.forEach((w,n)=>s.drawText(w,{x:t.rechts?.includes(i)?xs[i]+bs[i]-4-breite(w,g,f):xs[i]+ein(i),y:y-12-n*12,size:g,font:f,color:Array.isArray(c)?c[i]||schwarz:c})));y-=h;s.drawLine({start:{x:L,y},end:{x:R,y},thickness:strich===schwarz?1:.5,color:strich})};
   reihe(t.kopf,X,schwarz,schwarz);for(const z of t.zeilen)reihe(z.z,z.art==='fett'?X:F,z.art==='ab'?rot:schwarz,linie)}
  y-=16}
 const P=doc.getPages();P.forEach((p,i)=>{const n=`Seite ${i+1} von ${P.length}`;p.drawText(latein(d.fuss),{x:L,y:34,size:8,font:F,color:grau});p.drawText(n,{x:R-breite(n,8,F),y:34,size:8,font:F,color:grau})});
 return doc.save()}
