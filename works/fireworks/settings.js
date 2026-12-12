import schema from './settings.schema.json' with {type:'json'};
export const defaults=Object.freeze(Object.fromEntries(Object.entries(schema.properties).map(([key,v])=>[key,v.default])));
export function settingsFrom(input={}){
  const text=(key,alias)=>Array.from(String(input[key]??input[alias]??defaults[key]).replace(/\r\n?/g,'\n')).slice(0,schema.properties[key].maxLength).join('');
  return {recipientName:text('recipientName','to'),senderName:text('senderName','from'),message:text('message','message'),brilliance:Number.isFinite(input.brilliance)?Math.max(0,Math.min(1,input.brilliance)):defaults.brilliance};
}
export function shareHash(data){const s=settingsFrom(data);return '#view/2?'+new URLSearchParams({to:s.recipientName,from:s.senderName,message:s.message,brilliance:String(s.brilliance)});}
export function readHash(hash){const p=new URLSearchParams(hash.split('?')[1]||'');return settingsFrom({...Object.fromEntries(p),brilliance:p.has('brilliance')?Number(p.get('brilliance')):defaults.brilliance});}
