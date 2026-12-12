import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clay, vec, polar, TAU, surface, sampler } from "./geometry.js";

function berrySkin() {
  const width = 384,
    height = 256,
    random = sampler(47);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const color = ctx.createLinearGradient(0, 0, 0, height);
  color.addColorStop(0, "#921c24");
  color.addColorStop(0.35, "#cc3634");
  color.addColorStop(0.72, "#bc2029");
  color.addColorStop(1, "#dc4d40");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 22000; i++) {
    ctx.fillStyle =
      random() < 0.5 ? "rgba(255,177,96,.08)" : "rgba(67,0,22,.07)";
    ctx.fillRect(random() * width, random() * height, 1.4, 1.4);
  }
  const relief = document.createElement("canvas");
  relief.width = width;
  relief.height = height;
  const bump = relief.getContext("2d");
  bump.fillStyle = "#bbb";
  bump.fillRect(0, 0, width, height);
  for (let row = 0; row < 11; row++) {
    const t = (row + 0.65) / 12;
    const count = Math.round(5 + 14 * Math.sin(Math.PI * t));
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.45 * (row % 2) + 0.2 * random()) / count) * width;
      const y = (t + 0.015 * random()) * height;
      for (const u of [x - width, x, x + width]) {
        for (const [c, shade, seed] of [
          [ctx, "rgba(98,4,15,.55)", "#c39354"],
          [bump, "#4d4d4d", "#eee"],
        ]) {
          c.save();
          c.translate(u, y);
          c.rotate((random() - 0.5) * 0.32);
          c.fillStyle = shade;
          c.beginPath();
          c.ellipse(0, 0, 4.0, 5.6, 0, 0, TAU);
          c.fill();
          c.fillStyle = seed;
          c.beginPath();
          c.ellipse(-0.6, 1.0, 1.25, 2.65, 0, 0, TAU);
          c.fill();
          c.restore();
        }
      }
    }
  }
  const map = new T.CanvasTexture(canvas),
    bumpMap = new T.CanvasTexture(relief);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = bumpMap.wrapS = T.RepeatWrapping;
  return clay("#ffffff", 0.49, { map, bumpMap, bumpScale: 0.011 });
}

export function botanicals(batch) {
  const random = sampler(371);
  const berry = surface(36, 25, (u, t) => {
    const radius = (0.115 + 0.145 * t) * Math.sin(Math.PI * t) ** 0.66;
    return polar(
      TAU * u,
      radius * (1 + 0.018 * Math.sin(3 * TAU * u + 2 * t)),
      -0.255 + 0.51 * t,
    );
  });
  const skin = berrySkin();
  // Midrib, serrated edge and shallow folds are modelled into the blade.
  const blade = surface(8, 28, (u, t) => {
    const s = u * 2 - 1,
      w = Math.sin(Math.PI * t) ** 0.8;
    const teeth = 1 - 0.067 * (0.5 + 0.5 * Math.cos(13 * TAU * t));
    return vec(
      s * 0.19 * w * teeth,
      0.09 * Math.sin(t * Math.PI) - 0.035 * Math.abs(s) * w + 0.043 * t * t,
      0.57 * t,
    );
  });
  const colors = [],
    midrib = new T.Color("#b2aa6b"),
    green = new T.Color("#4e6744");
  for (let j = 0; j <= 28; j++)
    for (let i = 0; i <= 8; i++) {
      const s = Math.abs(i / 4 - 1),
        t = j / 28;
      const vein =
        (1 - s) ** 12 +
        0.27 * Math.max(0, Math.cos((t - 0.27 * s) * TAU * 7)) ** 9;
      const c = green.clone().lerp(midrib, Math.min(0.85, vein));
      colors.push(c.r, c.g, c.b);
    }
  blade.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const leafMat = clay("white", 0.75, {
    side: T.DoubleSide,
    vertexColors: true,
  });
  const petal = surface(8, 10, (u, t) => {
    const s = u * 2 - 1,
      w = Math.sin(t * Math.PI) ** 0.57;
    return vec(
      s * 0.088 * w,
      0.048 * t * t + 0.023 * s * s * w - 0.019 * Math.sin(t * Math.PI),
      0.191 * t + 0.021 * w,
    );
  });
  const corolla = mergeGeometries(
    Array.from({ length: 5 }, (_, i) =>
      petal
        .clone()
        .rotateZ(0.1 * Math.sin(i * 3))
        .rotateY((i * TAU) / 5),
    ),
  );
  petal.dispose();
  const petalMats = ["#fff0df", "#ffcfc9", "#fff7ea"].map((c) =>
    clay(c, 0.83, { side: T.DoubleSide }),
  );
  const pollen = clay("#dca047", 0.81);
  const dots = new T.SphereGeometry(1, 10, 7);
  const crown = mergeGeometries(
    Array.from({ length: 11 }, (_, i) => {
      const p = polar(
        i * 2.4,
        0.035 * Math.sqrt(i / 11),
        0.034 + 0.009 * Math.sin(i),
      );
      return dots.clone().scale(0.013, 0.015, 0.013).translate(p.x, p.y, p.z);
    }),
  );
  function transformed(p, rotation, local, scale) {
    return local
      .multiplyScalar(scale)
      .applyEuler(new T.Euler(...rotation))
      .add(p);
  }
  function flower(x, y, z, size = 1, tilt = 0.55, turn = 0) {
    const p = vec(x, y, z),
      rotation = [tilt, turn, random() * 0.46 - 0.23],
      scale = [size, size, size];
    batch.place(
      corolla,
      petalMats[Math.floor(random() * 3)],
      p,
      scale,
      rotation,
    );
    batch.place(crown, pollen, p, scale, rotation);
  }
  function leaf(x, y, z, size, rx, ry, rz = 0) {
    batch.place(blade, leafMat, vec(x, y, z), [size, size, size], [rx, ry, rz]);
  }
  function fruit(x, y, z, size, rotation) {
    const p = vec(x, y, z);
    batch.place(berry, skin, p, [size, size, size], rotation);
    const top = transformed(p, rotation, vec(0, 0.246, 0), size);
    for (let i = 0; i < 6; i++) {
      const orient = new T.Quaternion()
        .setFromEuler(new T.Euler(...rotation))
        .multiply(
          new T.Quaternion().setFromEuler(
            new T.Euler(0.52, (i * TAU) / 6, 0, "YXZ"),
          ),
        );
      const e = new T.Euler().setFromQuaternion(orient);
      batch.place(
        blade,
        leafMat,
        top,
        [size * 0.24, size * 0.56, size * 0.32],
        [e.x, e.y, e.z],
      );
    }
  }
  return { flower, leaf, fruit };
}
