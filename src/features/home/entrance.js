import { crest } from "../../app/markup.js";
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

export function entrance(work, mode, { enter, retry, usePoster }) {
  const dialog = document.createElement("dialog");
  dialog.className = "entrance";
  dialog.setAttribute("aria-label", "進入 Dearscape");
  dialog.style.setProperty("--opening-art", `url("${work.art}")`);
  dialog.innerHTML = `<div class="opening-center">${crest}
    <div class="opening-wordmark" lang="en">Dearscape</div>
    <div class="opening-status" role="status"></div></div>
    <button type="button" class="opening-enter" aria-label="進入 Dearscape" disabled></button>
    <div class="opening-options"><button type="button" data-retry hidden>重新準備</button>
    <button type="button" data-static>切換至靜態圖片</button></div>`;
  const primary = dialog.querySelector(".opening-enter");
  const status = dialog.querySelector('[role="status"]');
  const alternative = dialog.querySelector("[data-static]");
  alternative.hidden = mode === "static";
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
      status.textContent = "點擊畫面進入 Dearscape";
      primary.disabled = false;
      if (document.activeElement === dialog) primary.focus({preventScroll:true});
    },
    failed() {
      dialog.dataset.state = "error";
      primary.disabled = true;
      status.textContent = mode === "3d" ? "3D 場景暫時無法載入" : "圖片暫時無法載入";
      again.hidden = false;
      again.focus();
    },
    close() { dialog.close(); dialog.remove(); },
  };
}
