import { Gallery } from "./rail.js";
import { settings as S } from "./config.js";

const chevron = (d) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4"><path d="${d < 0 ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"}"/></svg>`;
function roomMarkup(group, i, logo) {
  return `<section class="room gallery-room" data-room="${i + 1}" aria-labelledby="room-title-${i}" inert>
  <div class="atmosphere" aria-hidden="true"></div>
  <header>${logo()}</header>
  <div class="gallery-hall"><div class="room-name"><h2 id="room-title-${i}">${group.label}</h2><i lang="en">${group.en}</i></div>
  <div class="hanging"><button class="rail-arrow" data-shift="-1" aria-label="長廊向左">${chevron(-1)}</button>
  <div class="gallery-window"><div class="gallery-track"></div></div>
  <button class="rail-arrow" data-shift="1" aria-label="長廊向右">${chevron(1)}</button></div></div>
  </section>`;
}
export function deckMarkup(hero, groups, logo) {
  return `<div class="exhibition"><section class="room hero" data-room="0" aria-label="作品放映">${hero}</section>${groups.map((g, i) => roomMarkup(g, i, logo)).join("")}</div>`;
}
export class Exhibition {
  constructor(root, groups, memory, section, notify) {
    this.root = root;
    this.notify = notify;
    this.section = -1;
    this.request = 0;
    this.abort = new AbortController();
    const opts = { signal: this.abort.signal };
    this.rooms = [...root.querySelectorAll(".room")];
    for (const [name, value] of Object.entries({
      "section-ms": S.sectionMs + "ms",
      "focus-ms": S.focusMs + "ms",
      "fog-ms": S.fogMs + "ms",
      "focus-scale": S.focusScale,
      "focus-lift": -S.focusLift + "px",
      "shadow-alpha": S.shadowOpacity,
      "glow-alpha": S.glowOpacity,
      "eye-size": S.eyeSize + "px",
      "eye-alpha": S.eyeOpacity,
      "eye-reveal-ms": S.eyeRevealMs + "ms",
      "eye-bottom": S.eyeBottom + "%",
      "mist-blur": S.mistBlur + "px",
      "fog-saturation": S.fogSaturation,
    }))
      root.style.setProperty("--" + name, value);
    this.rails = groups.map(
      (g, i) => new Gallery(this.rooms[i + 1], g.items, memory[i]),
    );
    this.ro = new ResizeObserver(() => this.rails.forEach((g) => g.resize()));
    this.ro.observe(root);
    this.set(section, true);
    root.addEventListener("wheel", (e) => this.wheel(e), {
      ...opts,
      passive: false,
    });
    root.addEventListener("pointerdown", (e) => this.down(e), opts);
    root.addEventListener("focusin", (e) => {
      if (e.target !== this.pointerFocusedCover) this.clearPointerFocus();
    }, opts);
    root.addEventListener(
      "pointermove",
      (e) => {
        if (
          this.touch?.id === e.pointerId &&
          Math.hypot(e.clientX - this.touch.x, e.clientY - this.touch.y) >
            S.tapTravel
        ) {
          this.touch.moved = true;
          this.releaseCover();
          this.lastTap = null;
        }
      },
      opts,
    );
    root.addEventListener("pointerup", (e) => this.up(e), opts);
    root.addEventListener(
      "pointercancel",
      () => {
        this.releaseCover();
        this.touch = null;
        this.lastTap = null;
        this.blockClick = true;
      },
      opts,
    );
    root.addEventListener("click", (e) => this.click(e), {
      ...opts,
      capture: true,
    });
    root.addEventListener(
      "dblclick",
      (e) => {
        const fig = e.target.closest(".art-piece");
        if (fig && !e.target.closest(".eye") && !this.blockClick) {
          e.preventDefault();
          this.open(fig);
        }
      },
      opts,
    );
  }
  set(index, initial = false) {
    index = Math.max(0, Math.min(this.rooms.length - 1, index));
    if (index === this.destination) return;
    this.destination = index;
    const request = ++this.request;
    if (index === this.section) return;
    if (!initial && index > 0) {
      const rail = this.rails[index - 1];
      rail.resize();
      rail.prepareVisible().then(() => {
        if (request === this.request && !this.abort.signal.aborted)
          this.show(index);
      });
      return;
    }
    this.show(index, initial);
  }
  show(index, initial = false) {
    this.releaseCover();
    this.rails[this.section - 1]?.stop();
    const previous = this.section;
    this.section = index;
    this.lastTap = null;
    this.root.dataset.active = index;
    this.rooms.forEach((room, i) => {
      room.inert = i !== index;
      room.toggleAttribute("data-departing", i === previous);
      room.dataset.side = i === index ? "here" : i < index ? "above" : "below";
    });
    if (!initial) {
      const room = this.rooms[index];
      room.tabIndex = -1;
      room.focus({ preventScroll: true });
      this.notify(index);
    }
  }
  get rail() {
    return this.rails[this.section - 1];
  }
  step(axis, dir) {
    if (axis === "y") this.set(this.destination + dir);
    else this.rail?.move(dir);
  }
  wheel(e) {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const now = e.timeStamp,
      factor = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    const axis = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? "x" : "y";
    const delta = (axis === "x" ? e.deltaX : e.deltaY) * factor;
    if (!delta) return;
    const prior = this.stroke;
    if (
      !prior ||
      (now - prior.time > S.wheelQuietMs &&
        now - (prior.firedAt ?? -Infinity) >= S.sectionMs)
    )
      this.stroke = { axis, dir: Math.sign(delta), sum: 0, fired: false };
    const stroke = this.stroke;
    stroke.time = now;
    if (axis !== stroke.axis) return;
    if (Math.sign(delta) !== stroke.dir) {
      stroke.dir = Math.sign(delta);
      stroke.sum = 0;
      stroke.fired = false;
    }
    stroke.sum += Math.abs(delta);
    if (!stroke.fired && stroke.sum >= S.wheelThreshold) {
      stroke.fired = true;
      stroke.firedAt = now;
      this.step(axis, stroke.dir);
    }
  }
  down(e) {
    this.clearPointerFocus();
    const coverButton = e.target.closest(".pin-art");
    if (coverButton && e.isPrimary && e.button === 0) {
      this.pointerFocusedCover = coverButton;
      coverButton.setAttribute("data-pointer-focus", "");
    }
    this.releaseCover();
    this.blockClick = false;
    if (!e.isPrimary) {
      this.touch = null;
      this.lastTap = null;
      this.blockClick = true;
      return;
    }
    this.touch = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      work: e.target.closest(".art-piece")?.dataset.work,
    };
    if (e.pointerType === "touch" && e.target.closest(".pin-art, figcaption")) {
      const cover = e.target.closest(".art-piece");
      this.touch.pressedCover = cover;
      cover.setAttribute("data-pressed", "");
    }
  }
  releaseCover() {
    if (this.touch?.pressedCover) {
      this.touch.pressedCover.removeAttribute("data-pressed");
      this.touch.pressedCover = null;
    }
  }
  clearPointerFocus() {
    this.pointerFocusedCover?.removeAttribute("data-pointer-focus");
    this.pointerFocusedCover = null;
  }
  up(e) {
    const g = this.touch;
    if (!g || g.id !== e.pointerId) return;
    this.releaseCover();
    this.touch = null;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (g.moved || Math.hypot(dx, dy) > S.tapTravel) {
      this.lastTap = null;
      this.blockClick = true;
      const x = Math.abs(dx),
        y = Math.abs(dy);
      if (y >= S.swipePixels && y >= x * S.axisRatio)
        this.step("y", -Math.sign(dy));
      else if (x >= S.swipePixels && x >= y * S.axisRatio)
        this.step("x", -Math.sign(dx));
      return;
    }
    if (e.pointerType !== "touch") return;
    const fig = e.target.closest(".art-piece");
    if (!fig || fig.dataset.work !== g.work || e.target.closest(".eye")) {
      this.lastTap = null;
      return;
    }
    const now = performance.now(),
      last = this.lastTap;
    if (
      last &&
      last.work === g.work &&
      now - last.time <= S.doubleTapMs &&
      Math.hypot(e.clientX - last.x, e.clientY - last.y) <= S.doubleTapDistance
    ) {
      this.lastTap = null;
      this.blockClick = true;
      this.open(fig);
    } else
      this.lastTap = { work: g.work, x: e.clientX, y: e.clientY, time: now };
  }
  open(fig) {
    if (this.section && fig.closest(".room") === this.rooms[this.section])
      location.hash = "mail/" + fig.dataset.work;
  }
  click(e) {
    if (this.blockClick && e.detail) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    const arrow = e.target.closest("[data-shift]");
    if (arrow) {
      this.rail?.move(Number(arrow.dataset.shift));
      return;
    }
    const fig = e.target.closest(".art-piece");
    if (fig && !e.target.closest(".eye")) this.rail?.pin(fig);
  }
  key(e) {
    // Browser shortcuts such as F11 can change :focus-visible without moving focus.
    if (["Tab", "Enter", " ", "ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(e.key))
      this.clearPointerFocus();
    if (["ArrowDown", "PageDown", "ArrowUp", "PageUp"].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat)
        this.step("y", ["ArrowDown", "PageDown"].includes(e.key) ? 1 : -1);
      return true;
    }
    if (this.rail && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      this.rail.move(e.key === "ArrowRight" ? 1 : -1);
      return true;
    }
    return false;
  }
  destroy() {
    this.abort.abort();
    this.ro.disconnect();
    this.rails.forEach((r) => r.destroy());
  }
}
