import { Fog } from "./fog.js";
import { settings as S } from "./config.js";

const wrap = (i, n) => ((i % n) + n) % n;
const eye =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="2.9"/></svg>';

export class Gallery {
  constructor(section, items, memory) {
    this.el = section;
    this.fog = new Fog(section.querySelector(".atmosphere"));
    this.items = items;
    this.memory = memory;
    this.position = this.anchor = this.target = memory.start;
    this.nodes = new Map();
    this.window = section.querySelector(".gallery-window");
    this.track = section.querySelector(".gallery-track");
    this.resize();
  }
  resize() {
    const width = this.el.clientWidth,
      height = this.el.clientHeight;
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    cancelAnimationFrame(this.frame);
    this.enteringPin = null;
    this.position = this.target = this.anchor;

    const phone = width < S.tabletWidth;
    const limit = phone
      ? S.phoneSlots
      : width < S.desktopWidth
        ? S.tabletSlots
        : S.desktopSlots;
    this.slots = Math.min(limit, this.items.length);
    this.gap = Math.min(S.maxGap, Math.max(S.minGap, width * S.gapRatio));
    const capacity =
      (width * S.stageWidthRatio - (this.slots - 1) * this.gap) / this.slots;
    // Reserve room for the chapter heading and for captions even in landscape.
    const card = Math.max(
      1,
      Math.min(
        S.maxWidth,
        (height * S.coverHeightRatio * 2) / 3,
        capacity,
        phone ? width * S.phoneWidthRatio : Infinity,
      ),
    );
    this.step = card + this.gap;
    this.loop =
      this.items.length > this.slots ||
      (this.items.length >= 3 && this.items.length === this.slots);
    if (!this.loop) this.position = this.anchor = this.target = 0;
    const fullWidth = this.slots * this.step - this.gap;
    this.padding =
      phone && this.loop
        ? (width - fullWidth) / 2
        : Math.min(this.gap * 0.45, 24);
    this.window.style.width = fullWidth + 2 * this.padding + "px";
    this.el.style.setProperty("--plate-width", card + "px");
    for (const control of this.el.querySelectorAll("[data-shift]"))
      control.hidden = !this.loop;
    this.update();
  }
  async prepareVisible() {
    // Keep the previous room on screen until these particular covers can be painted.
    const covers = this.track.querySelectorAll(
      '.art-piece[aria-hidden="false"] img',
    );
    await Promise.all(
      Array.from(covers, async (img) => {
        try {
          await img.decode();
        } catch {
          if (img.naturalWidth) return;
          const id = Number(img.closest(".art-piece").dataset.work);
          const source = this.items.find((work) => work.id === id).art;
          if (img.getAttribute("src") !== source) {
            img.src = source;
            await img.decode().catch(() => {});
          }
        }
      }),
    );
  }
  card(slot) {
    const work = this.items[wrap(slot, this.items.length)];
    const fig = document.createElement("figure");
    fig.className = "art-piece";
    fig.dataset.work = work.id;
    fig.dataset.slot = slot;
    fig.innerHTML = `<div class="art-object"><button type="button" class="pin-art" aria-label="聚焦${work.title}" aria-pressed="false"><img src="${work.cover}" alt="${work.title}" draggable="false"></button><a class="eye" href="#mail/${work.id}" aria-label="預覽${work.title}">${eye}</a></div>
  <figcaption><span>${work.title}</span><i lang="en">${work.en}</i></figcaption>`;
    this.track.append(fig);
    return fig;
  }
  resolve(anchor) {
    const visible = Array.from(
      { length: this.slots },
      (_, i) => this.items[wrap(anchor + i, this.items.length)].id,
    );
    const m = this.memory;
    if (visible.includes(this.enteringPin)) this.enteringPin = null;
    if (!visible.includes(m.pinned) && this.enteringPin !== m.pinned)
      m.pinned = null;
    m.start = wrap(anchor, this.items.length);
    this.visible = visible;
    const focus = m.pinned ?? visible[0];
    this.el.dataset.visible = visible.join(",");
    this.el.dataset.mode = m.pinned === null ? "auto" : "pinned";
    if (this.focus !== focus) {
      this.focus = focus;
      this.el.dataset.focus = focus;
      const work = this.items.find((item) => item.id === focus);
      const colors = work.pigments;
      this.fog.set(colors);
      this.el.dataset.pigment = work.key;
    }
  }
  update() {
    const anchor = Math.floor(this.position + S.visibilityStep);
    // Resolve every crossed resting window, including when the browser skipped a frame.
    while (this.anchor !== anchor) {
      this.anchor += Math.sign(anchor - this.anchor);
      this.resolve(this.anchor);
    }
    this.resolve(anchor);
    const first = this.loop ? Math.floor(this.position) - 1 : 0;
    const last = this.loop
      ? Math.ceil(this.position) + this.slots
      : this.slots - 1;
    for (const [slot, node] of this.nodes)
      if (slot < first || slot > last) {
        node.remove();
        this.nodes.delete(slot);
      }
    for (let slot = first; slot <= last; slot++) {
      let node = this.nodes.get(slot);
      if (!node) {
        node = this.card(slot);
        this.nodes.set(slot, node);
      }
      const id = Number(node.dataset.work);
      const logical = slot >= anchor && slot < anchor + this.slots;
      const offset = this.padding + (slot - this.position) * this.step;
      node.style.transform = `translate3d(${offset}px,0,0)`;
      node.dataset.focused = String(id === this.focus);
      node.setAttribute("aria-hidden", String(!logical));
      node.querySelector(".pin-art").tabIndex = logical ? 0 : -1;
      node
        .querySelector(".pin-art")
        .setAttribute("aria-pressed", String(this.memory.pinned === id));
      node.querySelector(".eye").tabIndex = logical ? 0 : -1;
    }
  }
  move(direction) {
    if (!this.loop) return;
    this.enteringPin = null;
    this.slide(this.target + direction);
  }
  slide(target) {
    cancelAnimationFrame(this.frame);
    const start = this.position,
      at = performance.now();
    this.target = target;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (now) => {
      const t = reduced
        ? 1
        : Math.max(0, Math.min(1, (now - at) / S.horizontalMs));
      this.position =
        t >= 1 ? target : start + (target - start) * (1 - (1 - t) ** 3);
      this.update();
      if (t < 1) this.frame = requestAnimationFrame(tick);
    };
    tick(at);
  }
  pin(figure) {
    const id = Number(figure.dataset.work);
    this.memory.pinned = id;
    this.enteringPin = null;
    if (!this.visible.includes(id)) {
      // Keep a tapped edge pinned while it travels into a settled slot.
      this.enteringPin = id;
      this.slide(Number(figure.dataset.slot));
    } else this.update();
  }
  stop() {
    this.enteringPin = null;
    cancelAnimationFrame(this.frame);
    this.position = this.target = this.anchor;
    this.update();
  }
  destroy() {
    cancelAnimationFrame(this.frame);
    this.fog.destroy();
  }
}
