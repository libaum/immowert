// Datei speichern: im Programm über den Speichern-Dialog, im Browser als Download. Liefert Text für die Anzeige oder null bei Abbruch.
export async function sichereDatei(name,inhalt,typ){
 const b=typeof inhalt==='string'?new TextEncoder().encode(inhalt):inhalt,t=globalThis.__TAURI__;
 if(t){const p=await t.core.invoke('speichern',{name,daten:Array.from(b)});return p&&`Gespeichert: ${p}`}
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([b],{type:typ}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1e4);return'Heruntergeladen: '+name}
export const dateiname=(...t)=>t.filter(Boolean).join(' ').replace(/[^\p{L}\p{N} ._-]+/gu,'-').replace(/\s+/g,' ').trim().slice(0,100);
