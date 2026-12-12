import * as T from "three";
import {
  clay,
  vec,
  polar,
  surface,
  mesh,
  noiseTexture,
  sampler,
  TAU,
} from "./geometry.js";

export function pastry(scene, batch, botany) {
  const grain = noiseTexture(89, 128);
  grain.repeat.set(9, 2);
  const cream = (c, options = {}) =>
    clay(c, 0.86, { bumpMap: grain, bumpScale: 0.0023, ...options });
  const blush = cream("#ffa9af"),
    pale = cream("#ffcbbe"),
    sugar = cream("#ffe6d4");
  const sides = surface(108, 42, (u, t) => {
    const a = (u + 0.5) * TAU;
    const lip = Math.sin(Math.PI * t) ** 0.26;
    const radius =
      1.145 +
      0.047 * lip +
      0.004 * Math.sin(11 * a + t * 8) +
      0.003 * Math.sin(29 * a - t * 7) +
      0.0018 * Math.sin(t * TAU * 10 + 0.5 * Math.sin(a));
    return polar(a, radius, 0.775 + t * 0.893);
  });
  const colors = [],
    base = new T.Color("#d77987"),
    top = new T.Color("#ffb4b3");
  for (let j = 0; j <= 42; j++)
    for (let i = 0; i <= 108; i++) {
      const c = base.clone().lerp(top, 0.16 + (0.84 * j) / 42);
      colors.push(c.r, c.g, c.b);
    }
  sides.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext("2d", { willReadFrequently: true }),
    rng = sampler(974);
  ctx.fillStyle = "#fff4ef";
  ctx.fillRect(0, 0, 1024, 192);
  for (let i = 0; i < 18000; i++) {
    ctx.fillStyle = i % 2 ? "rgba(185,104,104,.12)" : "rgba(255,252,235,.56)";
    ctx.fillRect(rng() * 1024, rng() * 192, 0.5 + rng() * 1.5, 0.5 + rng());
  }
  for (let i = 0; i < 100; i++) {
    const x = rng() * 1024,
      y = rng() * 192;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng() * 2);
    for (let j = 0; j < 3 + rng() * 6; j++) {
      ctx.fillStyle =
        rng() < 0.5 ? "rgba(180,130,90,.55)" : "rgba(245,211,150,.74)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1 + rng() * 3, rng() * 2);
      ctx.lineTo(rng() * 2, 2 + rng() * 3);
      ctx.fill();
      ctx.translate(rng() * 3, rng() * 3);
    }
    ctx.restore();
  }
  const butter = new T.CanvasTexture(canvas);
  butter.colorSpace = T.SRGBColorSpace;
  mesh(scene, sides, cream("#ffffff", { vertexColors: true, map: butter }));
  const lid = mesh(
    scene,
    new T.CylinderGeometry(1.153, 1.16, 0.049, 112),
    pale,
  );
  lid.position.y = 1.652;
  // A shell is squeezed out of a star nozzle and drawn sideways to a narrow tail.
  const shell = surface(36, 14, (u, t) => {
    const a = u * TAU,
      thickness = Math.sin(Math.PI * t) ** 0.58 * (1.18 - 0.67 * t);
    const lobes = 1 + 0.148 * Math.cos(7 * a + 3.6 * t);
    return vec(
      (t - 0.5) * 0.255,
      0.062 * Math.sin(Math.PI * t) - Math.sin(a) * 0.098 * thickness * lobes,
      Math.cos(a) * 0.104 * thickness * lobes +
        0.055 * Math.sin(Math.PI * t) -
        0.05 * t,
    );
  });
  for (const [y, r, n, scale, material] of [
    [1.696, 1.14, 33, 1.1, pale],
    [0.839, 1.205, 36, 1.01, blush],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n;
      batch.place(
        shell,
        material,
        polar(a, r, y),
        [scale, scale, scale],
        [0.28, a + 0.27, -0.17, "YXZ"],
      );
    }
  }
  const bead = new T.SphereGeometry(1, 10, 7);
  const sections = 12,
    span = TAU / sections;
  // Two piped cords frame each pleated Lambeth swag.
  const drape = surface(36, 12, (u, v) => {
    const bow = Math.sin(Math.PI * u) ** 0.78,
      a = (u - 0.5) * span;
    const y = 1.594 - 0.19 * bow - (0.037 + 0.116 * bow) * v;
    const pleat = 0.008 * Math.sin(u * TAU * 11 + v * 0.8) * bow;
    return polar(
      a,
      1.193 + 0.037 * Math.sin(v * Math.PI) + 0.012 * Math.cos(v * TAU) + pleat,
      y,
    );
  });
  const fold = cream("#f49ca2", { side: T.DoubleSide });
  const cord = (offset, drop, radius) => {
    const path = new T.CatmullRomCurve3(
      Array.from({ length: 23 }, (_, i) => {
        const t = i / 22,
          bow = Math.sin(t * Math.PI) ** 0.78;
        return polar((t - 0.5) * span, 1.207, 1.603 - offset - drop * bow);
      }),
    );
    return new T.TubeGeometry(path, 32, radius, 9, false);
  };
  const hems = [
    cord(0.005, 0.192, 0.016),
    cord(0.041, 0.31, 0.021),
    cord(0.077, 0.337, 0.008),
  ];
  for (let i = 0; i < sections; i++) {
    const a = (i + 0.5) * span;
    batch.place(drape, fold, vec(0, 0, 0), [1, 1, 1], [0, a, 0]);
    for (const g of hems)
      batch.place(g, pale, vec(0, 0, 0), [1, 1, 1], [0, a, 0]);
    for (let j = 0; j < 4; j++) {
      const rad = 0.034 - 0.005 * j;
      batch.place(
        bead,
        j === 0 ? sugar : pale,
        polar(i * span, 1.217, 1.562 - j * 0.05),
        [rad, rad * 1.22, rad],
      );
    }
    batch.place(
      shell,
      pale,
      polar(i * span, 1.209, 1.315),
      [0.54, 0.63, 0.68],
      [0, i * span, -1.45, "YXZ"],
    );
  }
  // Plate beading and a narrow gilt line follow the porcelain rim.
  const gold = clay("#d19b67", 0.39, { metalness: 0.42 }),
    ivory = clay("#ffe8da", 0.43);
  const rim = mesh(scene, new T.TorusGeometry(1.502, 0.009, 8, 160), gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.792;
  for (let i = 0; i < 84; i++) {
    const a = (i * TAU) / 84;
    batch.place(
      bead,
      ivory,
      polar(a, 1.51, 0.761),
      [0.058, 0.032, 0.038],
      [0, a, 0],
    );
  }
  const { flower, fruit, leaf } = botany;
  fruit(-0.48, 1.867, 0.63, 0.94, [0.83, 0.17, -0.51]);
  fruit(0.26, 1.88, 0.31, 1.08, [0.48, 0.29, -0.79]);
  fruit(0.77, 1.83, -0.1, 0.83, [0.3, 0.38, 0.65]);
  fruit(-0.67, 1.81, -0.46, 0.72, [-0.49, 0.4, 0.75]);
  flower(-0.78, 1.77, 0.39, 0.97, 1.01, -0.46);
  flower(0.03, 1.77, 0.8, 0.91, 0.69, 0.15);
  flower(0.62, 1.78, 0.61, 1.02, 0.87, 0.15);
  flower(0.83, 1.77, 0.24, 0.66, 0.65, -0.18);
  flower(0.04, 1.82, -0.61, 1.04, 0.86, 0.12);
  flower(-0.92, 1.76, -0.13, 0.69, 0.92, 0.09);
  leaf(-0.51, 1.72, 0.43, 0.64, -0.38, -1.96);
  leaf(0.48, 1.73, 0.47, 0.64, -0.17, 0.62);
  leaf(0.69, 1.72, -0.21, 0.57, -0.35, 1.83);
  flower(-0.86, 1.81, 0.15, 0.68, 0.88, -0.63);
  flower(0.62, 1.87, -0.32, 0.76, 0.95, 0.72);
  flower(-0.26, 1.79, -0.66, 0.64, 0.92, -0.22);
  leaf(-0.75, 1.72, -0.27, 0.68, -0.85, -1.4);
  leaf(0.77, 1.72, 0.05, 0.61, -0.7, 1.2);
  fruit(-0.77, 0.912, 1.01, 0.6, [1.02, 0, -0.3]);
  flower(-0.99, 0.847, 0.83, 0.76, 0.57, -0.34);
  leaf(-0.82, 0.805, 0.94, 0.53, -0.05, -1.54);
}
