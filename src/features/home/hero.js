import { stage, header, mark, icon } from "../../app/markup.js";

// Load the appropriate time-zero still while the illustration is on screen.
// Each work uses the same portrait breakpoint as its live camera.
export function prepareFirstFrame(stage, work) {
  let picture = stage.querySelector(".first-frame");
  if (picture && picture.dataset.work !== work.key) {
    picture.remove();
    picture = null;
  }
  if (!work.firstFrame) return;
  if (!picture) {
    stage.insertAdjacentHTML("afterbegin", `<picture class="first-frame" data-work="${work.key}">
      <source media="(aspect-ratio < ${work.firstFrame.portraitAspect})" srcset="${work.firstFrame.portrait}">
      <img src="${work.firstFrame.wide}" alt="">
    </picture>`);
    picture = stage.firstElementChild;
  }
  return picture.querySelector("img");
}
function reel(w, works, hold) {
  const dots = works
    .map(
      (work) =>
        `<button type="button" class="scene-dot" data-scene="${work.id}" aria-label="切換至${work.title}" aria-current="${work.id === w.id}" tabindex="${work.id === w.id ? 0 : -1}"><span></span></button>`,
    )
    .join("");
  return `<footer class="scene-dock"><div class="scene-dots" role="group" aria-label="切換作品">${dots}</div><button type="button" class="hold" data-act="hold" aria-label="${hold ? "繼續輪播" : "暫停輪播"}">${icon(hold ? "play" : "pause", 14)}</button><a class="descend" href="#index" aria-label="向下瀏覽風景目錄">${icon("down", 21)}</a></footer>`;
}
export function hero(w, works, hold) {
  return `${stage(w)}${header()}<button class="arrow prev" data-act="prev" aria-label="上一件作品">${icon("left")}</button><button class="arrow next" data-act="next" aria-label="下一件作品">${icon("right")}</button><div class="caption" aria-live="off">${mark(w)}<h1>${w.title}</h1><div class="english">${w.en}</div><a class="enter" href="#mail/${w.id}">${icon("mail", 17)} 展開這張賀卡 ${icon("open", 14)}</a></div>${reel(w, works, hold)}`;
}

export function updateHero(hero, prev, next, posterTransition) {
  const dotFocused = document.activeElement?.matches(".scene-dot");
  const stage = hero.querySelector(".stage");
  stage.dataset.landscape = next.key;
  stage.style.backgroundImage = `url("${next.art}")`;
  hero.querySelector(".record").outerHTML = mark(next);
  hero.querySelector("h1").textContent = next.title;
  hero.querySelector(".english").textContent = next.en;
  hero.querySelector(".enter").href = `#mail/${next.id}`;
  hero.querySelectorAll(".scene-dot").forEach((dot) => {
    const active = Number(dot.dataset.scene) === next.id;
    dot.setAttribute("aria-current", String(active));
    dot.tabIndex = active ? 0 : -1;
    if (active && dotFocused) dot.focus({ preventScroll: true });
  });
  hero.querySelector(".old-frame")?.remove();
  if (!posterTransition) return;
  const fade = document.createElement("div");
  fade.className = "old-frame";
  fade.dataset.landscape = prev.key;
  fade.style.backgroundImage = `url("${prev.art}")`;
  hero.prepend(fade);
  setTimeout(() => fade.remove(), 650);
}
