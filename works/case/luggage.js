import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { batch, painted } from "../winter/model-kit.js";

// The hinge is the origin of the lid. Everything attached to it travels on
// the same arc, including the printed album lining and the metal corner caps.
export function buildLuggage(scene, kit, maps) {
  const { mat, put, group } = kit;
  const base = group(scene, "Leather trunk");
  const lid = group(scene, "Hinged album", 0, 0.67, -1.42);
  const brass = mat("#bd9552", { metalness: 0.61, roughness: 0.37 });
  const brassLight = mat("#efcc84", { metalness: 0.42, roughness: 0.48 });
  const binding = mat("#5a3826");
  const hide = mat("#ded7aa", {
    map: maps.hide,
    bumpMap: maps.hide,
    bumpScale: 0.016,
  });
  const block = (parent, surface, x, y, z, w, h, d, r = 0.06) =>
    put(parent, new RoundedBoxGeometry(w, h, d, 3, r), surface, x, y, z);
  function border(parent, y, centerZ, w, d, material, radius) {
    const path = new T.Shape();
    const x = w / 2,
      z = d / 2,
      r = 0.16;
    path.moveTo(-x + r, -z);
    path.lineTo(x - r, -z);
    path.quadraticCurveTo(x, -z, x, -z + r);
    path.lineTo(x, z - r);
    path.quadraticCurveTo(x, z, x - r, z);
    path.lineTo(-x + r, z);
    path.quadraticCurveTo(-x, z, -x, z - r);
    path.lineTo(-x, -z + r);
    path.quadraticCurveTo(-x, -z, -x + r, -z);
    const points = path
      .getPoints(6)
      .map((p) => new T.Vector3(p.x, y, p.y + centerZ));
    const curve = new T.CurvePath();
    for (let i = 1; i < points.length; i++)
      curve.add(new T.LineCurve3(points[i - 1], points[i]));
    put(
      parent,
      new T.TubeGeometry(curve, 180, radius, 6, false),
      material,
      0,
      0,
      0,
    );
  }
  block(base, hide, 0, 0.28, 0, 4.64, 0.52, 2.91, 0.15);
  for (const sign of [-1, 1]) {
    block(base, hide, 0, 0.51, sign * 1.41, 4.52, 0.26, 0.105);
    block(base, hide, sign * 2.25, 0.51, 0, 0.13, 0.26, 2.77);
    for (const x of [-1.86, 1.86]) {
      block(base, binding, x, 0.026, sign * 1.1, 0.39, 0.09, 0.34);
      block(base, brass, x, 0.29, sign * 1.448, 0.18, 0.42, 0.045);
      for (const y of [0.13, 0.43])
        put(
          base,
          "sphere",
          brassLight,
          x,
          y,
          sign * 1.475,
          0.027,
          0.027,
          0.012,
        );
    }
  }
  border(base, 0.13, 0, 4.59, 2.88, binding, 0.025);
  border(base, 0.635, 0, 4.55, 2.84, brassLight, 0.025);
  for (const face of [-1, 1])
    for (let i = 0; i < 52; i++) {
      put(
        base,
        "box",
        brassLight,
        -2.13 + i * 0.083,
        0.575,
        face * 1.466,
        0.046,
        0.009,
        0.006,
      );
    }
  block(lid, hide, 0, 0.12, 1.42, 4.63, 0.25, 2.9, 0.125);
  border(lid, 0.036, 1.42, 4.55, 2.82, binding, 0.029);
  border(lid, 0.216, 1.42, 4.55, 2.82, brass, 0.018);
  const lining = mat("#fff2db", { map: maps.lining, roughness: 1 });
  put(lid, "plane", lining, 0, -0.012, 1.42, 4.34, 2.64, 1, Math.PI / 2);
  border(lid, -0.021, 1.42, 4.36, 2.66, brassLight, 0.024);
  for (const x of [-1.51, 1.51]) {
    block(lid, binding, x, 0.246, 1.42, 0.145, 0.035, 2.74, 0.014);
    block(base, brass, x, 0.48, 1.474, 0.24, 0.25, 0.055, 0.04);
    block(base, binding, x, 0.49, 1.513, 0.105, 0.135, 0.02, 0.02);
    block(lid, brass, x, 0.09, 2.867, 0.11, 0.16, 0.032, 0.02);
    put(base, "sphere", brassLight, x, 0.51, 1.53, 0.038, 0.047, 0.012);
    put(
      base,
      "cylinder",
      brass,
      x,
      0.65,
      -1.433,
      0.077,
      0.35,
      0.077,
      0,
      0,
      Math.PI / 2,
    );
  }
  for (const x of [-0.51, 0.51])
    block(base, brass, x, 0.4, 1.47, 0.2, 0.14, 0.08);
  const handle = new T.CatmullRomCurve3(
    [
      [-0.51, 0.4, 1.5],
      [-0.5, 0.27, 1.62],
      [-0.39, 0.21, 1.7],
      [0, 0.21, 1.715],
      [0.39, 0.21, 1.7],
      [0.5, 0.27, 1.62],
      [0.51, 0.4, 1.5],
    ].map((p) => new T.Vector3(...p)),
  );
  put(base, new T.TubeGeometry(handle, 36, 0.061, 10, false), binding, 0, 0, 0);
  const label = painted(512, 264, (c, w, h) => {
    c.fillStyle = "#e5c995";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#714a33";
    c.lineWidth = 6;
    c.strokeRect(11, 11, w - 22, h - 22);
    c.textAlign = "center";
    c.fillStyle = "#714a33";
    c.font = "23px Georgia";
    c.fillText("S O U V E N I R   •   N° 07", w / 2, 64);
    c.font = "italic 58px Georgia";
    c.fillText("Alpine Express", w / 2, 143);
    c.fillRect(112, 171, 288, 2);
    c.font = "21px Georgia";
    c.fillText("B I L L E T   D E   V O Y A G E", w / 2, 215);
  });
  const ticket = group(lid, "Rail ticket", 0.15, 0.255, 1.46);
  ticket.rotation.y = -0.15;
  put(
    ticket,
    "plane",
    mat("#fff5dc", { map: label }),
    0,
    0,
    0,
    1.32,
    0.7,
    1,
    -Math.PI / 2,
  );
  const desk = mat("#e9c8a7", {
    map: maps.wood,
    bumpMap: maps.wood,
    bumpScale: 0.025,
  });
  put(base, "box", desk, 0, -0.19, 0, 64, 0.27, 56);
  put(base, "plane", mat("#d5ddc2", { map: maps.wall }), 0, 7, -10, 52, 20, 1);
  for (const [x, z, angle] of [
    [-2.58, 1.17, -0.45],
    [-2.4, 1.58, -0.16],
  ]) {
    const card = group(base, "Travel keepsake", x, -0.045 + (z - 1) * 0.015, z);
    card.rotation.y = angle;
    put(card, "box", mat("#c9af88"), 0, 0.008, 0, 1.04, 0.018, 0.64);
    put(
      card,
      "plane",
      mat("#fff0d4", { map: maps.postcard }),
      0,
      0.02,
      0,
      0.98,
      0.57,
      1,
      -Math.PI / 2,
    );
  }
  const sprig = group(
    base,
    "Pressed flowers on the postcards",
    -2.76,
    -0.016,
    1.8,
  );
  sprig.rotation.y = -0.57;
  const stems = mat("#908054"),
    petals = mat("#cfa6ae"),
    pollen = mat("#c5a160");
  for (const [dx, dz] of [
    [-0.22, -0.38],
    [0.01, -0.51],
    [0.18, -0.45],
    [0.14, -0.25],
  ]) {
    kit.beam(sprig, [0, 0.004, 0], [dx, 0.044, dz], 0.009, stems);
    for (let j = 0; j < 5; j++) {
      const a = (j * Math.PI * 2) / 5;
      put(
        sprig,
        "sphere",
        petals,
        dx + 0.038 * Math.cos(a),
        0.045,
        dz + 0.038 * Math.sin(a),
        0.041,
        0.008,
        0.025,
        0,
        -a,
      );
    }
    put(sprig, "sphere", pollen, dx, 0.054, dz, 0.017, 0.009, 0.016);
  }
  batch(base);
  batch(lid);
  return lid;
}
