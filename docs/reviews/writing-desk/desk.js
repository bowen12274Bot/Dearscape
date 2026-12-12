const $ = selector => document.querySelector(selector);
const surface = $(".surface");
const cardForm = $("#card-form");
const mailForm = $("#mail-form");
const labels = {to:"稱呼", message:"祝福文字", from:"署名"};
const lines = [...surface.querySelectorAll(".line")];
const settings = {
  to: {x:.07, y:.70, size:20, family:"serif"},
  message: {x:.07, y:.82, size:26, family:"serif"},
  from: {x:.93, y:.95, size:18, family:"serif"},
};
let selected = null;
let drag = null;
const clamp = value => Math.min(1,Math.max(0,value));

function paint(line) {
  const s = settings[line.dataset.key];
  line.style.setProperty("--x", s.x * 100 + "%");
  line.style.setProperty("--y", s.y * 100 + "%");
  line.style.fontSize = s.size / 5.2 + "cqw"; // Nominal pixels on a 520px-wide card.
  line.style.fontFamily = "var(--" + s.family + ")";
  line.style.fontWeight = s.bold ? "700" : "400";
  line.style.fontStyle = s.italic ? "italic" : "normal";
}
function select(line) {
  selected = line;
  for (const item of lines) item.setAttribute("aria-pressed", String(item === line));
  $(".tools").hidden = !line;
  $("#hint").hidden = Boolean(line);
  if (!line) return;
  const s = settings[line.dataset.key];
  $("#selection").textContent = labels[line.dataset.key];
  $("#family").value = s.family;
  $("#size").value = s.size;
  for (const key of ["bold","italic"]) $("#" + key).setAttribute("aria-pressed", String(Boolean(s[key])));
}
for (let n = 14; n <= 36; n += 2) $("#size").add(new Option(String(n), String(n)));
for (const line of lines) {
  const key = line.dataset.key;
  line.setAttribute("aria-label", "排版：" + labels[key]);
  paint(line);
  line.onclick = () => select(line);
  line.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    select(line);
    line.setPointerCapture(event.pointerId);
    const bounds = line.getBoundingClientRect();
    drag = {id:event.pointerId, dx:event.clientX - bounds.left, dy:event.clientY - bounds.top};
  };
  line.onpointermove = event => {
    if (!drag || event.pointerId !== drag.id || !line.hasPointerCapture(event.pointerId)) return;
    const box = surface.getBoundingClientRect(), s = settings[key];
    line.dataset.moved = "";
    s.x = clamp((event.clientX - box.left - drag.dx) / Math.max(1,box.width - line.offsetWidth));
    s.y = clamp((event.clientY - box.top - drag.dy) / Math.max(1,box.height - line.offsetHeight));
    paint(line);
  };
  line.onlostpointercapture = () => { drag = null; };
  line.onkeydown = event => {
    const delta = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[event.key];
    if (!delta) return;
    event.preventDefault();
    select(line);
    const s = settings[key], distance = event.shiftKey ? 10 : 1;
    if (!line.hasAttribute("data-moved")) {
      const box = surface.getBoundingClientRect(), bounds = line.getBoundingClientRect();
      s.x = (bounds.left - box.left) / Math.max(1, box.width - bounds.width);
      line.dataset.moved = "";
    }
    s.x = clamp(s.x + delta[0] * distance / Math.max(1,surface.clientWidth - line.offsetWidth));
    s.y = clamp(s.y + delta[1] * distance / Math.max(1,surface.clientHeight - line.offsetHeight));
    paint(line);
  };
  cardForm.elements[key].oninput = event => { line.textContent = event.target.value; };
}
for (const id of ["family","size","bold","italic"]) {
  const control = $("#" + id);
  control.addEventListener(control.tagName === "SELECT" ? "change" : "click", () => {
    if (!selected) return;
    const s = settings[selected.dataset.key];
    if (id === "size") s.size = Number(control.value);
    else if (id === "family") s.family = control.value;
    else s[id] = !s[id];
    paint(selected);
    select(selected);
  });
}
function finishType() {
  const line = selected;
  select(null);
  line?.focus({preventScroll:true});
}
$("#done").onclick = finishType;
$(".studio").addEventListener("keydown", e => {
  if (e.key === "Escape" && selected) finishType();
});
cardForm.elements.footer.onchange = e => { $(".paper footer").hidden = !e.target.checked; };

const picker = $("#pictures"), picture = $(".picture"), image = picture.querySelector("img");
let localImage = null, request = 0;
picture.onclick = () => {
  select(null);
  $(".error").textContent = "";
  picker.showModal();
};
$("#close-picker").onclick = () => picker.close();
picker.addEventListener("close", () => { request++; });
async function changeImage(source, alt, upload = false) {
  const token = ++request;
  const candidate = new Image();
  candidate.src = source;
  try {
    await candidate.decode();
    if (!picker.open || request !== token) return;
    image.src = source;
    image.alt = alt;
    if (localImage) URL.revokeObjectURL(localImage);
    localImage = upload ? source : null;
    picker.close();
  } catch {
    if (request === token) $(".error").textContent = "無法讀取圖片，請改選 JPG、PNG 或 WebP。";
  } finally {
    if (upload && source !== localImage) URL.revokeObjectURL(source);
  }
}
for (const button of picker.querySelectorAll("[data-art]")) {
  button.onclick = () => changeImage(button.querySelector("img").src, button.textContent.trim());
}
$(".upload input").onchange = e => {
  const file = e.target.files[0];
  if (file) void changeImage(URL.createObjectURL(file), file.name, true);
  e.target.value = "";
};

function showMail(open) {
  select(null);
  $(".card-fields").hidden = open;
  $(".mail-fields").hidden = !open;
  $(".tool-space").style.visibility = open ? "hidden" : "";
  for (const item of [picture,...lines]) item.disabled = open;
  $(open ? ".mail-fields h1" : ".card-fields h1").focus();
}
cardForm.onsubmit = e => { e.preventDefault(); showMail(true); };
$(".back").onclick = () => showMail(false);
$("#verify").onclick = e => {
  e.target.textContent = "寄件身分已驗證（模擬）";
  e.target.disabled = true;
  $("#review").disabled = false;
};
mailForm.onsubmit = e => {
  e.preventDefault();
  if ($("#review").disabled) return;
  $("#envelope").textContent = "收件者　" + mailForm.elements.email.value + "\n主旨　" + mailForm.elements.subject.value;
  $("#confirmation").returnValue = "";
  $("#confirmation").showModal();
};
$("#confirmation").onclose = e => {
  if (e.target.returnValue === "confirm") $("#delivery").textContent = "已完成模擬寄送。";
};
select(null);
