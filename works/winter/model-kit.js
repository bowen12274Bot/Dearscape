import * as T from 'three';

export const TAU = Math.PI * 2;
export function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function painted(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function makeKit() {
  const materials = new Map();
  const geometry = {
    box: new T.BoxGeometry(), plane: new T.PlaneGeometry(),
    cylinder: new T.CylinderGeometry(1, 1, 1, 20),
    taper: new T.CylinderGeometry(.65, 1, 1, 16),
    cone: new T.ConeGeometry(1, 1, 8),
    sphere: new T.SphereGeometry(1, 12, 9),
    stone: new T.IcosahedronGeometry(1, 1),
    ring: new T.TorusGeometry(1, .10, 8, 30)
  };
  function mat(color, extra = {}) {
    const key = color + JSON.stringify(extra, (k,v) => v?.isTexture ? v.uuid : v);
    if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({color, roughness:.8, ...extra}));
    return materials.get(key);
  }
  function put(parent, geo, surface, x,y,z, sx=1,sy=1,sz=1, rx=0,ry=0,rz=0) {
    const mesh = new T.Mesh(typeof geo === 'string' ? geometry[geo] : geo, surface);
    mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.rotation.set(rx,ry,rz);
    parent.add(mesh); return mesh;
  }
  function beam(parent, a, b, thick, surface, depth=thick) {
    const p = new T.Vector3(...a), q = new T.Vector3(...b);
    const mid = p.clone().lerp(q,.5);
    const mesh = put(parent,'box',surface,mid.x,mid.y,mid.z,thick,p.distanceTo(q),depth);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());
    return mesh;
  }
  function group(parent, name, x=0,y=0,z=0) {
    const node = new T.Group(); node.name=name;node.position.set(x,y,z);parent.add(node);return node;
  }
  return {geometry, mat, put, beam, group};
}

// A single batch per repeated shape and material, in the local space of its owner.
export function batch(root) {
  root.updateWorldMatrix(true,true);
  const inverse = root.matrixWorld.clone().invert(), buckets = new Map();
  root.traverse(n => {
    if (!n.isMesh || n.isInstancedMesh || Array.isArray(n.material)) return;
    const key = n.geometry.uuid + n.material.uuid;
    if (!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key).push(n);
  });
  for (const items of buckets.values()) {
    if (items.length < 2) continue;
    const first = items[0], combined = new T.InstancedMesh(first.geometry,first.material,items.length);
    combined.name = first.name || first.material.name || 'Repeated detail';
    const transform = new T.Matrix4();
    items.forEach((m,i) => {combined.setMatrixAt(i,transform.multiplyMatrices(inverse,m.matrixWorld));m.removeFromParent();});
    root.add(combined);combined.computeBoundingSphere();
  }
}

