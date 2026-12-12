import * as T from "three";
import { clay, curve, mesh, sampler, surface, vec } from "./geometry.js";

const paperWidth = 1.38,
  paperHeight = 0.68;
export const bowPosition = vec(0.53, 0.115, 1.98);
const ease = T.MathUtils.smootherstep;

function paperTexture(inscription, outside) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext("2d", { willReadFrequently: true }),
    random = sampler(842);
  c.fillStyle = outside ? "#efdbca" : "#fff0dc";
  c.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 22000; i++) {
    c.fillStyle = i % 2 ? "rgba(127,74,65,.055)" : "rgba(255,255,255,.32)";
    c.fillRect(random() * 1024, random() * 512, 1 + random() * 3, 1);
  }
  c.strokeStyle = "#b79778";
  c.lineWidth = 2;
  c.strokeRect(23, 23, 978, 466);
  c.lineWidth = 1;
  c.strokeRect(30, 30, 964, 452);
  c.textAlign = "center";
  c.fillStyle = "#6e3645";
  c.font = "italic 30px Georgia";
  c.fillText(outside ? "Dearscape" : "A Wish for You", 512, 90);
  const script = "'DFKai-SB','KaiTi','Microsoft JhengHei',serif";
  if (outside || !inscription) {
    c.font = (outside ? "74" : "117") + "px " + script;
    c.fillText(outside ? "給今天的你" : "生日快樂", 512, 306);
  } else {
    // Fit separate lines for the greeting, wish and signature inside the fold.
    for (let size = 68; size >= 13; size--) {
      c.font = size + "px " + script;
      const lines = [];
      for (const paragraph of [
        inscription.to,
        inscription.message,
        inscription.from,
      ]
        .join("\n")
        .split(/\r?\n/)) {
        if (!paragraph.trim()) continue;
        let line = "";
        for (const ch of paragraph) {
          if (line && c.measureText(line + ch).width > 880) {
            lines.push(line);
            line = "";
          }
          line += ch;
        }
        lines.push(line);
      }
      if (lines.length * size * 1.25 > 304 && size > 13) continue;
      // The full inscription is also revealed as selectable, reflowable page text.
      const step = Math.min(size * 1.25, 304 / Math.max(1, lines.length));
      lines.forEach((line, i) =>
        c.fillText(
          line,
          512,
          264 + (i - (lines.length - 1) / 2) * step + size * 0.32,
        ),
      );
      break;
    }
  }
  c.fillStyle = "#a87861";
  c.font = "18px Georgia";
  c.fillText("D E A R S C A P E     ·     0 4", 512, 446);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function note(scene, inscription) {
  // The crease stays on the table. The lower leaf supports the cover as it
  // closes; the cover opens into free space, showing its printed inner face.
  const frame = new T.Group();
  frame.position.set(0.5, 0.032, 1.66);
  frame.rotation.y = 0.17;
  scene.add(frame);
  const thickness = 0.006;
  const base = mesh(
    frame,
    new T.BoxGeometry(paperWidth, thickness, paperHeight),
    clay("#e3c3ae", 0.94),
  );
  base.position.z = paperHeight / 2;
  const hinge = new T.Group();
  hinge.position.y = thickness + 0.001;
  frame.add(hinge);
  const edge = clay("#d3ac96", 0.86);

  const ink = { value: 0 };
  const texture = paperTexture(inscription, false);
  const face = clay("white", 0.94, { map: texture });
  // Reveal the printed lines across the inner sheet as the last wick lights.
  face.onBeforeCompile = (shader) => {
    shader.uniforms.inkProgress = ink;
    shader.fragmentShader =
      "uniform float inkProgress;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
           float writing = step(.075,vMapUv.x)*step(vMapUv.x,.925)
             *step(.19,vMapUv.y)*step(vMapUv.y,.80);
           float unprinted = smoothstep(inkProgress*1.12-.06,inkProgress*1.12,vMapUv.x);
           float darkInk = 1.-smoothstep(.47,.72,diffuseColor.g);
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.871,.716),writing*unprinted*darkInk);`,
      );
  };
  const outside = paperTexture(null, true);
  outside.center.set(0.5, 0.5);
  outside.rotation = Math.PI;
  const sheet = mesh(
    hinge,
    new T.BoxGeometry(paperWidth, paperHeight, thickness),
    [edge, edge, edge, edge, face, clay("white", 0.94, { map: outside })],
  );
  sheet.position.y = paperHeight / 2;

  return (time) => {
    ink.value = ease(time, 3.84, 4.85);
    const lift = ease(time, 2.45, 4.55);
    const tail = Math.max(0, time - 4.55);
    hinge.rotation.x =
      Math.PI / 2 -
      0.012 -
      1.75 * lift -
      0.034 * Math.sin(tail * 9) * Math.exp(-5 * tail);
  };
}

function satin() {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 128;
  const c = canvas.getContext("2d");
  const g = c.createLinearGradient(0, 0, 0, 128);
  for (const [t, color] of [
    [0, "#c19a86"],
    [0.026, "#f0c2a6"],
    [0.045, "#9b5668"],
    [0.1, "#b76e7b"],
    [0.75, "#c4868c"],
    [0.95, "#aa6376"],
    [0.98, "#efc3ac"],
    [1, "#ad8272"],
  ])
    g.addColorStop(t, color);
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 128);
  for (let i = 0; i < 32; i += 2) {
    c.fillStyle = "rgba(255,240,235,.06)";
    c.fillRect(i, 0, 1, 128);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.repeat.x = 50;
  return new T.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.4,
    metalness: 0.13,
    sheen: 1,
    sheenColor: new T.Color("#ffdad0"),
    sheenRoughness: 0.31,
    side: T.DoubleSide,
  });
}

// Each pose is a continuous strip with a woven edge. Local X spans the table.
function strip(points, rolls, width, gathered = false) {
  const path = curve(points);
  return surface(100, 6, (u, v) => {
    const point = path.getPointAt(u),
      along = path.getTangentAt(u);
    const index = u * (rolls.length - 1),
      lo = Math.min(rolls.length - 2, Math.floor(index));
    const side = vec(0, 1, 0)
      .cross(along)
      .normalize()
      .applyAxisAngle(
        along,
        T.MathUtils.lerp(rolls[lo], rolls[lo + 1], index - lo),
      );
    const fullness = gathered
      ? 0.28 + 0.72 * ease(Math.abs(point.x), 0.06, 0.34)
      : 1;
    return point
      .addScaledVector(side, (v - 0.5) * width * fullness)
      .addScaledVector(
        along.clone().cross(side),
        0.012 * Math.sin(v * Math.PI),
      );
  });
}
function ribbon(scene) {
  // The two loops feed through the centre, so the flat bow and long loose tail
  // are poses of the same ribbon rather than a swap between unrelated meshes.
  const tied = [
    [-1.26, -0.011, 0.51],
    [-0.72, -0.003, 0.33],
    [-0.4, 0.037, 0.2],
    [-0.068, 0.086, 0.074],
    [-0.24, 0.235, 0.037],
    [-0.44, 0.225, -0.016],
    [-0.47, 0.146, -0.068],
    [-0.27, 0.119, -0.123],
    [-0.012, 0.07, -0.085],
    [0.27, 0.125, -0.12],
    [0.46, 0.17, -0.068],
    [0.43, 0.235, -0.012],
    [0.23, 0.207, 0.025],
    [0.068, 0.086, 0.077],
    [0.37, 0.037, 0.2],
    [0.7, 0.002, 0.29],
    [1.06, 0.0, 0.35],
  ];
  const tug = tied.map(([x, y, z], i) => [
    x * (i < 3 ? 1.12 : 1.02),
    y + (i > 11 ? (0.12 * (i - 11)) / 3 : 0.025 * Math.sin(i * 0.7)),
    z + (i > 11 ? 0.13 : 0),
  ]);
  const lifted = [
    [-3.2, 0.11, 2.3856],
    [-2.57, 0.26, 1.2541],
    [-2.1, 0.94, -0.1535],
    [-1.61, 1.21, -0.6988],
    [-1.17, 0.92, -0.4627],
    [-0.91, 0.42, -0.1839],
    [-0.64, 0.26, 0.5079],
    [-0.3, 0.44, 1.1529],
    [0.08, 0.69, 2.0543],
    [0.45, 0.65, 2.5401],
    [0.66, 0.41, 2.4937],
    [0.97, 0.29, 1.9356],
  ];
  const falling = [
    [-3.55, 0.0, 0.98],
    [-2.7, 0.14, 0.85],
    [-2.06, 0.43, 0.7],
    [-1.56, 0.41, 0.67],
    [-1.07, 0.12, 0.69],
    [-0.65, 0.13, 0.78],
    [-0.27, 0.32, 0.86],
    [0.24, 0.28, 0.93],
    [0.67, 0.14, 0.96],
    [1.03, 0.08, 0.94],
  ];
  const rested = [
    [-3.57, -0.032, 0.77],
    [-2.83, -0.017, 0.58],
    [-2.3, 0.08, 0.39],
    [-1.85, 0.133, 0.36],
    [-1.32, -0.012, 0.48],
    [-0.84, -0.023, 0.67],
    [-0.37, 0.053, 0.81],
    [0.17, 0.117, 0.9],
    [0.59, 0.011, 0.97],
    [1.05, -0.021, 1.02],
  ];
  const loopRoll = [
    0, 0.2, 0.8, 1.45, 1.19, 2.85, 1.5, 0.8, 1.46, 2.8, 1.6, 0.5, 0.2, 0.02,
  ];
  const looseRoll = [0, 0.65, 1.62, 1.22, 0.25, -0.52, 0.2, 1.03, 0.38, 0.02];
  const base = strip(tied, loopRoll, 0.142, true);
  const targets = [
    strip(tug, loopRoll, 0.142, true),
    strip(lifted, looseRoll, 0.142),
    strip(falling, looseRoll, 0.142),
    strip(rested, looseRoll, 0.142),
  ];
  for (const name of ["position", "normal"])
    base.morphAttributes[name] = targets.map((g) => g.attributes[name]);
  const cloth = satin(),
    band = mesh(scene, base, cloth);
  band.position.copy(bowPosition);
  // The wrap over the crossing slips away as the loops straighten.
  const knot = mesh(
    scene,
    surface(24, 14, (u, v) => {
      const a = u * 2 * Math.PI,
        width = Math.abs(2 * v - 1);
      const gather =
        0.82 + 0.18 * width + 0.11 * Math.sin(v * 5 * Math.PI + a * 0.4);
      return vec(
        (v - 0.5) * 2,
        Math.cos(a) * gather + 0.22 * (v - 0.5),
        Math.sin(a) * gather,
      );
    }),
    cloth,
  );
  knot.position.copy(bowPosition);
  knot.position.y += 0.09;
  const keys = [0, 1.28, 2.45, 3.95, 5.85];
  return (time) => {
    const weights = band.morphTargetInfluences;
    weights.fill(0);
    const t = Math.min(time, keys.at(-1));
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1]) i++;
    const p = ease(t, keys[i], keys[i + 1]);
    if (i > 0) weights[i - 1] = 1 - p;
    weights[i] = p;
    const tight = 1 - ease(time, 1.3, 1.98);
    knot.visible = tight > 0.001;
    knot.scale.set(0.08 * tight, 0.06 * tight, 0.088 * tight);
  };
}

export function birthdayLetter(scene, inscription) {
  const fold = note(scene, inscription),
    untie = ribbon(scene);
  return (time) => {
    fold(time);
    untie(time);
  };
}
