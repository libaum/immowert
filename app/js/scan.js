// Holt Text aus Fotos und PDFs, vollständig auf diesem Rechner (Dateien in app/lesen/)
const ORT=new URL('../lesen/',import.meta.url).href,MAX=12;
const abbruch=s=>{if(s.aborted)throw new DOMException('Abgebrochen','AbortError')};
const leinwand=(b,h)=>{const c=document.createElement('canvas');c.width=Math.round(b);c.height=Math.round(h);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);return[c,x]};

async function pdf(f,signal,out){
 const P=await import(ORT+'pdf.min.mjs');P.GlobalWorkerOptions.workerSrc=ORT+'pdf.worker.min.mjs';
 const auf=P.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}),d=await auf.promise;
 try{for(let i=1;i<=d.numPages&&out.length<MAX;i++){abbruch(signal);const p=await d.getPage(i),v=p.getViewport({scale:1});
  // Digitales PDF: Text steht schon drin
  const w=(await p.getTextContent()).items.filter(t=>t.str?.trim()).map(t=>{const[x,y]=v.convertToViewportPoint(t.transform[4],t.transform[5]),h=t.height||10;return{t:t.str,c:100,x0:x,x1:x+t.width,y0:y-h,y1:y}});
  if(w.length>25){out.push({woerter:w});continue}
  const q=p.getViewport({scale:2600/Math.max(v.width,v.height)}),[c,x]=leinwand(q.width,q.height);
  // „print“ zeichnet ohne requestAnimationFrame, sonst hängt das Lesen, solange das Fenster verdeckt oder minimiert ist
  await p.render({canvas:c,canvasContext:x,viewport:q,intent:'print'}).promise;out.push({bild:hell(c,x)})}}
 finally{auf.destroy()}}

// Schatten und graues Papier ausgleichen: jeden Punkt durch die mittlere Helligkeit seiner Umgebung teilen.
// Selbst gerechnet statt per drawImage, weil die Browser unterschiedlich verkleinern.
function hell(c,x){const W=c.width,H=c.height,K=60,bw=Math.ceil(W/K),bh=Math.ceil(H/K),d=x.getImageData(0,0,W,H),a=d.data,sum=new Float64Array(bw*bh),anz=new Uint32Array(bw*bh);
 for(let y=0,i=0;y<H;y++)for(let u=0;u<W;u++,i+=4){const l=a[i]=.3*a[i]+.59*a[i+1]+.11*a[i+2],q=(y/K|0)*bw+(u/K|0);sum[q]+=l;anz[q]++}
 const m=sum.map((v,q)=>Math.max(30,v/anz[q])),lage=(p,n)=>{const f=Math.min(n-1,Math.max(0,(p+.5)/K-.5)),g=Math.floor(f);return[g,Math.min(n-1,g+1),f-g]};
 const X=Array.from({length:W},(_,u)=>lage(u,bw));
 for(let y=0,i=0;y<H;y++){const[o,t,fy]=lage(y,bh);for(let u=0;u<W;u++,i+=4){const[l,r,fx]=X[u],b=(m[o*bw+l]*(1-fx)+m[o*bw+r]*fx)*(1-fy)+(m[t*bw+l]*(1-fx)+m[t*bw+r]*fx)*fy;a[i]=a[i+1]=a[i+2]=Math.min(255,a[i]/b*245)}}
 x.putImageData(d,0,0);return c}

async function foto(f){const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(2,2600/Math.max(b.width,b.height)),[c,x]=leinwand(b.width*k,b.height*k);x.drawImage(b,0,0,c.width,c.height);b.close();return{bild:hell(c,x)}}

/** Liefert je Seite die Wörter mit Position. melde(text) zeigt den Fortschritt. */
export async function texte(files,signal,melde){
 const s=[];melde('Seiten werden vorbereitet');
 for(const f of files){abbruch(signal);if(s.length>=MAX)break;if(f.type==='application/pdf'||/\.pdf$/i.test(f.name))await pdf(f,signal,s);else s.push(await foto(f))}
 const bilder=s.filter(x=>x.bild);
 if(bilder.length){
  const T=await import(ORT+'tesseract.esm.min.js'),mod=T.default||T;let n=0;
  const w=await mod.createWorker('deu',1,{workerPath:ORT+'worker.min.js',corePath:ORT+'tesseract-core-simd-lstm.wasm.js',langPath:ORT.slice(0,-1),workerBlobURL:false,cacheMethod:'none',gzip:true,
   logger:m=>{if(m.status==='recognizing text')melde(`Seite ${n} von ${bilder.length} wird gelesen, ${Math.round(m.progress*100)} %`)}});
  const weg=()=>w.terminate();signal.addEventListener('abort',weg);
  try{abbruch(signal);await w.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});
   for(const x of bilder){n++;const lesen=w.recognize(x.bild,{rotateAuto:true},{blocks:true});
    const r=await Promise.race([lesen,new Promise((_,j)=>signal.addEventListener('abort',()=>j(new DOMException('Abgebrochen','AbortError')),{once:true}))]);
    x.woerter=(r.data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words.map(o=>({t:o.text,c:o.confidence,x0:o.bbox.x0,x1:o.bbox.x1,y0:o.bbox.y0,y1:o.bbox.y1})))));x.bild=null}}
  finally{signal.removeEventListener('abort',weg);await w.terminate()}}
 return s.map(x=>x.woerter)}
