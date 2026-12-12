import { MathUtils, Vector3 } from "three";

export const shots = [
  {
    name: "雪峰下紮營",
    start: 0,
    end: 4.7,
    keyTime: 2.1,
    wide: [
      [1.1, 2.17, 10.8],
      [0.12, 1.94, 9.4],
      [0.0, 2.17, -1.1],
      [0.05, 2.14, -1.2],
      48,
    ],
    tall: [
      [0.5, 1.88, 8.4],
      [0.04, 1.72, 7.9],
      [0.5, 2.13, -1.1],
      [0.52, 2.1, -1.05],
      57,
    ],
  },
  {
    name: "風過營燈",
    start: 4.7,
    end: 9.2,
    keyTime: 7.25,
    wide: [
      [-1.88, 1.64, 5.65],
      [-0.82, 1.51, 5.02],
      [0.34, 0.9, 0.45],
      [0.46, 0.9, 0.47],
      43,
    ],
    tall: [
      [-2.3, 1.53, 5.51],
      [-1.51, 1.44, 5.11],
      [0.18, 0.92, 0.4],
      [0.22, 1.05, 0.45],
      49,
    ],
  },
  {
    name: "營地上空的流星",
    start: 9.2,
    end: 14.1,
    keyTime: 12.08,
    wide: [
      [-0.89, 1.5, 6.15],
      [-1.32, 2.38, 13.45],
      [0.44, 1.21, 0.08],
      [0.12, 4.55, -4.4],
      57,
    ],
    tall: [
      [-1.21, 1.5, 6.24],
      [-0.42, 2.16, 10.95],
      [0.34, 1.33, 0.1],
      [0.52, 3.87, -2.8],
      65,
    ],
  },
  {
    name: "把星夜寄給你",
    start: 14.1,
    end: 18,
    keyTime: 17.5,
    wide: [
      [0.35, 1.88, 9.1],
      [1.1, 2.17, 10.8],
      [0.38, 2.3, -1.4],
      [0.0, 2.17, -1.1],
      48,
    ],
    tall: [
      [0.03, 1.65, 7.4],
      [0.5, 1.88, 8.4],
      [0.52, 2.0, -1.05],
      [0.5, 2.13, -1.1],
      57,
    ],
  },
];
export const duration = shots.at(-1).end;
export function shotAt(t) {
  const i = shots.findIndex((s) => t < s.end);
  return i === -1 ? shots.length - 1 : i;
}
const target = new Vector3(),
  to = new Vector3();
export function aim(camera, t, aspect, view) {
  const s = view === "story" ? shots[shotAt(t)] : shots.at(-1);
  const [a, b, c, d, fov] = aspect < 1 ? s.tall : s.wide;
  const stop = s === shots[2] ? 11.58 : s === shots[3] ? 17.1 : s.end;
  const u = view === "story" ? MathUtils.smoothstep(t, s.start, stop) : 1;
  camera.position.fromArray(a).lerp(to.fromArray(b), u);
  target.fromArray(c).lerp(to.fromArray(d), u);
  camera.aspect = aspect;
  camera.fov = fov;
  camera.lookAt(target);
  camera.updateProjectionMatrix();
}
