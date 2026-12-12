import * as T from "three";

export const TAU = Math.PI * 2;
export const vec = (x, y, z) => new T.Vector3(x, y, z);
export const polar = (a, r, y) => vec(Math.sin(a) * r, y, Math.cos(a) * r);
export const clay = (color, roughness = 0.8, options = {}) =>
  new T.MeshStandardMaterial({ color, roughness, ...options });

export function sampler(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

// A rectangular parameter grid, also used for folded open surfaces.
export function surface(cols, rows, point) {
  const positions = [],
    uvs = [],
    indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const p = point(i / cols, j / rows);
      positions.push(p.x, p.y, p.z);
      uvs.push(i / cols, j / rows);
      const k = j * (cols + 1) + i;
      if (i < cols && j < rows)
        indices.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Each repeated ornament shares a mesh and one GPU draw call.
export function ornaments(scene) {
  const batches = new Map();
  const pose = new T.Object3D();
  return {
    place(
      geometry,
      material,
      position,
      scale = [1, 1, 1],
      rotation = [0, 0, 0],
    ) {
      const key = geometry.uuid + material.uuid;
      if (!batches.has(key))
        batches.set(key, { geometry, material, transforms: [] });
      pose.position.copy(position);
      pose.scale.fromArray(scale);
      pose.rotation.set(...rotation);
      pose.updateMatrix();
      batches.get(key).transforms.push(pose.matrix.clone());
    },
    finish() {
      for (const { geometry, material, transforms } of batches.values()) {
        const mesh = new T.InstancedMesh(geometry, material, transforms.length);
        transforms.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
      }
    },
  };
}

export function curve(points) {
  return new T.CatmullRomCurve3(points.map((p) => vec(...p)));
}

export function mesh(scene, geometry, material) {
  const object = new T.Mesh(geometry, material);
  object.castShadow = object.receiveShadow = true;
  scene.add(object);
  return object;
}

export function noiseTexture(seed, size, fabric = false) {
  const random = sampler(seed);
  const bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const h =
        125 +
        (random() - 0.5) * 80 +
        (fabric
          ? 25 * Math.sin((x * Math.PI) / 2) + 17 * Math.cos((y * Math.PI) / 2)
          : 0);
      bytes.set([h, h, h, 255], i);
    }
  const tex = new T.DataTexture(bytes, size, size);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
