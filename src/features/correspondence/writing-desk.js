import { drawCard, fields } from "./card-face.js";
import { googleAuthorization, loadGoogleIdentity } from "../mail/oauth.js";
import { mailClientId, mailConfigured, reviewMail } from "../mail/review.js";

export function mountFace(root, work, data) {
  const canvas = root.querySelector("canvas"), image = root.querySelector(".photo-target img");
  const picture = root.querySelector(".photo-target"), targets = [...root.querySelectorAll(".type-target")];
  let geometry;
  function render() {
    geometry = drawCard(canvas,work,data,image);
    const {height,width,photoHeight,blocks} = geometry;
    picture.style.height = photoHeight / height * 100 + "%";
    canvas.setAttribute("aria-label", [data.to,data.message,data.from].join("　"));
    targets.forEach((target,i) => {
      const {x,y,w,h} = blocks[i];
      Object.assign(target.style,{left:x/width*100+"%",top:y/height*100+"%",width:w/width*100+"%",height:h/height*100+"%"});
    });
  }
  image.onload = render;
  render();
  async function capture(signal) {
    await image.decode();
    signal.throwIfAborted();
    render();
    return new Promise((resolve,reject) => canvas.toBlob(blob =>
      blob ? resolve(blob) : reject(Error("無法產生賀卡圖片。請返回重試。")), "image/png"));
  }
  return {render, capture, canvas, image, picture, targets, get geometry(){return geometry;}};
}

export function mountDesk(root, work, data) {
  const $ = selector => root.querySelector(selector);
  const face = mountFace($(".card-face"),work,data);
  const form = $("#edit-form"), envelope = $("#envelope-form"), picker = $(".art-picker");
  const status = $("[data-mail-status]"), verify = $("[data-authorize]"), review = envelope.querySelector('[type=submit]');
  let selection = null, drag = null, revision = 0, closed = false, grant = null, authorize = null;
  const clamp = v => Math.max(0,Math.min(1,v));
  function select(key) {
    selection = key;
    for (const target of face.targets) target.setAttribute("aria-pressed",String(target.dataset.key === key));
    $(".type-tools").hidden = !key;
    $("[data-hint]").hidden = Boolean(key);
    if (!key) return;
    const style = data.layout[key];
    $("[data-selection]").textContent = fields[key];
    for (const control of root.querySelectorAll("[data-type]")) {
      const field = control.dataset.type;
      if (control.tagName === "SELECT") control.value = style[field];
      else control.setAttribute("aria-pressed",String(style[field]));
    }
  }
  function place(block,x,y) {
    const {width,area} = face.geometry;
    data.layout[block.key].position = { x:clamp(x/Math.max(1,width-block.w)), y:clamp(y/Math.max(1,area-block.h)) };
    face.render();
  }
  for (const [i,target] of face.targets.entries()) {
    const key = target.dataset.key;
    target.onclick = () => select(key);
    target.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      select(key);
      const {x,y} = face.geometry.blocks[i];
      drag = {id:e.pointerId,x,y,clientX:e.clientX,clientY:e.clientY};
      target.setPointerCapture(e.pointerId);
    };
    target.onpointermove = e => {
      if (!drag || drag.id !== e.pointerId || !target.hasPointerCapture(e.pointerId)) return;
      const scale = face.geometry.width / face.canvas.getBoundingClientRect().width;
      place(face.geometry.blocks[i],drag.x+(e.clientX-drag.clientX)*scale,drag.y+(e.clientY-drag.clientY)*scale);
    };
    target.onlostpointercapture = () => { drag = null; };
    target.onkeydown = e => {
      const delta = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] }[e.key];
      if (!delta) return;
      e.preventDefault();
      select(key);
      const block = face.geometry.blocks[i], step = e.shiftKey ? 10 : 1;
      place(block,block.x + step*delta[0],block.y + step*delta[1]);
    };
  }
  function finishType() {
    const key = selection;
    select(null);
    face.targets.find(el=>el.dataset.key===key)?.focus({preventScroll:true});
  }
  $("[data-done]").onclick = finishType;
  root.onkeydown = e => { if (e.key === "Escape" && selection) finishType(); };
  for (const control of root.querySelectorAll("[data-type]")) {
    const field = control.dataset.type;
    control.addEventListener(control.tagName==="SELECT"?"change":"click", () => {
      if (!selection) return;
      const style = data.layout[selection];
      if (field==="family") style.family = control.value;
      else if (field==="size") style.size = Number(control.value);
      else style[field] = !style[field];
      face.render();
      select(selection);
    });
  }
  form.oninput = e => {
    const {name,value,checked} = e.target;
    if (name === "showFooter") data.showFooter = checked;
    else if (Object.hasOwn(fields,name)) data[name] = value;
    face.render();
  };
  face.picture.onclick = () => {
    select(null);
    picker.querySelector("[role=status]").textContent = "";
    for (const option of picker.querySelectorAll("[data-art]")) {
      option.setAttribute("aria-pressed", String(option.dataset.art === (data.image || work.art)));
    }
    picker.showModal();
  };
  picker.onclose = () => { revision++; };
  $("[data-close-picker]").onclick = () => picker.close();
  async function setArt(src, upload) {
    const candidate = new Image(), token = ++revision;
    candidate.src = src;
    let accepted = false;
    try {
      await candidate.decode();
      if (closed || !picker.open || revision !== token) return;
      const old = data.image;
      data.image = src;
      face.image.src = src;
      accepted = true;
      if (old?.startsWith("blob:")) URL.revokeObjectURL(old);
      picker.close();
    } catch {
      if (!closed && revision===token) picker.querySelector("[role=status]").textContent = "無法讀取圖片，請改選 JPG、PNG 或 WebP。";
    } finally {
      if (!accepted && upload) URL.revokeObjectURL(src);
    }
  }
  for (const option of picker.querySelectorAll("[data-art]")) option.onclick = () => setArt(option.dataset.art,false);
  picker.querySelector("[type=file]").onchange = e => {
    const file = e.target.files[0];
    if (file && ["image/jpeg","image/png","image/webp","image/gif","image/avif"].includes(file.type))
      void setArt(URL.createObjectURL(file),true);
    else if (file) picker.querySelector("[role=status]").textContent = "請選擇 JPG、PNG、WebP、GIF 或 AVIF 圖片。";
    e.target.value = "";
  };
  async function prepareAuthorization() {
    verify.disabled = true;
    try {
      authorize = googleAuthorization(await loadGoogleIdentity(),mailClientId);
      if (!closed) verify.textContent = "授權 Gmail 寄件帳號";
    } catch (err) {
      if (!closed) { status.textContent = err.message; verify.textContent = "重新載入 Gmail 授權"; }
    } finally { if (!closed) verify.disabled = false; }
  }
  function needsGrant() { return mailConfigured && !(grant && grant.expiresAt > Date.now()); }
  function showMail(open) {
    select(null);
    $("[data-card-step]").hidden = open;
    $("[data-mail-step]").hidden = !open;
    $(".tool-space").style.visibility = open ? "hidden" : "";
    for (const target of [face.picture,...face.targets]) target.disabled = open;
    $(open ? "[data-mail-step] h1":"[data-card-step] h1").focus({preventScroll:true});
    if (!open) return;
    review.disabled = needsGrant();
    verify.hidden = !mailConfigured;
    if (!mailConfigured) status.textContent = "預覽模式：可檢查收件畫面，尚未啟用 Gmail 寄送。";
    else if (needsGrant()) {
      status.textContent = "請授權要用來寄信的 Google 帳號。";
      if (!authorize) void prepareAuthorization();
    }
  }
  verify.onclick = async () => {
    if (!authorize) { await prepareAuthorization(); return; }
    grant = null;
    review.disabled = true;
    verify.disabled = true;
    try {
      const result = await authorize();
      if (closed) return;
      grant = result;
      status.textContent = "Gmail 已授權，請核對收件者與主旨。";
      verify.textContent = "重新選擇帳號";
    } catch (err) {
      grant = null;
      if (!closed) status.textContent = err.message;
    } finally {
      if (!closed) { verify.disabled = false; review.disabled = needsGrant(); }
    }
  };
  form.onsubmit = e => { e.preventDefault(); showMail(true); };
  $("[data-card-back]").onclick = () => showMail(false);
  envelope.oninput = e => { if (e.target.name) data[e.target.name] = e.target.value; };
  envelope.onsubmit = e => {
    e.preventDefault();
    if (needsGrant()) { showMail(true); return; }
    reviewMail(work,data,face.capture,grant);
  };
  select(null);
  return () => { closed = true; grant = null; revision++; face.image.onload = null; };
}
