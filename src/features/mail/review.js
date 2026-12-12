import { createDelivery } from "./delivery.js";
import { postcardMail } from "./postcard.js";

export const mailClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
const publicRoot = import.meta.env.VITE_PUBLIC_SITE_URL?.trim();
export const mailConfigured = Boolean(mailClientId && publicRoot);

export function reviewMail(work, draft, capture, grant) {
  if (document.querySelector(".mail-review[open]")) return;
  const dialog = document.createElement("dialog");
  dialog.className = "mail-review";
  dialog.setAttribute("aria-labelledby", "mail-review-title");
  dialog.style.backgroundColor = work.stationery?.paper || "#fff7ed";
  dialog.style.color = work.stationery?.ink || "#583443";
  dialog.innerHTML = `<h2 id="mail-review-title">寄送預覽</h2><p class="envelope"></p>
    <iframe title="收件者將看到的郵件" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" hidden></iframe>
    <p role="status"></p><div class="editor-actions"><button class="primary" data-send hidden>確認以 Gmail 寄出</button>
    <button data-act="confirm" hidden>欣賞收件者畫面</button><button data-back>返回修改</button></div>`;
  const frame = dialog.querySelector("iframe"), status = dialog.querySelector('[role="status"]');
  const send = dialog.querySelector("[data-send]"), view = dialog.querySelector("[data-act=confirm]");
  const back = dialog.querySelector("[data-back]");
  const { to, from, message, email, subject, showFooter } = draft;
  const snapshot = { to, from, message, email, subject, showFooter };
  dialog.querySelector(".envelope").textContent = "收件者　" + email + "\n主旨　" + subject;
  const loading = new AbortController();
  let recipientHash;
  const labels = {
    preparing: "正在準備賀卡圖片。", preview: "目前為本機預覽，尚未啟用 Gmail 寄送。",
    ready: "請核對收件地址、主旨與賀卡，再確認寄送。", authorizing: "正在確認寄件授權。",
    sending: "正在向 Gmail 提交郵件，請保持頁面開啟。",
  };
  const delivery = createDelivery({ onState(state, message) {
    dialog.dataset.state = state;
    status.textContent = message || labels[state] || "";
    send.hidden = !grant || !["ready", "authorizing", "sending"].includes(state);
    send.disabled = state !== "ready";
    view.hidden = !recipientHash || !["ready", "preview", "sent", "unknown", "failed", "cancelled"].includes(state);
    back.disabled = state === "sending";
    back.textContent = ["sent", "unknown"].includes(state) ? "關閉" : "返回修改";
    if (state === "sending") window.addEventListener("beforeunload", beforeUnload);
    else window.removeEventListener("beforeunload", beforeUnload);
  } });
  function beforeUnload(event) { event.preventDefault(); event.returnValue = ""; }
  function dismiss() {
    if (!delivery.reset()) return;
    loading.abort();
    dialog.close();
    dialog.remove();
  }
  dialog.addEventListener("cancel", event => { event.preventDefault(); dismiss(); });
  window.addEventListener("hashchange", dismiss, { signal: loading.signal });
  window.addEventListener("pagehide", dismiss, { signal: loading.signal });
  back.onclick = dismiss;
  view.onclick = () => { dismiss(); location.hash = recipientHash; };
  send.onclick = () => {
    if (grant) void delivery.confirm(() => {
      if (grant.expiresAt <= Date.now()) throw Error("寄件授權已過期，請返回信件重新授權。");
      return grant;
    });
  };
  document.body.append(dialog);
  dialog.showModal();
  void delivery.prepare(postcardMail(work), snapshot, {
    siteUrl: mailConfigured ? publicRoot : "", localPreviewBase: new URL("./", location.href),
    captureStill: () => capture(loading.signal),
    async showPreview(mail) {
      const reader = new FileReader();
      const image = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(Error("無法顯示郵件圖片。"));
        reader.readAsDataURL(mail.image);
      });
      loading.signal.throwIfAborted();
      frame.srcdoc = mail.html.replace('src="cid:' + mail.cid + '"', 'src="' + image + '"');
      frame.hidden = false;
      recipientHash = new URL(mail.url).hash;
    },
  });
}
