import { crest, icon, policyLinks } from "../../app/markup.js";
import "./entrance.css";

export function preferredMode() {
  try {
    const saved = localStorage.getItem("dearscape-display");
    if (["static", "3d"].includes(saved)) return saved;
  } catch { /* Storage can be unavailable in private browsing. */ }
  return matchMedia("(prefers-reduced-motion: reduce)").matches ? "static" : "3d";
}

export function saveMode(mode) {
  try { localStorage.setItem("dearscape-display", mode); } catch {}
}

export function entrance(work, { enter, retry, usePoster }) {
  const dialog = document.createElement("dialog");
  dialog.className = "entrance";
  dialog.setAttribute("aria-label", "進入 Dearscape");
  dialog.style.setProperty("--opening-art", `url("${work.art}")`);
  dialog.innerHTML = `<div class="opening-center">${crest}
    <div class="opening-wordmark" lang="en">Dearscape</div>
    <div class="opening-status" role="status"></div></div>
    <button type="button" class="opening-enter" aria-label="進入 Dearscape 並開始放映" disabled></button>
    <button type="button" class="display-mode opening-static" data-static
      aria-label="這次先看靜態圖片" title="這次先看靜態圖片">${icon("picture", 19)}</button>
    <div class="opening-options"><button type="button" data-retry hidden>重新準備</button></div>${policyLinks}`;
  const primary = dialog.querySelector(".opening-enter");
  const status = dialog.querySelector('[role="status"]');
  const alternative = dialog.querySelector("[data-static]");
  const again = dialog.querySelector("[data-retry]");
  dialog.tabIndex = -1;
  dialog.addEventListener("cancel", event => event.preventDefault());
  primary.onclick = enter;
  alternative.onclick = usePoster;
  again.onclick = retry;
  status.textContent = `正在準備《${work.title}》…`;
  dialog.dataset.state = "loading";
  document.body.append(dialog);
  dialog.showModal();
  dialog.focus();
  return {
    ready() {
      dialog.dataset.state = "ready";
      status.textContent = "點擊畫面開始放映";
      primary.disabled = false;
      if (document.activeElement === dialog) primary.focus({preventScroll:true});
    },
    failed() {
      dialog.dataset.state = "error";
      primary.disabled = true;
      status.textContent = "3D 場景暫時無法載入";
      again.hidden = false;
      again.focus();
    },
    close() { dialog.close(); dialog.remove(); },
  };
}
