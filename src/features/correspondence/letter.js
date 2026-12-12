import { esc, icon, mark, header, stage } from "../../app/markup.js";
const drafts = new Map();
const draft = (w) => {
  if (!drafts.has(w.id))
    drafts.set(w.id, {
      to: "親愛的你",
      from: "遠方的朋友",
      message: w.wish,
      email: "",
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
function stationary(w, data) {
  return `<article class="letter" aria-label="${esc(w.title)}明信片">
    <div class="still"><img src="${w.art}" alt="${esc(w.title)}靜態場景"></div>
    <div class="writing"><span class="to" data-out="to">${esc(data.to)}</span><p data-out="message">${esc(data.message)}</p><span class="from" data-out="from">${esc(data.from)}</span></div>
    <footer${data.showFooter ? "" : " hidden"}><span>Dearscape</span><small>Correspondence Nº ${w.num}</small></footer>
  </article>`;
}
function field(key, label, value, options = "") {
  return `<label>${label}<input name="${key}" value="${esc(value)}" ${options}></label>`;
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
function sheet(w, editing) {
  const data = draft(w);
  const navigation = header("風景目錄");
  const preview = `<div class="paper-wrap">${stationary(w, data)}${editing ? "" : `<div class="mail-links"><a href="${esc(recipientUrl(w, data))}">${icon("play", 15)} 欣賞動態賀卡</a><a href="#home">前往 Dearscape ${icon("open", 13)}</a></div>`}</div>`;
  if (editing) {
    return `<div class="desk editing-desk" ${stationeryStyle(w)}><div class="workspace">${preview}
      <section class="notes"><p class="english" lang="en">${esc(w.en)}</p><h1>${esc(w.title)}</h1>
        <form id="edit-form">
          ${field("to", "收件人稱呼", data.to, 'maxlength="40" required')}
          <label>祝福文字<textarea name="message" maxlength="180" rows="3" required>${esc(data.message)}</textarea></label>
          ${field("from", "署名", data.from, 'maxlength="40" required')}
          ${field("email", "收件者 Email", data.email, 'type="email" required maxlength="254" placeholder="name@example.com" autocomplete="off"')}
          <label class="footer-option"><input type="checkbox" name="showFooter" ${data.showFooter ? "checked" : ""}>顯示底部落款（Dearscape 與作品編號）</label>
          <div class="editor-actions"><button class="primary" type="submit">預覽模擬寄送 ${icon("right", 16)}</button><a class="quiet" href="#mail/${w.id}">返回賀卡範例</a></div>
        </form>
      </section></div></div>`;
  }
  return `<div class="desk" ${stationeryStyle(w)}>${navigation}<div class="workspace">${preview}<section class="notes">${mark(w)}<p class="english">The correspondence</p><h1>靜態郵件範例</h1><p class="prose">收件人打開郵件時，會先看到這張靜態賀卡，也能循連結走進動態風景。</p><a class="primary" href="#edit/${w.id}">選用這張賀卡 ${icon("right", 16)}</a><a class="quiet" href="#index">回目錄挑選</a></section></div></div>`;
}
function confirmDialog(app, current) {
  const data = draft(current);
  const dlg = document.createElement("dialog");
  dlg.innerHTML = `<p class="english">Delivery preview</p><h2>確認模擬寄送</h2><p>收件人　${esc(data.to)}<br>${esc(data.email)}</p><p>此原型只預演收件流程，不會寄出郵件。</p><button class="primary" data-act="confirm">確認模擬並欣賞 ${icon("right", 16)}</button><button class="quiet" data-act="cancel">返回修改</button>`;
  (app.querySelector(".editing-desk[data-stationery]") ?? app).append(dlg);
  dlg.addEventListener("close", () => dlg.remove(), { once: true });
  dlg.showModal();
}
function presentation(w, q) {
  const d = {};
  const defaults = draft(w);
  for (const k of ["to", "from", "message"])
    d[k] = (q.get(k) ?? defaults[k]).slice(0, k === "message" ? 180 : 40);
  return `<section class="hero recipient">${stage(w)}${header("返回首頁")}<div class="caption">${mark(w)}<p class="dedication">${esc(d.to)}</p><h1>${w.title}</h1><p class="wish">${esc(d.message)}</p><div class="signature">— ${esc(d.from)}</div><a class="enter" href="#home">挑選一張自己的賀卡 ${icon("open", 14)}</a></div></section>`;
}

export { draft, recipientUrl, sheet, confirmDialog, presentation };
