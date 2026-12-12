import schema from './settings.schema.json' with {type:'json'};
export const defaults=Object.freeze(Object.fromEntries(Object.entries(schema.properties).map(([key,v])=>[key,v.default])));
export function settingsFrom(input={}){
  const text=(key,alias)=>Array.from(String(input[key]??input[alias]??defaults[key]).replace(/\r\n?/g,'\n')).slice(0,schema.properties[key].maxLength).join('');
  return {recipientName:text('recipientName','to'),senderName:text('senderName','from'),message:text('message','message'),warmth:Number.isFinite(input.warmth)?Math.max(0,Math.min(1,input.warmth)):defaults.warmth};
}
export function shareHash(data){const s=settingsFrom(data);return '#view/3?'+new URLSearchParams({to:s.recipientName,from:s.senderName,message:s.message,warmth:String(s.warmth)});}
export function readHash(hash){const p=new URLSearchParams(hash.split('?')[1]||'');return settingsFrom({...Object.fromEntries(p),warmth:p.has('warmth')?Number(p.get('warmth')):defaults.warmth});}
