export const defaults = Object.freeze({
  recipientName:'親愛的你',senderName:'遠方的朋友',message:'願這座小鎮的燈火，陪你度過溫暖的冬夜。',
  snow:.56,warmth:.82
});
const bounded=(value,fallback)=>Number.isFinite(value)?Math.max(0,Math.min(1,value)):fallback;
export function settingsFrom(input={}) {
  function field(k,alias,limit){
    const v=input[k]??input[alias]??defaults[k];
    return Array.from(String(v).replace(/\r\n?/g,'\n')).slice(0,limit).join('');
  }
  return {recipientName:field('recipientName','to',40),senderName:field('senderName','from',40),message:field('message','message',180),
    snow:bounded(input.snow,defaults.snow),warmth:bounded(input.warmth,defaults.warmth)};
}
export function shareHash(settings) {
  const s=settingsFrom(settings);
  return '#view/1?'+new URLSearchParams({to:s.recipientName,from:s.senderName,message:s.message,snow:String(s.snow),warmth:String(s.warmth)});
}
export function readHash(hash) {
  const p=new URLSearchParams(hash.split('?')[1]||'');
  const input=Object.fromEntries(p);
  for(const k of ['snow','warmth'])if(p.has(k))input[k]=Number(p.get(k));
  return settingsFrom(input);
}

