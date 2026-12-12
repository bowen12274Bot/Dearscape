import { encodeMessage, validateEnvelope } from "./mime.js";
import { DeliveryUnknown, submitGmail } from "./gmail.js";

export function publicSite(value) {
  let url;
  try { url = new URL(value); } catch { /* Report an actionable configuration error below. */ }
  const host = url?.hostname.toLowerCase();
  if (!host || url.protocol !== "https:" || !host.includes(".") ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ||
      /\.(?:local|localhost|internal|test|invalid|example)$/.test(host) ||
      url.username || url.password || url.search || url.hash || !url.pathname.endsWith("/"))
    throw Error("請輸入正式公開的 HTTPS 網站根網址，包含專案路徑及結尾斜線。");
  return url;
}

// work supplies the existing settingsFrom/shareHash/renderEmail/plainEmail
// functions. captureStill receives only normalized settings, never the envelope.
export function createDelivery({ onState = () => {}, submit = submitGmail } = {}) {
  let state = "idle", revision = 0, prepared;
  function set(next, message = "") {
    state = next;
    onState(next, message);
  }
  function reset() {
    if (state === "sending") return false;
    revision++;
    prepared = undefined;
    set("idle");
    return true;
  }
  async function prepare(work, draft, { siteUrl, captureStill, showPreview, localPreviewBase }) {
    if (state !== "idle") return;
    const current = ++revision;
    set("validating");
    try {
      const { email, subject, ...cardSettings } = draft;
      validateEnvelope(email, subject);
      const previewOnly = !siteUrl && Boolean(localPreviewBase);
      const base = previewOnly ? new URL(localPreviewBase) : publicSite(siteUrl);
      const settings = Object.freeze(work.settingsFrom(cardSettings));
      if (![settings.recipientName, settings.senderName, settings.message].every(v => v.trim()))
        throw Error("請填寫收件人稱呼、祝福文字及署名。");
      const hash = work.shareHash(settings);
      if (!hash.startsWith("#view/" + work.id + "?")) throw Error("作品展示網址與選取的賀卡不符。");
      const url = new URL(hash, base).href;
      const cid = crypto.randomUUID() + "@dearscape.invalid";
      const html = work.renderEmail(settings, { image: "cid:" + cid, url });
      const plain = work.plainEmail(settings, url);
      set("preparing");
      const image = await captureStill(settings);
      if (current !== revision) return;
      const preview = Object.freeze({ email, subject, html, plain, image, cid, url });
      const raw = previewOnly ? undefined : await encodeMessage(preview);
      if (current !== revision) return;
      await showPreview?.(preview);
      if (current !== revision) return;
      prepared = raw;
      set(previewOnly ? "preview" : "ready");
      return preview;
    } catch (e) {
      if (current === revision) {
        prepared = undefined;
        set("failed", e.message);
      }
    }
  }
  async function confirm(authorize) {
    if (state !== "ready" || !prepared) return;
    const current = revision;
    try {
      set("authorizing");
      const grant = await authorize(); // Directly within the confirmation click.
      if (current !== revision) return;
      const raw = prepared;
      prepared = undefined;
      set("sending");
      await submit(raw, grant);
      set("sent", "郵件已提交寄送。");
    } catch (e) {
      if (current !== revision) return;
      prepared = undefined;
      set(e instanceof DeliveryUnknown ? "unknown" : e.name === "AbortError" ? "cancelled" : "failed", e.message);
    }
  }
  return { prepare, confirm, reset, get state() { return state; } };
}
