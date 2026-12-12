import work from "../works/lantern/work.js";
import { defaults, settingsFrom, shareHash } from "../works/lantern/settings.js";
import { renderEmail, plainEmail } from "../works/lantern/email/render.js";
import { composeCard, fontReady } from "../works/lantern/card.js";
import { createDelivery } from "../src/features/mail/delivery.js";
import { googleAuthorization, loadGoogleIdentity } from "../src/features/mail/oauth.js";

const lantern = { ...work, settingsFrom, shareHash, renderEmail, plainEmail };
const form = document.querySelector("#editor");
const fields = form.elements;
const review = document.querySelector("#review");
const previewHost = review.querySelector("#email-preview");
const confirm = document.querySelector("#confirm");
const edit = document.querySelector("#edit");
const status = document.querySelector("#status");
let authorize, loading, posterUsed, readyMessage;
fields.to.value = defaults.recipientName;
fields.from.value = defaults.senderName;
fields.message.value = defaults.message;
fields.warmth.value = defaults.warmth;
fields.siteUrl.value = import.meta.env.VITE_PUBLIC_SITE_URL || "";
fields.clientId.value = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
document.querySelector("#config").open = !fields.siteUrl.value || !fields.clientId.value;

const labels = { idle: "", validating: "正在檢查郵件欄位。", preparing: "正在產生個人化賀卡。",
  ready: "請核對收件地址、主旨及賀卡。", authorizing: "等待 Google 授權。",
  sending: "正在向 Gmail 提交郵件，請保持頁面開啟。" };
const delivery = createDelivery({ onState(state, message) {
  status.dataset.state = state;
  status.textContent = message || (["ready", "preview"].includes(state) && readyMessage) || labels[state] || "";
  form.querySelector("fieldset").disabled = state !== "idle";
  confirm.disabled = state !== "ready" || !authorize;
  edit.hidden = ["idle", "sending", "validating"].includes(state);
  edit.textContent = ["sent", "unknown"].includes(state) ? "開始另一封郵件" : "返回編輯";
  if (state === "sending") window.addEventListener("beforeunload", beforeUnload);
  else window.removeEventListener("beforeunload", beforeUnload);
} });
function beforeUnload(event) {
  event.preventDefault();
  event.returnValue = "";
}

async function capture(settings, signal) {
  const { createLantern } = await work.loadScene();
  signal.throwIfAborted();
  let scene;
  try {
    scene = await createLantern(document.querySelector("#capture"), { settings, signal, autoplay: false, quality: "low" });
    return await scene.captureStill({ personalized: true });
  } catch (error) {
    signal.throwIfAborted();
    // The work's own card compositor can also use its released poster.
    const poster = new Image();
    poster.src = work.art;
    await Promise.all([poster.decode(), fontReady()]);
    signal.throwIfAborted();
    posterUsed = true;
    const canvas = composeCard(poster, 1440, 1080, settings);
    return await new Promise((resolve, reject) => canvas.toBlob(blob =>
      blob ? resolve(blob) : reject(error), "image/png"));
  } finally { scene?.dispose(); }
}

function previewImage(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error("無法顯示賀卡預覽。"));
    reader.readAsDataURL(blob);
  });
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (delivery.state !== "idle") return;
  const { clientId, siteUrl, ...data } = Object.fromEntries(new FormData(form));
  data.warmth = Number(data.warmth);
  loading = new AbortController();
  const { signal } = loading;
  posterUsed = false;
  async function showPreview(mail) {
    const image = await previewImage(mail.image);
    if (signal.aborted) return;
    const frame = document.createElement("iframe");
    frame.title = "寄送的 HTML 郵件";
    frame.setAttribute("sandbox", "");
    frame.referrerPolicy = "no-referrer";
    frame.srcdoc = mail.html.replace('src="cid:' + mail.cid + '"', 'src="' + image + '"');
    previewHost.replaceChildren(frame);
    review.querySelector("pre").textContent = mail.plain;
    document.querySelector("#envelope").textContent = "收件者　" + mail.email + "\n主旨　" + mail.subject;
    review.hidden = false;
    review.scrollIntoView();
    const note = posterUsed ? "靜態圖採用作品備援封面，燈光微調會套用至展示連結。" : "";
    if (!siteUrl || !clientId.trim()) {
      readyMessage = note + (siteUrl ? "預覽已完成。設定 OAuth Client ID 後即可測試授權寄送。" :
        "目前為本機預覽。請在環境設定填妥正式網址及 OAuth Client ID，再準備寄送。");
      return;
    }
    status.textContent = note + "正在載入 Google 授權元件。";
    const api = await loadGoogleIdentity();
    if (signal.aborted) return;
    authorize = googleAuthorization(api, clientId);
    readyMessage = note + labels.ready;
  }
  await delivery.prepare(lantern, data, { siteUrl, localPreviewBase: new URL("../", location.href),
    captureStill: settings => capture(settings, signal), showPreview });
});
confirm.addEventListener("click", () => { if (authorize) void delivery.confirm(authorize); });
function backToEdit() {
  if (!delivery.reset()) return;
  loading?.abort();
  authorize = undefined;
  review.hidden = true;
  previewHost.replaceChildren();
  review.querySelector("pre").textContent = "";
  document.querySelector("#envelope").textContent = "";
}
edit.addEventListener("click", backToEdit);
window.addEventListener("pagehide", () => {
  if (["preparing", "ready", "preview", "authorizing"].includes(delivery.state)) backToEdit();
});
