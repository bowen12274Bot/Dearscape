import { createDelivery } from "./delivery.js";
import { googleAuthorization, loadGoogleIdentity } from "./oauth.js";
import { postcardImage, postcardMail } from "./postcard.js";

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
const publicRoot = import.meta.env.VITE_PUBLIC_SITE_URL?.trim();
const configured = Boolean(clientId && publicRoot);

export function reviewMail(work, draft) {
  if (document.querySelector(".mail-review[open]")) return;
  const dialog = document.createElement("dialog");
  dialog.className = "mail-review";
  dialog.setAttribute("aria-labelledby", "mail-review-title");
  dialog.style.backgroundColor = work.stationery?.paper || "#fff7ed";
  dialog.style.color = work.stationery?.ink || "#583443";
  dialog.innerHTML = `<h2 id="mail-review-title">寄送預覽</h2><p class="envelope"></p>
    <iframe title="收件者將看到的郵件" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" hidden></iframe>
    <p role="status"></p><div class="editor-actions"><button class="primary" data-send hidden>以 Gmail 授權並寄送</button>
    <button data-act="confirm" hidden>欣賞收件者畫面</button><button data-back>返回修改</button></div>`;
  const frame = dialog.querySelector("iframe"), status = dialog.querySelector('[role="status"]');
  const send = dialog.querySelector("[data-send]"), view = dialog.querySelector("[data-act=confirm]");
  const back = dialog.querySelector("[data-back]");
  const subject = "Dearscape｜" + work.title;
  const snapshot = { ...draft, subject };
  dialog.querySelector(".envelope").textContent = "收件者　" + snapshot.email + "\n主旨　" + subject;
  const loading = new AbortController();
  let authorize, recipientHash;
  const labels = {
    preparing: "正在準備賀卡圖片。", preview: "目前為本機預覽，尚未啟用 Gmail 寄送。",
    ready: "請核對收件地址與賀卡，再授權寄送。", authorizing: "等待 Google 授權。",
    sending: "正在向 Gmail 提交郵件，請保持頁面開啟。",
  };
  const delivery = createDelivery({ onState(state, message) {
    dialog.dataset.state = state;
    status.textContent = message || labels[state] || "";
    send.hidden = !authorize || !["ready", "authorizing", "sending"].includes(state);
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
  send.onclick = () => { if (authorize) void delivery.confirm(authorize); };
  document.body.append(dialog);
  dialog.showModal();
  void delivery.prepare(postcardMail(work), snapshot, {
    siteUrl: configured ? publicRoot : "", localPreviewBase: new URL("./", location.href),
    captureStill: () => postcardImage(work.art, loading.signal),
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
      if (configured) {
        status.textContent = "正在準備 Google 授權元件。";
        const api = await loadGoogleIdentity();
        loading.signal.throwIfAborted();
        authorize = googleAuthorization(api, clientId);
      }
    },
  });
}
