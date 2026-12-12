import { Fog } from "./fog.js";
import { settings as S } from "./config.js";

const wrap = (i, n) => ((i % n) + n) % n;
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
    this.update(true);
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
    const link = document.createElement("a");
    link.className = "art-piece";
    link.href = "#edit/" + work.id;
    link.draggable = false;
    link.dataset.work = work.id;
    link.dataset.slot = slot;
    link.setAttribute("aria-label", `寫這張賀卡：${work.title}`);
    link.innerHTML = `<span class="art-object"><img src="${work.cover}" alt="" draggable="false"></span>
      <span class="art-caption"><span>${work.title}</span><i lang="en">${work.en}</i></span>`;
    this.track.append(link);
    return link;
  }
  hover(link) {
    if (this.hovered === link) return;
    this.hovered = link;
    this.resolveFocus();
  }
  resolveFocus() {
    // Prefer the left middle cover when two covers are equally central.
    const centerSlot = this.anchor + Math.floor((this.slots - 1) / 2);
    const featured = this.hovered ?? this.nodes.get(centerSlot);
    const focus = Number(featured.dataset.work);
    this.el.dataset.mode = this.hovered ? "hover" : "auto";
    if (focus !== this.focus) {
      this.focus = focus;
      const work = this.items.find((item) => item.id === focus);
      this.fog.set(work);
      this.el.dataset.focus = focus;
      this.el.dataset.pigment = work.key;
    }
    if (featured !== this.featured) {
      this.featured?.removeAttribute("data-focused");
      featured.dataset.focused = "true";
      this.featured = featured;
    }
  }
  update(resized = false) {
    const anchor = Math.floor(this.position + S.visibilityStep);
    const first = this.loop ? Math.floor(this.position) - 1 : 0;
    const last = this.loop
      ? Math.ceil(this.position) + this.slots
      : this.slots - 1;
    // Between slot boundaries only the track moves. Keep coordinates local as it wraps.
    this.track.style.transform = `translate3d(${(anchor - this.position) * this.step}px,0,0)`;
    if (!resized && anchor === this.anchor && first === this.first && last === this.last)
      return;
    this.first = first;
    this.last = last;
    this.anchor = anchor;
    this.memory.start = wrap(anchor, this.items.length);
    const visible = Array.from({ length: this.slots }, (_, i) =>
      this.items[wrap(anchor + i, this.items.length)].id);
    this.el.dataset.visible = visible.join(",");
    for (const [slot, node] of this.nodes)
      if (slot < first || slot > last) {
        if (node === this.hovered) this.hovered = null;
        node.remove();
        this.nodes.delete(slot);
      }
    for (let slot = first; slot <= last; slot++) {
      let node = this.nodes.get(slot);
      if (!node) {
        node = this.card(slot);
        this.nodes.set(slot, node);
      }
      const logical = slot >= anchor && slot < anchor + this.slots;
      const offset = this.padding + (slot - anchor) * this.step;
      node.style.transform = `translate3d(${offset}px,0,0)`;
      node.setAttribute("aria-hidden", String(!logical));
      node.tabIndex = logical ? 0 : -1;
    }
    this.resolveFocus();
  }
  move(direction) {
    if (!this.loop) return;
    this.slide(this.target + direction);
  }
  showWork(id) {
    if (this.el.dataset.visible.split(",").includes(String(id))) return;
    const index = this.items.findIndex(work => work.id === id);
    if (index < 0) return;
    this.position = this.target = index;
    this.update();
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
  stop() {
    this.hover(null);
    cancelAnimationFrame(this.frame);
    this.position = this.target = this.anchor;
    this.update();
  }
  destroy() {
    cancelAnimationFrame(this.frame);
    this.fog.destroy();
  }
}
