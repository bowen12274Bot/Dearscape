import { esc } from "../../app/markup.js";
import { recipientUrl } from "../correspondence/letter.js";

// Encode the same centered 8:5 crop as the editor in an inline mail attachment.
export async function postcardImage(src, signal) {
  const image = new Image();
  image.src = src;
  await image.decode();
  signal.throwIfAborted();
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(1280, image.naturalWidth, Math.floor(image.naturalHeight * 1.6));
  canvas.height = Math.round(canvas.width / 1.6);
  const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
  const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
  canvas.getContext("2d").drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) :
    reject(Error("賀卡圖片未能產生，請返回再試一次。")), "image/jpeg", 0.94));
}

export function postcardMail(work) {
  const { paper = "#fff7ed", ink = "#583443", desk = "#eee2da", rule = "#c4a7ab" } = work.stationery || {};
  const lines = value => esc(value).replace(/\r\n?|\n/g, "<br>");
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
<tr><td><img src="${image}" alt="${esc(work.title)}" width="600" style="width:100%;height:auto;display:block"></td></tr>
<tr><td align="left" style="padding:24px 6%;line-height:1.65"><p>${lines(s.recipientName)}</p><p style="font-size:21px">${lines(s.message)}</p><p style="text-align:right">${lines(s.senderName)}</p>
${s.showFooter ? `<p style="border-top:1px solid ${rule};padding-top:12px;font-size:13px;font-style:italic">Dearscape　·　Correspondence Nº ${work.num}</p>` : ""}
<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="color:${ink}">欣賞《${esc(work.title)}》　→</a></td></tr></table></td></tr></table></body></html>`;
    },
  };
}
