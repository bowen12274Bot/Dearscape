import { esc, icon, mark, header, stage } from "../../app/markup.js";
import { draft } from "./drafts.js";
import { recipientUrl, readGreeting } from "./recipient-link.js";
import { editorMarkup, cardFace } from "./editor-markup.js";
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
  const d = readGreeting(w, q);
  return `<section class="hero recipient">${stage(w)}${header("返回首頁")}
    <div class="caption">${mark(w)}
      <h1 class="dedication">${esc(d.to)}</h1>
      <p class="wish">${esc(d.message)}</p>
      <div class="signature">— ${esc(d.from)}</div>
      <a class="enter" href="#home">也試試看製作自己的賀卡 ${icon("open", 14)}</a>
    </div></section>`;
}

export { sheet, presentation };

// Loading a recipient scene has a shorter lifetime than the page or its editor drafts.
export function mountRecipient(host, work) {
  let closed = false, dispose;
  if (host && work.moving) {
    work.loadScene().then(module => {
      if (!closed) dispose = module.mountScene(host, work);
    }).catch(() => { /* The poster stays visible. */ });
  }
  return () => { closed = true; dispose?.(); };
}
