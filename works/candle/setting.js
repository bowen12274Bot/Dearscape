import * as T from "three";
import {
  clay,
  curve,
  mesh,
  noiseTexture,
  sampler,
  surface,
  TAU,
  vec,
} from "./geometry.js";

function embroideredLinen() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d", { willReadFrequently: true }),
    rng = sampler(179);
  ctx.fillStyle = "#cd9fa4";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 32000; i++) {
    ctx.fillStyle = i % 2 ? "rgba(255,230,224,.16)" : "rgba(110,64,78,.10)";
    ctx.fillRect(rng() * 512, rng() * 512, 1 + rng() * 3, 1);
  }
  // Small chain-stitched sprays leave open linen between the motifs.
  for (const [x, y, a] of [
    [112, 133, -0.55],
    [363, 383, 0.83],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    ctx.setLineDash([3.3, 1.3]);
    for (const [dx, dy] of [
      [0, 1],
      [1, -1],
    ]) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.strokeStyle = dx ? "#e0b7ba" : "#b88c95";
      ctx.beginPath();
      ctx.moveTo(-43, 50);
      ctx.quadraticCurveTo(-16, 25, 10, -14);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(-29 + i * 8, 32 - i * 9);
        ctx.rotate(i % 2 ? 0.44 : -1.65);
        ctx.beginPath();
        ctx.ellipse(0, -9, 3, 10, -0.48, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(11, -14);
        ctx.rotate((i * TAU) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -8, 4.8, 8, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(11, 6);
  return tex;
}

export function setting(scene, botany) {
  const weave = noiseTexture(278, 128, true);
  weave.repeat.set(42, 22);
  const linen = clay("#ffffff", 0.97, {
    map: embroideredLinen(),
    bumpMap: weave,
    bumpScale: 0.0035,
  });
  function height(x, z) {
    return (
      -0.025 +
      0.014 * Math.sin(2 * x - 0.8 * z) +
      0.014 * Math.sin(0.6 * x + z) +
      0.031 *
        Math.sin(4 * x + 2 * z + 0.52 * Math.sin(z)) *
        Math.min(1, 0.12 * (x * x + z * z))
    );
  }
  const cloth = surface(88, 72, (u, v) => {
    const x = (u - 0.5) * 20;
    const z = 8 - v * (13.7 + 0.16 * Math.cos(x * 1.5));
    return vec(x, height(x, z), z);
  });
  mesh(scene, cloth, linen).castShadow = false;
  const stem = clay("#746944", 0.82);
  function sprig(coords, scale) {
    const path = curve(coords);
    mesh(scene, new T.TubeGeometry(path, 32, 0.009 * scale, 6, false), stem);
    for (let i = 1; i < 5; i++) {
      const p = path.getPoint(i / 5);
      botany.leaf(
        p.x,
        p.y,
        p.z,
        (0.44 + (i % 2) * 0.12) * scale,
        -0.67,
        i % 2 ? 1.0 : -1.13,
      );
    }
    const end = path.getPoint(1);
    botany.flower(end.x, end.y, end.z, 0.79 * scale, 0.7, 0.22);
  }
  sprig(
    [
      [2.19, 0.018, -0.14],
      [1.88, 0.055, 0.31],
      [1.43, 0.065, 0.7],
      [1.14, 0.11, 1.04],
    ],
    1.0,
  );
  sprig(
    [
      [-2.53, 0.04, -0.27],
      [-2.23, 0.08, 0.07],
      [-1.96, 0.12, 0.28],
      [-1.81, 0.19, 0.46],
    ],
    0.92,
  );
  botany.fruit(1.44, 0.15, 1.28, 0.6, [1.2, -0.33, -0.72]);
  botany.fruit(1.72, 0.105, 1.34, 0.42, [1.24, 0, 0.75]);
  botany.flower(-0.36, 0.028, 1.66, 0.6, 0.02, -0.19);
  botany.flower(-2.03, 0.06, 0.61, 0.69, 0.35, 0.6);
}
