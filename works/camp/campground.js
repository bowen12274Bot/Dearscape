import * as T from "three";
import { cottonFly } from "./tent-cloth.js";
import { buildHearth } from "./hearth.js";
import { ground } from "./terrain.js";

const vec = (x, y, z) => new T.Vector3(x, y, z);
const smooth = T.MathUtils.smoothstep;
function panel(cols, rows, vertex) {
  const xyz = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows;
      xyz.push(...vertex(u, v));
      uv.push(u, v);
      const a = j * (cols + 1) + i;
      if (i < cols && j < rows)
        idx.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function surface(color, extra = {}) {
  return new T.MeshStandardMaterial({ color, roughness: 0.88, ...extra });
}
export function buildCamp(scene, maps, rand, low) {
  const wood = surface("#816348"),
    endgrain = surface("#af8c63"),
    cord = surface("#c9b587"),
    iron = surface("#42403b", { metalness: 0.46, roughness: 0.49 }),
    brass = surface("#aa8650", { metalness: 0.53, roughness: 0.34 });
  function woodFinish(mat, end) {
    mat.onBeforeCompile = (s) => {
      s.vertexShader =
        "varying vec3 localWood;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nlocalWood=position;",
        );
      s.fragmentShader =
        "varying vec3 localWood;\n" +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      float radial=length(localWood.xz+vec2(.012,-.023));
      float grain=${end ? "radial*285.+sin(localWood.z*26.)*.55" : "atan(localWood.z,localWood.x)*37.+2.8*sin(localWood.y*9.+localWood.x*14.)"};
      float detail=.5+.5*sin(grain+1.4*sin(grain*.31));
      diffuseColor.rgb*=.59+.41*detail+.095*sin(grain*4.3);
      `,
        );
    };
    mat.customProgramCacheKey = () => (end ? "growth-rings" : "pine-bark");
  }
  woodFinish(wood, false);
  woodFinish(endgrain, true);
  function mesh(parent, g, m, x = 0, y = 0, z = 0) {
    const item = new T.Mesh(g, m);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function rod(parent, a, b, r, m, tip = r) {
    const axis = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5);
    const item = mesh(
      parent,
      new T.CylinderGeometry(tip, r, axis.length(), 9),
      m,
      ...mid.toArray(),
    );
    item.quaternion.setFromUnitVectors(vec(0, 1, 0), axis.normalize());
    return item;
  }
  function ring(parent, x, y, z, r, tube, mat, xy = false) {
    const item = mesh(
      parent,
      new T.TorusGeometry(r, tube, 7, 28),
      mat,
      x,
      y,
      z,
    );
    if (!xy) item.rotation.x = Math.PI / 2;
    return item;
  }
  const initialObjects = new Set(scene.children);
  const tent = new T.Group();
  tent.position.set(1.8, ground(1.8, -0.6) + 0.035, -0.6);
  tent.rotation.y = -0.68;
  scene.add(tent);
  const lampLocal = vec(0.33, 0.71, 1.09),
    wick = { value: 1 };
  const tentCloth = cottonFly(maps.cloth, lampLocal, wick);
  const doorCloth = cottonFly(maps.flap, lampLocal, wick, true);
  const cloths = [];
  function fabric(parent, g, material, amp) {
    const p = g.attributes.position,
      base = p.array.slice();
    cloths.push({ p, base, g, amp });
    mesh(parent, g, material);
  }
  const canvasPoint = (side, u, v) => {
    const tension = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    const pleat =
      tension *
      (0.038 * Math.cos(21 * u + 3 * v) + 0.031 * Math.sin(34 * u - 8 * v));
    return [
      side * (0.015 + v * 1.31 - 0.11 * tension + pleat),
      2.06 -
        1.79 * v -
        0.115 * Math.sin(Math.PI * v) -
        0.125 * Math.sin(Math.PI * u) * (1 - v) +
        pleat * 0.69,
      1.47 - 2.94 * u,
    ];
  };
  for (const side of [-1, 1]) {
    fabric(
      tent,
      panel(36, 18, (u, v) => canvasPoint(side, u, v)),
      tentCloth,
      0.075,
    );
    const wall = panel(20, 4, (u, v) => [
      side * (1.325 - 0.105 * v),
      0.27 * (1 - v),
      1.47 - 2.94 * u,
    ]);
    fabric(tent, wall, tentCloth, 0.025);
    for (const z of [-1.47, 1.47]) {
      rod(tent, vec(0, 2.06, z), vec(side * 1.325, 0.27, z), 0.018, cord);
      const pin = vec(side * 1.91, 0.01, z + Math.sign(z) * 0.35);
      rod(tent, vec(side * 1.325, 0.27, z), pin, 0.008, cord);
      rod(
        tent,
        pin.clone().add(vec(0, -0.07, 0)),
        pin.clone().add(vec(0.03, 0.12, 0.04)),
        0.021,
        iron,
      );
    }
    for (const z of [-0.62, 0.52]) {
      const tab = vec(side * 1.325, 0.27, z),
        stake = vec(side * 1.63, 0.02, z + 0.09);
      rod(tent, tab, stake, 0.007, cord);
      rod(
        tent,
        stake.clone().add(vec(0, -0.04, 0)),
        stake.clone().add(vec(0.02, 0.08, 0.01)),
        0.013,
        iron,
      );
    }
    const flapPoint = (u, v) => [
      side *
        (0.021 +
          (1 - v) *
            ((side > 0 ? 0.33 : 0.63) +
              (side > 0 ? 0.95 : 0.65) * u +
              0.07 * Math.sin(5.4 * v))),
      0.07 + 1.98 * v,
      1.485 +
        0.066 *
          Math.sin(v * 3.14) *
          (Math.sin(u * 12.7) + 0.71 * Math.sin(u * 19 + v * 3.1)),
    ];
    fabric(tent, panel(16, 18, flapPoint), doorCloth, 0.038);
    const binding = surface("#685548");
    for (let j = 0; j < 9; j++) {
      const a = vec(...flapPoint(0, j / 9)),
        b = vec(...flapPoint(0, (j + 1) / 9));
      rod(tent, a, b, 0.01, binding);
      if (j > 0 && j % 2) {
        const tab = vec(...flapPoint(0.86, j / 9));
        rod(
          tent,
          tab,
          tab.clone().add(vec(-side * 0.041, -0.037, 0.023)),
          0.011,
          binding,
        );
      }
    }
  }
  mesh(
    tent,
    panel(12, 10, (u, v) => [
      (u - 0.5) * 2.57 * (1 - v),
      0.02 + 1.96 * v,
      -1.47,
    ]),
    tentCloth,
  );
  for (const z of [-1.51, 1.51]) {
    for (const s of [-1, 1])
      rod(
        tent,
        vec(s * 1.23, 0.01, z),
        vec(-s * 0.11, 2.23, z),
        0.03,
        wood,
        0.021,
      );
    for (let j = 0; j < 4; j++)
      ring(tent, 0, 2.04 + j * 0.019, z, 0.057, 0.009, cord);
  }
  rod(tent, vec(0, 2.06, -1.62), vec(0, 2.06, 1.64), 0.034, wood);
  mesh(
    tent,
    new T.BoxGeometry(1.67, 0.095, 2.45),
    surface("#4a3934"),
    -0.03,
    0.064,
    0,
  );
  const blanket = mesh(
    tent,
    new T.CapsuleGeometry(0.235, 1.23, 5, 18),
    surface("#4d574f"),
    -0.35,
    0.18,
    -0.1,
  );
  blanket.scale.x = 1.43;
  blanket.rotation.x = Math.PI / 2;
  const throwMaterial = surface("#57524b", { side: T.DoubleSide });
  throwMaterial.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec2 throwUV;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nthrowUV=uv;",
      );
    s.fragmentShader =
      "varying vec2 throwUV;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float stripe=mod(throwUV.y*14.,1.);
      diffuseColor.rgb*=.70+.32*smoothstep(.08,.21,stripe);
      diffuseColor.rgb+=vec3(.055,.032,.008)*(1.-smoothstep(.02,.14,abs(throwUV.y-.75)));
    `,
      );
  };
  mesh(
    tent,
    panel(29, 16, (u, v) => {
      const a = (u - 0.5) * 3.18,
        fall = Math.max(0, v - 0.7) / 0.3;
      return [
        -0.35 + (0.36 + 0.02 * Math.sin(v * 9)) * Math.sin(a),
        0.17 +
          0.25 * Math.cos(a) * (1 - 0.79 * fall) +
          0.022 * Math.sin(u * 31 + v * 2.9),
        0.22 + 0.59 * v + 0.03 * Math.cos(u * 19) * fall,
      ];
    }),
    throwMaterial,
  );
  const quilting = surface("#3f4943");
  for (let i = 0; i < 7; i++) {
    const z = -0.62 + i * 0.17;
    const stitch = mesh(
      tent,
      new T.TorusGeometry(0.231, 0.004, 5, 30, Math.PI),
      quilting,
      -0.35,
      0.18,
      z,
    );
    stitch.scale.x = 1.43;
  }
  const pad = mesh(
    tent,
    new T.CylinderGeometry(0.19, 0.19, 0.82, 18),
    surface("#96795d"),
    0.39,
    0.2,
    -0.81,
  );
  pad.rotation.z = Math.PI / 2;
  const inside = new T.PointLight("#ff9b39", 14, 5, 1.55);
  inside.position.copy(lampLocal);
  tent.add(inside);
  mesh(
    tent,
    new T.CylinderGeometry(0.059, 0.072, 0.065, 12),
    brass,
    lampLocal.x,
    lampLocal.y - 0.075,
    lampLocal.z,
  );
  mesh(
    tent,
    new T.CapsuleGeometry(0.044, 0.064, 3, 10),
    new T.MeshBasicMaterial({ color: "#ffd18a" }),
    ...lampLocal.toArray(),
  );
  // A hanging brace interrupts the lamp's footprint on the side panel.
  rod(tent, vec(0.93, 0.08, 0.85), vec(0.21, 1.51, 0.52), 0.017, wood);

  const fx = -0.68,
    fz = 1.08,
    fy = ground(fx, fz) + 0.025;
  const fire = new T.Group();
  fire.position.set(fx, fy, fz);
  scene.add(fire);
  const animateHearth = buildHearth(fire, maps, rand, low);
  const lampPost = vec(0.08, ground(0.08, 0.55), 0.55);
  rod(
    scene,
    lampPost,
    lampPost.clone().add(vec(0.034, 1.7, -0.024)),
    0.039,
    wood,
    0.023,
  );
  rod(
    scene,
    lampPost.clone().add(vec(-0.13, 1.6, 0.01)),
    lampPost.clone().add(vec(0.54, 1.69, 0.005)),
    0.029,
    wood,
  );
  const pendulum = new T.Group();
  pendulum.position.copy(lampPost).add(vec(0.38, 1.67, 0));
  scene.add(pendulum);
  rod(pendulum, vec(0, 0, 0), vec(0, -0.11, 0), 0.008, iron);
  const handle = ring(pendulum, 0, -0.19, 0, 0.089, 0.009, iron, true);
  handle.scale.y = 1.22;
  const lamp = new T.Group();
  lamp.position.y = -0.46;
  pendulum.add(lamp);
  mesh(
    lamp,
    new T.CylinderGeometry(0.105, 0.078, 0.075, 18),
    brass,
    0,
    0.025,
    0,
  );
  mesh(
    lamp,
    new T.CylinderGeometry(0.077, 0.103, 0.041, 18),
    iron,
    0,
    0.218,
    0,
  );
  mesh(lamp, new T.ConeGeometry(0.085, 0.061, 18), brass, 0, 0.257, 0);
  const glass = surface("#ffdca2", {
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    roughness: 0.18,
  });
  mesh(lamp, new T.SphereGeometry(0.091, 18, 14), glass, 0, 0.134, 0).scale.y =
    1.03;
  mesh(
    lamp,
    new T.SphereGeometry(0.035, 12, 10),
    new T.MeshBasicMaterial({ color: "#ffe6a1" }),
    0,
    0.135,
    0,
  ).scale.y = 1.75;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    rod(
      lamp,
      vec(0.088 * Math.cos(a), 0.057, 0.088 * Math.sin(a)),
      vec(0.08 * Math.cos(a), 0.205, 0.08 * Math.sin(a)),
      0.006,
      iron,
    );
  }
  const bulb = new T.PointLight("#ffb255", 1.45, 4, 1.7);
  bulb.position.y = 0.146;
  lamp.add(bulb);
  // Enamel kettle, lid, wire bail, stump and split fuel around the hearth.
  const pot = new T.Group();
  pot.position.set(0.42, ground(0.42, 1.53) + 0.015, 1.53);
  scene.add(pot);
  const enamel = surface("#546266", { metalness: 0.38, roughness: 0.41 });
  mesh(
    pot,
    new T.LatheGeometry(
      [
        [0.12, 0],
        [0.18, 0.04],
        [0.19, 0.19],
        [0.15, 0.26],
        [0.13, 0.28],
      ].map((v) => new T.Vector2(...v)),
      28,
    ),
    enamel,
  );
  mesh(pot, new T.ConeGeometry(0.16, 0.043, 28), iron, 0, 0.28, 0);
  mesh(pot, new T.SphereGeometry(0.028, 10, 8), wood, 0, 0.315, 0);
  const bail = ring(pot, 0, 0.29, 0, 0.156, 0.01, iron, true);
  bail.scale.y = 1.23;
  rod(pot, vec(-0.145, 0.11, 0), vec(-0.275, 0.26, 0.016), 0.06, enamel, 0.035);
  const stump = mesh(
    scene,
    new T.CylinderGeometry(0.22, 0.28, 0.4, 17),
    wood,
    1.05,
    ground(1.05, 2.9) + 0.18,
    2.9,
  );
  mesh(
    scene,
    new T.CylinderGeometry(0.216, 0.22, 0.016, 17),
    endgrain,
    stump.position.x,
    stump.position.y + 0.204,
    stump.position.z,
  );
  for (let i = 0; i < 12; i++) {
    const a = i * 2.399,
      r = 0.232;
    rod(
      scene,
      stump.position
        .clone()
        .add(vec(r * 1.09 * Math.cos(a), -0.174, r * 1.09 * Math.sin(a))),
      stump.position
        .clone()
        .add(
          vec(
            r * 0.94 * Math.cos(a + 0.023),
            0.19,
            r * 0.94 * Math.sin(a + 0.023),
          ),
        ),
      0.014,
      wood,
      0.007,
    );
  }
  const cup = new T.Group();
  cup.position.copy(stump.position).add(vec(-0.035, 0.219, 0.021));
  scene.add(cup);
  mesh(
    cup,
    new T.LatheGeometry(
      [
        [0.055, 0.001],
        [0.073, 0.008],
        [0.079, 0.122],
        [0.075, 0.126],
        [0.067, 0.119],
        [0.061, 0.019],
      ].map((v) => new T.Vector2(...v)),
      22,
    ),
    surface("#708980", {
      side: T.DoubleSide,
      metalness: 0.22,
      roughness: 0.44,
    }),
  );
  ring(cup, 0, 0.125, 0, 0.077, 0.005, iron);
  mesh(
    cup,
    new T.CylinderGeometry(0.069, 0.069, 0.006, 21),
    surface("#332820"),
    0,
    0.105,
    0,
  );
  const ear = ring(cup, 0.096, 0.073, 0, 0.035, 0.009, enamel, true);
  ear.scale.y = 1.16;
  for (let i = 0; i < 7; i++) {
    const x = -1.74 + (i % 4) * 0.135,
      z = 0.08 + (i % 3) * 0.041,
      y = ground(x, z) + 0.073 + (i > 3 ? 0.095 : 0);
    const a = vec(x, y, z),
      b = vec(x + 0.26 + rand() * 0.04, y + 0.015, z - 0.34 - rand() * 0.17);
    const log = rod(scene, a, b, 0.076, wood, 0.059);
    const disc = mesh(
      scene,
      new T.CylinderGeometry(0.071, 0.071, 0.006, 10),
      endgrain,
      ...a.toArray(),
    );
    disc.quaternion.copy(log.quaternion);
  }
  function glow(parent, x, y, z, size, opacity) {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const ctx = c.getContext("2d"),
      gr = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, "rgba(255,197,108,0.8)");
    gr.addColorStop(0.14, "rgba(255,151,57,.43)");
    gr.addColorStop(0.5, "rgba(243,83,17,.15)");
    gr.addColorStop(1, "rgba(243,83,17,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 96, 96);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: tex,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity,
      }),
    );
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    parent.add(s);
    return s;
  }
  for (const object of scene.children) {
    if (initialObjects.has(object)) continue;
    object.traverse((child) => {
      if (!child.isMesh || child.material.transparent) return;
      child.castShadow = true;
      child.receiveShadow = true;
    });
  }
  const haze = glow(fire, 0, 0.44, 0, 1.9, 0.66);
  glow(lamp, 0, 0.14, 0, 0.6, 0.84);
  return {
    update(t) {
      const gust = smooth(t, 5.2, 6.8) * (1 - smooth(t, 8.4, 10.3));
      for (const { p, base, g, amp } of cloths) {
        const uv = g.attributes.uv;
        for (let i = 0; i < p.count; i++) {
          const u = uv.getX(i),
            v = uv.getY(i),
            w = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
          p.setX(
            i,
            base[i * 3] +
              amp * w * (0.2 + gust) * Math.sin(7 * u + 4 * v - t * 4.5),
          );
        }
        p.needsUpdate = true;
        g.computeVertexNormals();
      }
      animateHearth(t, gust);
      haze.material.opacity = 0.39 + 0.055 * Math.sin(t * 12.1) + gust * 0.06;
      wick.value = 1 + 0.031 * Math.sin(3.2 * t) + 0.025 * Math.cos(7.4 * t);
      inside.intensity = 1.35 * wick.value;
      pendulum.rotation.z = (0.03 + gust * 0.24) * Math.sin(t * 4.15);
      pendulum.rotation.x = 0.03 * Math.sin(t * 3.6 + 0.3);
    },
  };
}
