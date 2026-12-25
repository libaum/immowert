// Zahlen lesen und deutsch formatieren
export function num(s,factor){s=String(s).replace(/[\s€]/g,'');if(!s)return null;
 if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
 else if(!factor&&/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 return /^\d*\.?\d+$/.test(s)?+s:NaN}
export const de=(x,n=0)=>x.toLocaleString('de-DE',{minimumFractionDigits:n,maximumFractionDigits:n});
export const eu=x=>de(x)+' €';
export const eu2=x=>de(x,2)+' €';
export const fr=x=>x.toLocaleString('de-DE',{maximumFractionDigits:3});
