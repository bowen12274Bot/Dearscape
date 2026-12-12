import {settingsFrom} from '../works/lantern/settings.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderEmail(data,{image='cid:greeting-card',url}){
  if(!url)throw Error('請提供收件者網址');
  const s=settingsFrom(data),lines=v=>esc(v).replace(/\n/g,'<br>');
  return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>萬家燈火 · Dearscape</title></head><body style="margin:0;background:#271c20"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 8px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:660px;background:#40272a;color:#f7e8d2;font-family:Georgia,PMingLiU,serif;overflow-wrap:anywhere"><tr><td style="padding:21px 6%;border-top:3px solid #bf884d;color:#edc597;font-size:21px">Dearscape　·　新春來信</td></tr><tr><td><img src="${esc(image)}" width="660" style="width:100%;height:auto;display:block" alt="萬家燈火個人化賀卡，紅燈籠照亮雨後的老街"></td></tr><tr><td style="padding:18px 6%;line-height:1.75;word-break:break-word"><p>${lines(s.recipientName)}</p><p>${lines(s.message)}</p><p style="text-align:right">— ${lines(s.senderName)}</p><p><a style="color:#ffd099" href="${esc(url)}">走進萬家燈火　→</a></p></td></tr></table></td></tr></table></body></html>`;
}
export function plainEmail(data,url){const s=settingsFrom(data);return [s.recipientName,'',s.message,'',s.senderName,'','走進萬家燈火',url].join('\n');}
