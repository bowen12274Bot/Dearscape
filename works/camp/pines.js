import * as T from "three";
import { ground } from "./terrain.js";

// Branches are placed in whorls but skip individual limbs. The last year's
// growth carries the needle fans, leaving the inner bough and trunk visible.
export function pineBuilder(instance, maps, low) {
  const stem = new T.CylinderGeometry(0.26, 1, 1, 7);
  const bark = new T.MeshLambertMaterial();
  bark.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec2 barkUV;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nbarkUV=uv;",
      );
    s.fragmentShader =
      "varying vec2 barkUV;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float crack=barkUV.x*37.+.23*sin(barkUV.y*17.)+.24*sin(barkUV.y*52.+barkUV.x*15.);
      float ridged=sin(6.283*crack)*sin(15.9*crack+.6*cos(barkUV.y*29.));
      diffuseColor.rgb*=.68+.31*ridged-.23*(1.-smoothstep(.02,.12,abs(fract(crack)-.5)));
    `,
      );
  };
  const leaf = [maps.tip, maps.fan].map(
    (map) =>
      new T.MeshLambertMaterial({
        map,
        side: T.DoubleSide,
        alphaTest: 0.29,
      }),
  );
  const sprays = leaf.map(() => {
    const g = new T.PlaneGeometry(1, 1, 2, 1);
    g.translate(0.5, 0, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setZ(i, 0.09 * Math.sin(Math.PI * p.getX(i)));
    g.computeVertexNormals();
    return g;
  });
  for (const geometry of [stem, ...sprays]) geometry.userData.pine = true;
  const axis = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const rotation = new T.Euler(0, 0, 0, "YXZ"),
    orientation = new T.Quaternion();
  function limb(a, b, r, col) {
    axis.subVectors(b, a);
    const len = axis.length();
    orientation.setFromUnitVectors(up, axis.normalize());
    rotation.setFromQuaternion(orientation, "YXZ");
    instance(
      stem,
      bark,
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      (a.z + b.z) / 2,
      r,
      len,
      r,
      col,
      rotation.x,
      rotation.y,
      rotation.z,
    );
  }
  return function spruce(x, z, h, near) {
    let seed = (Math.floor(x * 71941) ^ Math.floor(z * 77041)) >>> 0;
    const random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const y = ground(x, z),
      phase = random() * 6.283,
      lean = (random() - 0.5) * 0.032 * h;
    const trunkAt = (u) =>
      new T.Vector3(
        x + lean * u * u,
        y + h * u,
        z + 0.033 * Math.sin(phase + 3 * u) * u * h,
      );
    const base = trunkAt(0),
      crown = trunkAt(1),
      knee = trunkAt(0.54);
    if (near) {
      limb(base, knee, h * 0.017, "#775b47");
      limb(knee, crown, h * 0.009, "#6f6251");
    } else limb(base, crown, h * 0.018, "#586056");
    for (let k = 0; k < 4; k++) {
      const top = trunkAt(0.92 + 0.009 * k),
        size = 0.091 * h;
      instance(
        sprays[k % 2],
        leaf[k % 2],
        top.x,
        top.y,
        top.z,
        size,
        size * 0.7,
        size,
        "#94a990",
        0.53,
        phase + k * 1.57,
        0.92,
      );
    }
    const whorls = near ? (low ? 10 : 13) : 8;
    for (let j = 0; j < whorls; j++) {
      const u = j / (whorls - 1),
        height = 0.185 + 0.79 * u;
      const arms = near ? 5 + Math.floor(random() * 3) : 4;
      for (let k = 0; k < arms; k++) {
        const a = phase + 2.33 * j + (6.283 * (k + 0.31 * random())) / arms;
        const length =
          h * (0.024 + 0.229 * Math.pow(1 - u, 0.74)) * (0.7 + 0.64 * random());
        const origin = trunkAt(height + 0.018 * (random() - 0.5));
        const pitch = 0.03 + 0.49 * u + 0.12 * random();
        function point(distance, lift) {
          return origin
            .clone()
            .add(
              new T.Vector3(
                Math.cos(a) * distance,
                lift,
                -Math.sin(a) * distance,
              ),
            );
        }
        const bend = point(0.52 * length, length * (pitch * 0.42 - 0.14));
        const tip = point(0.91 * length, length * (pitch - 0.02));
        const bare = near && j < 3 && random() < 0.35 - 0.1 * j;
        if (near) {
          limb(
            origin,
            bend,
            h * (0.0045 - 0.0028 * u),
            bare ? "#77634c" : "#655649",
          );
          limb(bend, tip, h * (0.0024 - 0.0013 * u), "#766853");
          if (bare) continue;
          if (j % 3 !== 1) {
            const skirt = length * (0.61 + 0.24 * random());
            instance(
              sprays[1],
              leaf[1],
              bend.x,
              bend.y,
              bend.z,
              skirt,
              skirt * 0.83,
              skirt,
              "#8e9b87",
              0.38 + random() * 0.61,
              a - 0.38 + random() * 0.71,
              -0.49 + pitch * 0.73,
            );
          }
        }
        const branches = near ? (low ? 3 : 5) : 2;
        for (let b = 0; b < branches; b++) {
          const along = near ? 0.21 + b * 0.14 : 0.09 + b * 0.34;
          const start = point(
            length * along,
            length * (pitch * along - 0.105 * Math.sin(Math.PI * along)),
          );
          const yaw =
            a + (b % 2 ? -1 : 1) * (0.18 + 0.44 * random()) * (1 - along);
          const s =
            length * (near ? 0.5 + 0.2 * random() : 0.84 + 0.25 * random());
          const kind = (k + j + b) % 2;
          const tint = near
            ? ["#9da78b", "#aeb59b", "#819688", "#afaf8d"][(b + k) % 4]
            : "#879e97";
          instance(
            sprays[kind],
            leaf[kind],
            start.x,
            start.y,
            start.z,
            s,
            s * (0.72 + 0.39 * random()),
            s,
            tint,
            0.28 + 0.96 * random(),
            yaw,
            pitch + (random() - 0.55) * 0.33,
          );
        }
      }
    }
  };
}
