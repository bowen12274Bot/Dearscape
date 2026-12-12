import { esc, icon, mark, header, stage } from "../../app/markup.js";
import { defaultLayout } from "./card-face.js";
import { editorMarkup, cardFace } from "./editor-markup.js";
const drafts = new Map();
const greeting = (w) => ({ to: "親愛的你", from: "遠方的朋友", message: w.wish });
const draft = (w) => {
  if (!drafts.has(w.id))
    drafts.set(w.id, {
      ...greeting(w),
      email: "",
      subject: "Dearscape｜" + w.title,
      layout: defaultLayout(),
      showFooter: true,
    });
  return drafts.get(w.id);
};
function recipientUrl(w, data) {
  const p = new URLSearchParams({
    to: data.to,
    from: data.from,
    message: data.message,
  });
  return `#view/${w.id}?${p}`;
}
// Measure the unscaled columns so fitting the preview never changes its line breaks.
export function fitEditor(workspace) {
  const columns = Array.from(workspace.children);
  function fit() {
    for (const column of columns) {
      const scale = Math.min(1, workspace.clientHeight / (column.offsetHeight || 1));
      column.style.setProperty("--editor-scale", scale);
    }
  }
  fit();
  const observer = new ResizeObserver(fit);
  for (const box of [workspace, ...columns]) observer.observe(box);
  return () => observer.disconnect();
}
function stationeryStyle(work) {
  if (!work.stationery) return "";
  const colors = Object.entries(work.stationery).map(([role, color]) => {
    const property = role.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase());
    return `--editor-${property}:${color}`;
  });
  return `data-stationery="${work.key}" style="${colors.join(";")}"`;
}
function sheet(w, editing, returnHash) {
  const data = draft(w);
  const navigation = header("風景目錄");
  if (editing) return editorMarkup(w,data,returnHash,stationeryStyle(w));
  const preview = `<div class="paper-wrap">${cardFace(w,data,false)}<div class="mail-links"><a href="${esc(recipientUrl(w, data))}">${icon("play",15)} 欣賞動態賀卡</a><a href="#home">前往 Dearscape ${icon("open",13)}</a></div></div>`;
  return `<div class="desk" ${stationeryStyle(w)}>${navigation}<div class="workspace">${preview}<section class="notes">${mark(w)}<p class="english">The correspondence</p><h1>靜態郵件範例</h1><p class="prose">收件人打開郵件時，會先看到這張靜態賀卡，也能循連結走進動態風景。</p><a class="primary" href="#edit/${w.id}">選用這張賀卡 ${icon("right", 16)}</a><a class="quiet" href="#index">回目錄挑選</a></section></div></div>`;
}
function presentation(w, q) {
  const d = {};
  const defaults = greeting(w);
  for (const k of ["to", "from", "message"])
    d[k] = (q.get(k) ?? defaults[k]).slice(0, k === "message" ? 180 : 40);
  return `<section class="hero recipient">${stage(w)}${header("返回首頁")}
    <div class="caption">${mark(w)}
      <h1 class="dedication">${esc(d.to)}</h1>
      <p class="wish">${esc(d.message)}</p>
      <div class="signature">— ${esc(d.from)}</div>
      <a class="enter" href="#home">也試試看製作自己的賀卡 ${icon("open", 14)}</a>
    </div></section>`;
}

export { draft, recipientUrl, sheet, presentation };
