import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { batch, painted, randomStream } from "../winter/model-kit.js";

const railY = 0.43,
  bridgeZ = 0.43;
const v = (x, y, z) => new T.Vector3(x, y, z);
const smooth = T.MathUtils.smoothstep;
const riverX = (z) => 0.45 - 0.27 * z + 0.09 * Math.sin(z * 4);
const wrap = (t) => T.MathUtils.euclideanModulo(t, 1);

function buildTrack(kit, land) {
  const { put, mat } = kit;
  const route = new T.CatmullRomCurve3(
    [
      [-1.91, 0.02],
      [-1.78, 0.62],
      [-1.28, 0.91],
      [-0.83, 0.79],
      [-0.43, 0.52],
      [-0.12, bridgeZ],
      [0.33, bridgeZ],
      [0.78, bridgeZ],
      [1.13, bridgeZ],
      [1.57, 0.34],
      [1.86, 0.02],
      [1.78, -0.48],
      [1.27, -0.77],
      [0.46, -0.79],
      [-0.37, -0.69],
      [-1.19, -0.66],
      [-1.68, -0.45],
    ].map(([x, z]) => v(x, railY, z)),
    true,
    "centripetal",
  );
  route.arcLengthDivisions = 700;
  route.updateArcLengths();
  const sleepers = mat("#624731");
  const offsets = [[], []];
  const points = route.getSpacedPoints(260);
  const bed = [],
    uv = [],
    ix = [];
  for (let i = 0; i <= 260; i++) {
    const t = route.getTangentAt(i / 260);
    for (const [index, d] of [-0.059, 0.059].entries())
      offsets[index].push(
        v(points[i].x - t.z * d, railY + 0.016, points[i].z + t.x * d),
      );
    for (const [d, dy] of [
      [-0.119, -0.032],
      [-0.093, -0.011],
      [0.093, -0.011],
      [0.119, -0.032],
    ]) {
      bed.push(points[i].x - t.z * d, railY + dy, points[i].z + t.x * d);
      uv.push(i / 260, (d + 0.119) / 0.238);
    }
    if (i)
      for (let j = 0; j < 3; j++) {
        const k = i * 4 + j;
        ix.push(k - 4, k - 3, k, k - 3, k + 1, k);
      }
  }
  const ballast = new T.BufferGeometry();
  ballast.setAttribute("position", new T.Float32BufferAttribute(bed, 3));
  ballast.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  ballast.setIndex(ix);
  ballast.computeVertexNormals();
  put(land, ballast, mat("#8d816d", { side: T.DoubleSide }), 0, 0, 0);
  for (const rail of offsets) {
    put(
      land,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(rail.slice(0, -1), true),
        320,
        0.008,
        5,
        true,
      ),
      mat("#a6a194", { metalness: 0.49 }),
      0,
      0,
      0,
    );
  }
  for (let i = 0; i < 142; i++) {
    const p = route.getPointAt(i / 142),
      dir = route.getTangentAt(i / 142);
    put(
      land,
      "box",
      sleepers,
      p.x,
      railY - 0.003,
      p.z,
      0.031,
      0.021,
      0.186,
      0,
      -Math.atan2(dir.z, dir.x),
    );
  }
  return { route, points };
}

function buildBridge(kit, land) {
  const { put, mat } = kit;
  const stone = mat("#a89b7b"),
    trim = mat("#d7c9a8"),
    width = 0.252,
    count = 5,
    start = -0.15,
    depth = 0.246;
  const shape = new T.Shape(),
    r = 0.094,
    spring = 0.142;
  shape.moveTo(0, -0.025);
  shape.lineTo(width / 2 - r, -0.025);
  shape.lineTo(width / 2 - r, spring);
  shape.absarc(width / 2, spring, r, Math.PI, 0, true);
  shape.lineTo(width / 2 + r, -0.025);
  shape.lineTo(width, -0.025);
  shape.lineTo(width, 0.405);
  shape.lineTo(0, 0.405);
  shape.closePath();
  const arch = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 18,
  });
  const masonry = ["#aa9d83", "#b4a68c", "#9f947c", "#b8ab90"].map((c) =>
    mat(c),
  );
  for (let i = 0; i < count; i++) {
    const x = start + width * i;
    put(land, arch, stone, x, 0, bridgeZ - depth / 2);
    for (let k = 0; k < 11; k++) {
      const a = ((k + 0.5) * Math.PI) / 11;
      put(
        land,
        "box",
        trim,
        x + width / 2 + Math.cos(a) * (r + 0.014),
        spring + Math.sin(a) * (r + 0.014),
        bridgeZ + depth / 2,
        0.027,
        0.033,
        0.021,
        0,
        0,
        a - Math.PI / 2,
      );
    }
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const bx = ((col + 0.5 + (row % 2) * 0.5) * width) / 4;
        if (
          bx > width - 0.02 ||
          Math.hypot(bx - width / 2, 0.281 + row * 0.046 - spring) < r + 0.032
        )
          continue;
        put(
          land,
          "box",
          masonry[(i + col + row * 2) % 4],
          x + bx,
          0.281 + row * 0.046,
          bridgeZ + depth / 2,
          0.059,
          0.042,
          0.007,
        );
      }
    }
  }
  for (const z of [bridgeZ - depth * 0.52, bridgeZ + depth * 0.52])
    put(
      land,
      "box",
      trim,
      start + (count * width) / 2,
      0.405,
      z,
      count * width + 0.035,
      0.038,
      0.033,
    );
}

function riverTexture() {
  const rng = randomStream(4701);
  const texture = painted(256, 384, (ctx, w, h) => {
    ctx.fillStyle = "#c2d4d2";
    ctx.fillRect(0, 0, w, h);
    // Draw across tile boundaries so no ripple pops into existence midstream.
    for (let i = 0; i < 110; i++) {
      const x = rng() * w,
        y = rng() * h;
      const width = 4 + rng() * 33,
        bend = 1 + rng() * 6;
      ctx.strokeStyle = ["#e1eeea", "#98bdb8", "#f4f2df", "#acc9c6"][i % 4];
      ctx.globalAlpha = 0.45 + rng() * 0.5;
      ctx.lineWidth = 1.4 + rng() * 2.7;
      ctx.lineCap = "round";
      for (const dx of [-w, 0, w])
        for (const dy of [-h, 0, h]) {
          ctx.beginPath();
          ctx.moveTo(x + dx, y + dy);
          ctx.quadraticCurveTo(
            x + dx + width * 0.55,
            y + dy + bend * 2,
            x + dx + width,
            y + dy + bend,
          );
          ctx.stroke();
        }
    }
  });
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(1.4, 4.1);
  return texture;
}

function riverFoam(parent) {
  // Tapered crests travel with the channel. Near the banks they move more slowly.
  const shape = new T.Shape();
  shape.moveTo(-0.048, -0.003);
  shape.quadraticCurveTo(-0.018, 0.012, 0.007, 0.004);
  shape.quadraticCurveTo(0.026, -0.002, 0.048, 0.004);
  shape.quadraticCurveTo(0.025, -0.009, 0.003, -0.003);
  shape.quadraticCurveTo(-0.019, 0.004, -0.048, -0.003);
  const geometry = new T.ShapeGeometry(shape, 6);
  geometry.rotateX(-Math.PI / 2);
  const rng = randomStream(847);
  const lanes = Array.from({ length: 63 }, (_, i) => {
    const offset = (rng() - 0.5) * 0.43;
    return {
      offset,
      start: (i + rng()) / 63,
      speed: 0.066 - 0.1 * Math.abs(offset),
      size: 0.45 + rng() * 1.15,
      angle: (rng() - 0.5) * 0.8,
    };
  });
  const foam = new T.InstancedMesh(
    geometry,
    new T.MeshStandardMaterial({ color: "#c7e1d5", roughness: 0.5 }),
    lanes.length,
  );
  parent.add(foam);
  foam.frustumCulled = false;
  foam.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const crest = new T.Object3D();
  return (time) => {
    lanes.forEach(({ offset, start, speed, size, angle }, i) => {
      const u = wrap(start + time * speed),
        z = -1.32 + 2.64 * u;
      const envelope = smooth(u, 0, 0.04) * (1 - smooth(u, 0.96, 1));
      crest.position.set(riverX(z) + offset, 0.077, z);
      crest.rotation.y = angle + 0.18 * Math.cos(4 * z);
      crest.scale.setScalar(
        size * envelope * (0.84 + 0.16 * Math.sin(12 * z + i)),
      );
      crest.updateMatrix();
      foam.setMatrixAt(i, crest.matrix);
    });
    foam.instanceMatrix.needsUpdate = true;
  };
}

function buildTerrain(kit, land, points, rng, grain) {
  const { mat, put } = kit;
  const nearest = (x, z) => {
    let best = Infinity;
    for (let i = 0; i < points.length; i += 2) {
      const p = points[i];
      best = Math.min(best, (x - p.x) ** 2 + (z - p.z) ** 2);
    }
    return Math.sqrt(best);
  };
  function height(x, z, d = nearest(x, z)) {
    const valley = Math.abs(x - riverX(z));
    const grains =
      Math.sin(x * 33 + z * 11) * Math.cos(z * 26) * 0.012 +
      Math.cos(x * 12 - z * 18) * 0.017;
    const rear =
      (1 - smooth(z, -1.35, -0.45)) * (0.31 + 0.24 * Math.abs(Math.cos(x * 4)));
    const hillside =
      0.34 +
      0.15 * Math.cos(x * 3.3 - z * 2) +
      0.1 * Math.sin(z * 6 + x) +
      rear +
      grains;
    const bank = smooth(valley, 0.18, 0.51);
    const top = T.MathUtils.lerp(0.002, hillside, bank);
    const onBridge = z > 0 && x > -0.15 && x < 1.11;
    const hill = onBridge
      ? Math.min(top, railY - 0.022 + smooth(d, 0.1, 0.2))
      : T.MathUtils.lerp(railY - 0.019, top, smooth(d, 0.115, 0.26));
    const edge = smooth(
      Math.min(2.195 - Math.abs(x), 1.34 - Math.abs(z)),
      0,
      0.22,
    );
    return T.MathUtils.lerp(Math.min(hill, 0.062), hill, edge);
  }
  const geo = new T.PlaneGeometry(4.39, 2.68, 135, 84);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position,
    colors = [],
    color = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      d = nearest(x, z),
      y = height(x, z, d);
    pos.setY(i, y);
    const bed = Math.abs(x - riverX(z));
    color.set(
      y < 0.13
        ? "#918a6e"
        : bed < 0.42
          ? "#929174"
          : d < 0.112
            ? "#93816b"
            : y > 0.66
              ? "#657447"
              : "#7d8749",
    );
    color.multiplyScalar(0.86 + 0.2 * rng() + 0.09 * Math.sin(x * 21 + z * 15));
    colors.push(color.r, color.g, color.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  put(
    land,
    geo,
    mat("#ffffff", {
      vertexColors: true,
      map: grain,
      bumpMap: grain,
      bumpScale: 0.017,
    }),
    0,
    0,
    0,
  );
  // A cutaway earth edge anchors the terrain inside the shallow trunk.
  const edge = [],
    indices = [];
  const corners = [
    [-2.195, -1.34],
    [2.195, -1.34],
    [2.195, 1.34],
    [-2.195, 1.34],
    [-2.195, -1.34],
  ];
  for (let j = 0; j < 4; j++)
    for (let i = 0; i <= 72; i++) {
      const f = i / 72,
        x = T.MathUtils.lerp(corners[j][0], corners[j + 1][0], f),
        z = T.MathUtils.lerp(corners[j][1], corners[j + 1][1], f);
      const a = edge.length / 3;
      edge.push(x, -0.018, z, x, height(x, z), z);
      if (i) indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
    }
  const cliff = new T.BufferGeometry();
  cliff.setAttribute("position", new T.Float32BufferAttribute(edge, 3));
  cliff.setIndex(indices);
  cliff.computeVertexNormals();
  put(land, cliff, mat("#665c40", { side: T.DoubleSide }), 0, 0, 0);
  // River is a ribbon so its surface cannot appear through the rear railway embankment.
  const verts = [],
    idx = [],
    waterUV = [],
    waterColors = [];
  for (let i = 0; i <= 84; i++) {
    const z = -1.33 + (2.66 * i) / 84,
      x = riverX(z);
    for (let j = 0; j < 5; j++) {
      const dx = (j - 2) * 0.127;
      verts.push(x + dx, 0.073 + 0.002 * Math.sin(i * 0.72 + j), z);
      waterUV.push(j / 4, i / 84 + 0.016 * Math.sin(j * 1.6 + z * 3));
      color.set(j === 1 || j === 2 ? "#377c78" : "#8faaa0");
      color.multiplyScalar(0.94 + 0.08 * rng());
      waterColors.push(color.r, color.g, color.b);
      const a = i * 5 + j;
      if (i && j) idx.push(a - 6, a - 1, a, a - 6, a, a - 5);
    }
  }
  const water = new T.BufferGeometry();
  water.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  water.setAttribute("color", new T.Float32BufferAttribute(waterColors, 3));
  water.setAttribute("uv", new T.Float32BufferAttribute(waterUV, 2));
  water.setIndex(idx);
  water.computeVertexNormals();
  const current = riverTexture();
  put(
    land,
    water,
    mat("#ffffff", {
      vertexColors: true,
      map: current,
      bumpMap: current,
      bumpScale: 0.009,
      roughness: 0.24,
      metalness: 0.14,
      side: T.DoubleSide,
    }),
    0,
    0,
    0,
  );
  const rock = mat("#938c74");
  for (let i = 0; i < 140; i++) {
    const z = rng() * 2.59 - 1.3,
      x = riverX(z) + (rng() - 0.5) * 0.76,
      d = nearest(x, z),
      y = height(x, z, d);
    if (d < 0.16) continue;
    if (y < 0.075) {
      // Keep the original distribution of stones and trees around the river.
      rng();
    } else
      put(
        land,
        "stone",
        rock,
        x,
        y,
        z,
        0.016 + rng() * 0.055,
        0.022 + rng() * 0.04,
        0.034 + rng() * 0.048,
        rng(),
        rng(),
        rng(),
      );
  }
  return { height, nearest, current };
}

function carvePeaks(kit, land, ground, rng) {
  const vertices = [],
    colors = [],
    col = new T.Color();
  for (const [x, z, w, h] of [
    [-1.33, -1.09, 0.56, 0.63],
    [-0.93, -1.1, 0.55, 0.86],
    [-0.62, -1.13, 0.42, 0.56],
    [0.11, -1.13, 0.49, 0.55],
    [0.47, -1.12, 0.51, 0.75],
    [0.8, -1.1, 0.38, 0.51],
  ]) {
    const floor = 0.015,
      relief = ground.height(x, z) - 0.13 + h - floor;
    const rings = [];
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5,
        r = w * (0.72 + rng() * 0.28),
        dx = Math.cos(a) * r,
        dz = Math.sin(a) * r * 0.32;
      rings.push([
        v(x + dx, floor, z + dz),
        v(
          x + dx * 0.73 - 0.039,
          floor + relief * (0.47 + rng() * 0.1),
          z + dz * 0.72,
        ),
        v(
          x + dx * 0.34 + 0.015,
          floor + relief * (0.73 + rng() * 0.1),
          z + dz * 0.31,
        ),
      ]);
    }
    function face(a, b, c, tone) {
      vertices.push(...a.toArray(), ...b.toArray(), ...c.toArray());
      col.set(tone).multiplyScalar(0.84 + rng() * 0.19);
      for (let j = 0; j < 3; j++) colors.push(col.r, col.g, col.b);
    }
    const summit = v(x - 0.032, floor + relief, z + 0.009);
    for (let i = 0; i < 10; i++) {
      const a = rings[i],
        b = rings[(i + 1) % 10];
      face(a[0], a[1], b[0], "#6a725d");
      face(b[0], a[1], b[1], "#767b67");
      face(a[1], a[2], b[1], "#858783");
      face(b[1], a[2], b[2], i % 4 ? "#aea99a" : "#e9e4d4");
      face(a[2], summit, b[2], i % 3 ? "#eeeadd" : "#b5b8af");
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  kit.put(
    land,
    geo,
    kit.mat("#ffffff", { vertexColors: true, side: T.DoubleSide }),
    0,
    0,
    0,
  );
}

function buildVillage(kit, land, height) {
  const { mat, put, beam } = kit;
  const plaster = mat("#dfcfa6"),
    wood = mat("#594730"),
    tile = mat("#935640"),
    sill = mat("#dcb377"),
    glass = mat("#445653");
  const places = [
    [1.11, -0.2, 0.9],
    [1.47, -0.26, 0.72],
    [0.87, -0.37, 0.67],
    [-1.25, -0.19, 0.69],
  ];
  for (const [x, z, s] of places) {
    const y = height(x, z) - 0.035,
      w = 0.29 * s,
      h = 0.22 * s,
      d = 0.24 * s;
    put(land, "box", plaster, x, y + h * 0.44, z, w, h * 1.18, d);
    for (const sign of [-1, 1]) {
      put(
        land,
        "box",
        tile,
        x + sign * w * 0.27,
        y + h + 0.035 * s,
        z,
        w * 0.66,
        0.035 * s,
        d * 1.25,
        0,
        0,
        -sign * 0.51,
      );
      put(
        land,
        "box",
        wood,
        x + sign * w * 0.43,
        y + h * 0.5,
        z + d * 0.502,
        0.019 * s,
        h,
        0.013 * s,
      );
      put(
        land,
        "box",
        glass,
        x + sign * w * 0.27,
        y + h * 0.57,
        z + d * 0.51,
        0.048 * s,
        0.068 * s,
        0.013 * s,
      );
      put(
        land,
        "box",
        sill,
        x + sign * w * 0.27,
        y + h * 0.39,
        z + d * 0.53,
        0.063 * s,
        0.014 * s,
        0.017 * s,
      );
      beam(
        land,
        [x, y + h * 1.32, z + d * 0.51],
        [x + sign * w * 0.47, y + h * 0.93, z + d * 0.51],
        0.016 * s,
        wood,
      );
    }
    put(
      land,
      "box",
      wood,
      x,
      y + 0.059 * s,
      z + d * 0.51,
      0.056 * s,
      0.12 * s,
      0.015 * s,
    );
    put(
      land,
      "box",
      plaster,
      x + 0.075 * s,
      y + h + 0.065 * s,
      z - 0.062 * s,
      0.035 * s,
      0.13 * s,
      0.038 * s,
    );
  }
  return places;
}

function plantForest(kit, land, ground, places, rng) {
  const { put, mat } = kit,
    trunk = mat("#6f5540");
  // Uneven branch whorls give the spruces a broken silhouette at rail height.
  const foliage = new T.BufferGeometry(),
    vs = [],
    cs = [];
  const pineColor = new T.Color();
  for (let tier = 0; tier < 8; tier++) {
    const base = 0.09 + tier * 0.101,
      rad = (1 - tier / 8) * 0.235 + 0.018;
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 + tier * 2.4,
        b = a + 0.66,
        r = rad * (0.77 + rng() * 0.32);
      vs.push(
        0.018 * Math.cos(a),
        base + 0.19,
        0.018 * Math.sin(a),
        r * Math.cos(b),
        base + 0.048,
        r * Math.sin(b),
        r * Math.cos(a + 0.2),
        base - 0.029 * rng(),
        r * Math.sin(a + 0.2),
      );
      pineColor.set(tier > 4 ? "#576e3c" : "#395139");
      pineColor.multiplyScalar(0.72 + rng() * 0.45);
      for (let j = 0; j < 3; j++)
        cs.push(pineColor.r, pineColor.g, pineColor.b);
    }
  }
  foliage.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
  foliage.setAttribute("color", new T.Float32BufferAttribute(cs, 3));
  foliage.computeVertexNormals();
  const needles = mat("#ffffff", { vertexColors: true, side: T.DoubleSide });
  for (let i = 0; i < 630; i++) {
    const x = (rng() - 0.5) * 4.23,
      z = (rng() - 0.5) * 2.54,
      y = ground.height(x, z),
      d = ground.nearest(x, z);
    const h = (0.15 + rng() * 0.34) * (z > 0.65 ? 0.67 : 1);
    if (
      d < 0.12 + h * 0.27 ||
      Math.abs(x - riverX(z)) < 0.33 ||
      places.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 0.21 + h * 0.15)
    )
      continue;
    put(
      land,
      "cylinder",
      trunk,
      x,
      y + h * 0.095,
      z,
      h * 0.027,
      h * 0.23,
      h * 0.027,
    );
    put(land, foliage, needles, x, y, z, h, h, h, 0, rng() * 6.28);
  }
  const blossoms = ["#b46c91", "#dba3a2", "#e8cd81"].map((c) => mat(c));
  for (let i = 0; i < 190; i++) {
    const x = (rng() - 0.5) * 4.22,
      z = (rng() - 0.5) * 2.5,
      y = ground.height(x, z);
    if (ground.nearest(x, z) < 0.14 || y < 0.15) continue;
    for (let k = 0; k < 3; k++)
      put(
        land,
        "stone",
        blossoms[i % 3],
        x + rng() * 0.035,
        y + 0.016 + rng() * 0.021,
        z + rng() * 0.027,
        0.011,
        0.012,
        0.011,
      );
  }
}

function carriage(kit, parent, index) {
  const { group, put, mat } = kit,
    car = group(parent, "Alpine railcar");
  const red = mat("#922f27"),
    cream = mat("#f3dab0"),
    trim = mat("#b79a60", { metalness: 0.48 }),
    glass = mat("#304e52", { roughness: 0.24 }),
    iron = mat("#393e38");
  put(car, "box", iron, 0, 0.049, 0, 0.368, 0.043, 0.139);
  put(
    car,
    new RoundedBoxGeometry(0.385, 0.087, 0.157, 3, 0.015),
    red,
    0,
    0.106,
    0,
  );
  put(
    car,
    new RoundedBoxGeometry(0.38, 0.083, 0.151, 3, 0.013),
    cream,
    0,
    0.181,
    0,
  );
  put(
    car,
    new RoundedBoxGeometry(0.4, 0.04, 0.175, 3, 0.018),
    iron,
    0,
    0.231,
    0,
  );
  put(
    car,
    new RoundedBoxGeometry(0.285, 0.021, 0.089, 2, 0.009),
    mat("#74766a"),
    0,
    0.255,
    0,
  );
  for (const x of [-0.12, 0, 0.12])
    put(car, "cylinder", iron, x, 0.27, 0, 0.012, 0.009, 0.012);
  put(car, "box", iron, -0.207, 0.069, 0, 0.044, 0.018, 0.029);
  const crest = painted(512, 96, (c, w, h) => {
    c.fillStyle = "#833629";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d7b77a";
    c.lineWidth = 4;
    c.strokeRect(3, 4, w - 6, h - 8);
    c.textAlign = "center";
    c.fillStyle = "#f5dcb0";
    c.font = "bold 49px Georgia";
    c.fillText("ALPINE   EXPRESS", w / 2, 65);
  });
  for (const z of [-0.078, 0.078]) {
    put(car, "box", trim, 0, 0.138, z, 0.383, 0.009, 0.008);
    put(
      car,
      "plane",
      mat("#fffaf0", { map: crest }),
      0,
      0.105,
      z * 1.024,
      0.191,
      0.036,
      1,
      0,
      z < 0 ? Math.PI : 0,
    );
    put(car, "box", cream, 0, 0.078, z, 0.38, 0.007, 0.006);
    for (let i = 0; i < 6; i++) {
      const x = -0.153 + i * 0.061;
      put(car, "box", glass, x, 0.184, z, 0.047, 0.054, 0.009);
      put(car, "box", trim, x, 0.195, z * 1.07, 0.046, 0.003, 0.003);
      if (i % 3 !== 1)
        put(
          car,
          "box",
          mat("#b09572"),
          x - 0.017,
          0.184,
          z * 1.065,
          0.008,
          0.047,
          0.003,
        );
    }
    for (const x of [-0.123, 0.123])
      put(
        car,
        "cylinder",
        iron,
        x,
        0.038,
        z * 0.81,
        0.032,
        0.017,
        0.032,
        Math.PI / 2,
      );
  }
  for (const x of [-0.192, 0.192])
    put(car, "box", glass, x, 0.184, 0, 0.01, 0.052, 0.104);
  if (index === 0)
    for (const z of [-0.052, 0.052])
      put(
        car,
        "sphere",
        mat("#ffdaa0", { emissive: "#ffc872", emissiveIntensity: 0.6 }),
        0.195,
        0.115,
        z,
        0.009,
        0.014,
        0.014,
      );
  batch(car);
  return car;
}

export function buildRailway(scene, kit, maps) {
  const world = kit.group(scene, "Fold-out alpine landscape", 0, 0.539, 0),
    land = kit.group(world, "Terrain and railway");
  const rng = randomStream(70127),
    { route, points } = buildTrack(kit, land);
  const ground = buildTerrain(kit, land, points, rng, maps.stone);
  carvePeaks(kit, land, ground, rng);
  buildBridge(kit, land);
  const houses = buildVillage(kit, land, ground.height);
  plantForest(kit, land, ground, houses, rng);
  batch(land);
  const cars = [0, 1].map((i) => carriage(kit, world, i)),
    length = route.getLength();
  const updateFoam = riverFoam(world);
  function update(lap, time) {
    ground.current.offset.y = -time * 0.32;
    updateFoam(time);
    const distance = 0.99 + length * lap;
    cars.forEach((car, index) => {
      const u = wrap((distance - index * 0.438) / length);
      const front = route.getPointAt(wrap(u + 0.122 / length)),
        rear = route.getPointAt(wrap(u - 0.122 / length));
      car.position.copy(front).lerp(rear, 0.5);
      car.position.y = railY + 0.014;
      car.rotation.y = -Math.atan2(front.z - rear.z, front.x - rear.x);
    });
  }
  return { world, update, lead: cars[0] };
}
