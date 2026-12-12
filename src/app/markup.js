const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icons = {
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10"/>',
  picture: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 5-5 5 5 3-3 5 5"/><circle cx="15" cy="9" r="1"/>',
  left: '<path d="m14 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="M12 3v17m-7-7 7 7 7-7"/>',
  open: '<path d="M5 17 18 4M7 4h11v11"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 6 9 7 9-7"/>',
  play: '<path d="m8 5 11 7-11 7z"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
};
const icon = (key, size = 20) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
const star = `<svg class="crest" viewBox="0 0 36 36" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3"><path d="M18 2c1 11 5 15 16 16-11 1-15 5-16 16C17 23 13 19 2 18 13 17 17 13 18 2Z"/><path d="m7 7 5 5m12 12 5 5m0-22-5 5M7 29l5-5"/></g></svg>`;
const logo = () =>
  `<a class="brand" href="#home" aria-label="Dearscape 首頁">${star}Dearscape</a>`;
const stamp = (w) =>
  `<span class="stamp" aria-hidden="true"><span>${star}<small>DS · ${w.num}</small></span></span>`;
const mark = (w) =>
  `<span class="record">No. ${w.num}<i></i>${w.occasion}</span>`;
const header = (back = "") =>
  `<header>${logo()}${back ? `<a class="toplink" href="${back === "風景目錄" ? "#index" : "#home"}">${icon("left", 15)} ${back}</a>` : ""}</header>`;
const stage = (w) =>
  `<div class="stage" data-landscape="${w.key}" style="background-image:url('${w.art}')" aria-hidden="true"></div><div class="veil" aria-hidden="true"></div>`;

export { esc, icon, logo, star as crest, stamp, mark, header, stage };
