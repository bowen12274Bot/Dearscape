import * as T from "three";
import { clay, mesh, polar, surface, TAU, vec } from "./geometry.js";

export function candles(scene, batch) {
  const wax = clay("#f6b2ac", 0.77),
    thread = clay("#fbd3be", 0.68),
    charcoal = clay("#482e32", 0.94);
  const fibre = new T.CylinderGeometry(0.008, 0.009, 0.052, 9);
  const glaze = new T.TorusGeometry(0.031, 0.006, 6, 28);
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 96;
  const ctx = glowCanvas.getContext("2d"),
    gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 47);
  for (const [t, a] of [
    [0, 0.92],
    [0.12, 0.52],
    [0.35, 0.17],
    [0.67, 0.045],
    [1, 0],
  ])
    gradient.addColorStop(t, "rgba(255,162,66," + a + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  const glow = new T.CanvasTexture(glowCanvas);
  glow.colorSpace = T.SRGBColorSpace;
  const halo = new T.SpriteMaterial({
    map: glow,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const flame = surface(32, 24, (u, t) => {
    const r = 0.04 * Math.sin(Math.PI * t) ** 0.62 * (1.24 - 0.91 * t);
    const p = polar(TAU * u, r, t * 0.195);
    p.x += 0.019 * t * t * t;
    return p;
  });
  const tones = [
    [0, "#a36995"],
    [0.09, "#ec8a3e"],
    [0.24, "#fff5bc"],
    [0.6, "#ffdd82"],
    [1, "#ff9847"],
  ];
  const rgb = [];
  for (let j = 0; j <= 24; j++) {
    const t = j / 24,
      idx = tones.findIndex(([limit]) => limit >= t);
    const [hi, b] = tones[idx],
      [lo, a] = tones[Math.max(0, idx - 1)];
    const c = new T.Color(a).lerp(new T.Color(b), (t - lo) / (hi - lo || 1));
    for (let i = 0; i <= 32; i++) rgb.push(c.r, c.g, c.b);
  }
  flame.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  const fire = new T.MeshBasicMaterial({
    vertexColors: true,
    toneMapped: false,
  });
  const candles = [
    [-0.79, -0.25, 0.94],
    [-0.43, 0.1, 0.76],
    [-0.03, -0.36, 1.09],
    [0.4, -0.3, 0.91],
    [0.79, 0.12, 0.88],
  ];
  const flames = candles.map(([x, z, h], i) => {
    const foot = 1.66,
      top = foot + h;
    const shaft = mesh(scene, new T.CylinderGeometry(0.03, 0.038, h, 24), wax);
    shaft.position.set(x, foot + h / 2, z);
    const helix = new T.CatmullRomCurve3(
      Array.from({ length: 69 }, (_, j) => {
        const t = j / 68;
        return polar(t * TAU * 5, 0.036 - 0.007 * t, t * h);
      }),
    );
    mesh(
      scene,
      new T.TubeGeometry(helix, 95, 0.0026, 5, false),
      thread,
    ).position.set(x, foot, z);
    batch.place(glaze, wax, vec(x, top, z), [1, 1, 1], [Math.PI / 2, 0, 0]);
    batch.place(
      fibre,
      charcoal,
      vec(x, top + 0.02, z),
      [1, 1, 1],
      [0, 0, -0.1],
    );
    const f = new T.Mesh(flame, fire);
    f.position.set(x + 0.002, top + 0.033, z);
    scene.add(f);
    const sprite = new T.Sprite(halo);
    sprite.position.set(x, top + 0.116, z);
    scene.add(sprite);
    const lamp = new T.PointLight(0xffb05d, 1, 2.35, 2);
    lamp.position.copy(sprite.position);
    scene.add(lamp);
    return { f, sprite, lamp, i };
  });
  return (time) => {
    for (const { f, sprite, lamp, i } of flames) {
      const phase = i * 2.39;
      const a = Math.sin(time * 4.7 + phase),
        b = Math.sin(time * 7.35 + phase * 1.7);
      const breath = 0.63 * a + 0.37 * b,
        lean = Math.sin(time * 2.55 + i * 0.63);
      const ignition = [2.72, 3.42, 4.32, 3.62, 2.92][i];
      const light = T.MathUtils.smoothstep(time, ignition, ignition + 0.24);
      f.visible = sprite.visible = light > 0;
      f.rotation.z = 0.15 * lean + 0.065 * b;
      f.scale
        .set(1 - 0.09 * breath, 1 + 0.12 * breath, 1 - 0.07 * breath)
        .multiplyScalar(light);
      lamp.intensity = (0.7 + 0.12 * breath) * light;
      sprite.scale.setScalar((0.46 + 0.05 * breath) * light);
    }
  };
}
