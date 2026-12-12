import { esc } from "../../app/markup.js";
import { recipientUrl } from "../correspondence/recipient-link.js";

export function postcardMail(work) {
  const { paper = "#fff7ed", ink = "#583443", desk = "#eee2da" } = work.stationery || {};

  return {
    id: work.id,
    settingsFrom: ({ to, from, message, showFooter }) => ({
      recipientName: to, senderName: from, message, showFooter,
    }),
    shareHash: s => recipientUrl(work, { to: s.recipientName, from: s.senderName, message: s.message }),
    plainEmail: (s, url) => [s.recipientName, s.message, s.senderName,
      ...(s.showFooter ? ["Dearscape · Correspondence Nº " + work.num] : []),
      "欣賞《" + work.title + "》", url].join("\n\n"),
    renderEmail(s, { image, url }) {
      return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(work.title)}</title></head>
<body style="margin:0;background:${desk};color:${ink};font-family:Georgia,PMingLiU,serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:${paper};color:${ink};overflow-wrap:anywhere">
<tr><td><img src="${image}" alt="${esc([s.recipientName, s.message, s.senderName, ...(s.showFooter ? ['Dearscape · Correspondence Nº ' + work.num] : [])].join('　'))}" width="600" style="width:100%;height:auto;display:block"></td></tr>
<tr><td align="left" style="padding:24px 6%;line-height:1.65"><a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="color:${ink}">欣賞《${esc(work.title)}》　→</a></td></tr></table></td></tr></table></body></html>`;
    },
  };
}
