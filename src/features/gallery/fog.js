import { settings as S } from "./config.js";

const WIDTH = 240,
  HEIGHT = 160;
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
export class Fog {
  constructor(el) {
    this.base = el.appendChild(document.createElement("canvas"));
    this.front = el.appendChild(document.createElement("canvas"));
    for (const c of [this.base, this.front]) {
      c.width = WIDTH;
      c.height = HEIGHT;
    }
  }
  set(colors) {
    const base = this.base.getContext("2d"),
      front = this.front.getContext("2d");
    if (!this.ready) {
      paint(base, colors);
      this.ready = true;
      return;
    }
    // Bake the exact currently visible blend at miniature resolution before retargeting.
    const alpha = Number(getComputedStyle(this.front).opacity);
    this.fade?.cancel();
    base.globalAlpha = alpha;
    base.drawImage(this.front, 0, 0);
    base.globalAlpha = 1;
    paint(front, colors);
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
