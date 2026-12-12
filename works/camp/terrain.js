import * as T from "three";
function hash(x, z) {
  const v = Math.sin(x * 127.13 + z * 311.7) * 43758.5453;
  return v - Math.floor(v);
}
export function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    a = T.MathUtils.smoothstep(x - i, 0, 1),
    b = T.MathUtils.smoothstep(z - j, 0, 1);
  return T.MathUtils.lerp(
    T.MathUtils.lerp(hash(i, j), hash(i + 1, j), a),
    T.MathUtils.lerp(hash(i, j + 1), hash(i + 1, j + 1), a),
    b,
  );
}
export function ground(x, z) {
  const drop = T.MathUtils.smoothstep(
    -z + 0.5 * Math.cos(0.32 * x) + 0.16 * x,
    -1,
    35,
  );
  const wild =
    -0.15 -
    12.8 * drop +
    0.16 * (noise(0.45 * x, 0.45 * z) - 0.5) +
    0.24 * Math.sin(x * 0.61 + z * 0.18) +
    (0.28 + drop * 4.2) * (noise(x * 0.15, z * 0.16) - 0.5) +
    0.27 * Math.sin(z * 0.41);
  const edge = Math.max(Math.abs(x - 1) - 2.65, Math.abs(z - 0.45) - 2.25);
  return T.MathUtils.lerp(
    -0.14 + 0.017 * Math.sin(x * 0.73 + z * 0.9),
    wild,
    T.MathUtils.smoothstep(edge, -0.2, 2.8),
  );
}
