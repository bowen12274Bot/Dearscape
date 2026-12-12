import { settings as S } from "./config.js";

const WIDTH = 240,
  HEIGHT = 160;
const LANDSCAPE_WIDTH = 640, LANDSCAPE_HEIGHT = 360;
const LANDSCAPE_FILTER = "saturate(0.68) blur(1px)";
function mist(ctx, x, y, rx, ry, color, alpha) {
  ctx.save();
  ctx.translate(x * WIDTH, y * HEIGHT);
  ctx.scale(rx * WIDTH, ry * HEIGHT);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  glow.addColorStop(0, color);
  glow.addColorStop(1, color + "00");
  ctx.fillStyle = glow;
  ctx.globalAlpha = alpha;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
function soften(hex) {
  const channels = [1, 3, 5].map((start) =>
    parseInt(hex.slice(start, start + 2), 16),
  );
  const gray =
    channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  return (
    "#" +
    channels
      .map((c) =>
        Math.round(gray + (c - gray) * S.fogSaturation)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function paint(ctx, palette) {
  const [shadow, mid, light, reflection] = palette.map(soften);
  const base = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  base.addColorStop(0, shadow);
  base.addColorStop(0.58, mid);
  base.addColorStop(1, shadow);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const spread = 1 + S.mistBlur / 200;
  mist(ctx, 0.18, 0.47, 0.54 * spread, 0.43 * spread, light, S.glowOpacity);
  mist(
    ctx,
    0.86,
    0.46,
    0.49 * spread,
    0.41 * spread,
    reflection,
    S.glowOpacity,
  );
  mist(ctx, 0.57, 0.79, 0.64, 0.1 * spread, reflection, 0.27);
  mist(ctx, 0.45, 0.05, 1.1, 0.35, shadow, 0.48);
  mist(ctx, 0.47, 1.06, 1.1, 0.38, shadow, 0.68);
}
// Keep the current on-screen blend when a pointer crosses several covers in one gesture.
class Dissolve {
  constructor(el, width, height) {
    this.base = el.appendChild(document.createElement("canvas"));
    this.front = el.appendChild(document.createElement("canvas"));
    for (const c of [this.base, this.front]) {
      c.width = width;
      c.height = height;
    }
  }
  set(draw) {
    const base = this.base.getContext("2d"),
      front = this.front.getContext("2d");
    if (!this.ready) {
      draw(base);
      this.ready = true;
      return;
    }
    // Preserve the visible mix before replacing the incoming layer.
    const alpha = Number(getComputedStyle(this.front).opacity);
    this.fade?.cancel();
    base.globalAlpha = alpha;
    base.drawImage(this.front, 0, 0);
    base.globalAlpha = 1;
    draw(front);
    this.front.style.opacity = "1";
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.fade = this.front.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: S.fogMs,
        easing: "ease-in-out",
      });
    }
  }
  destroy() {
    this.fade?.cancel();
  }
}

export class Fog {
  constructor(el) {
    this.el = el;
    this.landscape = new Dissolve(el.querySelector(".landscape"), LANDSCAPE_WIDTH, LANDSCAPE_HEIGHT);
    this.scenery = new Map();
    this.wash = new Dissolve(el.querySelector(".fog-wash"), WIDTH, HEIGHT);
  }
  set(work) {
    this.work = work;
    this.wash.set(ctx => paint(ctx, work.pigments));
    if (this.active) this.loadLandscape();
  }
  setActive(active) {
    this.active = active;
    if (active) this.loadLandscape();
    else this.pending = null;
  }
  async prepareLandscape(art) {
    const image = new Image();
    image.src = art;
    await image.decode();
    const plate = document.createElement("canvas");
    plate.width = LANDSCAPE_WIDTH;
    plate.height = LANDSCAPE_HEIGHT;
    const ctx = plate.getContext("2d");
    if ("filter" in ctx) ctx.filter = LANDSCAPE_FILTER;
    else this.el.classList.add("use-css-filter");
    const scale = Math.max((plate.width + 6) / image.naturalWidth, (plate.height + 6) / image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    ctx.drawImage(image, (plate.width - w) / 2, (plate.height - h) / 2, w, h);
    return plate;
  }
  async loadLandscape() {
    const { art } = this.work;
    this.pending = null;
    if (art === this.displayed) return;
    // Keep only recent small plates, including any decode already in flight.
    const result = this.scenery.get(art) ?? this.prepareLandscape(art);
    this.scenery.delete(art);
    this.scenery.set(art, result);
    if (this.scenery.size > 4) this.scenery.delete(this.scenery.keys().next().value);
    this.pending = result;
    let plate;
    try {
      plate = await result;
    } catch {
      if (this.scenery.get(art) === result) this.scenery.delete(art);
      if (this.pending === result) {
        this.pending = null;
        this.displayed = null;
        this.el.classList.remove("has-landscape");
      }
      return;
    }
    if (this.pending !== result) return;
    this.pending = null;
    this.landscape.set(ctx => ctx.drawImage(plate, 0, 0));
    this.displayed = art;
    this.el.classList.add("has-landscape");
  }
  destroy() {
    this.pending = null;
    this.scenery.clear();
    this.landscape.destroy();
    this.wash.destroy();
  }
}
