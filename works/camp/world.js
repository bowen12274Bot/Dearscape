import * as T from "three";
import meteorShader from "./meteor.glsl?raw";
import { buildCamp } from "./campground.js";
import dustUrl from "./assets/star-dust.webp?url";
import moonUrl from "./assets/moon.webp?url";
import graniteUrl from "./assets/granite.webp?url";
import groundUrl from "./assets/scree.webp?url";
import tipUrl from "./assets/pine-tip.webp?url";
import fanUrl from "./assets/pine-fan.webp?url";
import crownUrl from "./assets/pine-crown.webp?url";
import heatUrl from "./assets/flame-heat.webp?url";
import clothUrl from "./assets/duck-canvas.webp?url";
import flapUrl from "./assets/flap-weave.webp?url";
import { pineBuilder } from "./pines.js";
import faceUrl from "./assets/alpine-face.webp?url";
import skyline from "./assets/skyline.json";

export async function loadMaps(signal) {
  signal?.throwIfAborted();
  const result = {}, loader = new T.TextureLoader();
  const sources = {
    dust: dustUrl,
    moon: moonUrl,
    granite: graniteUrl,
    ground: groundUrl,
    tip: tipUrl,
    fan: fanUrl,
    cloth: clothUrl,
    flap: flapUrl,
    crown: crownUrl,
    heat: heatUrl,
    face: faceUrl,
  };
  try {
    const loaded = await Promise.allSettled(Object.entries(sources).map(async ([name, url]) => {
      const map = await loader.loadAsync(url);
      result[name] = map;
      map.colorSpace = ["cloth", "heat", "flap"].includes(name)
        ? T.NoColorSpace
        : T.SRGBColorSpace;
      if (name === "ground" || name === "granite")
        map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
    }));
    signal?.throwIfAborted();
    const failed = loaded.find(entry => entry.status === "rejected");
    if (failed) throw failed.reason;
    return result;
  } catch (e) {
    Object.values(result).forEach((t) => t.dispose());
    throw e;
  }
}
import { ground, noise } from "./terrain.js";
function landscape(scene, maps, low, rand) {
  const plane = new T.PlaneGeometry(159, 104, low ? 106 : 178, low ? 80 : 152);
  plane.rotateX(-Math.PI / 2);
  plane.translate(0, 0, -25);
  const pos = plane.attributes.position,
    uv = plane.attributes.uv,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    pos.setY(i, ground(x, z));
    uv.setXY(i, x * 0.37, z * 0.37);
    const c = new T.Color("#c0b297").lerp(
      new T.Color("#68735d"),
      noise(x * 0.3, z * 0.3),
    );
    colors.push(c.r, c.g, c.b);
  }
  plane.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  plane.computeVertexNormals();
  const soil = new T.MeshStandardMaterial({
    map: maps.ground,
    vertexColors: true,
    roughness: 1,
    bumpMap: maps.ground,
    bumpScale: 0.065,
  });
  soil.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 siteP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsiteP=position;",
      );
    s.fragmentShader =
      "varying vec3 siteP;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 xy=siteP.xz;float clearing=smoothstep(1.5,4.5,length((xy-vec2(.7,.4))*vec2(.79,1.)));
      float mossMask=.5+.5*sin(xy.x*1.62+sin(xy.y*1.5))*cos(xy.y*1.4+.7*sin(xy.x*1.7));
      diffuseColor.rgb*=mix(vec3(.76,.57,.43),mix(vec3(.35,.43,.23),vec3(.54,.53,.35),mossMask),clearing);
      vec2 pad=(xy-vec2(1.8,-.6))/vec2(1.27,1.56);
      float shade=.63*exp(-1.15*dot(pad,pad))+.43*exp(-dot(xy-vec2(-.68,1.08),xy-vec2(-.68,1.08))*4.);
      float kettle=exp(-dot((xy-vec2(.42,1.53))*vec2(5.,4.7),(xy-vec2(.42,1.53))*vec2(5.,4.7)));
      float stump=exp(-dot((xy-vec2(1.05,2.9))*3.6,(xy-vec2(1.05,2.9))*3.6));
      float roll=texture2D(map,xy*.95+texture2D(map,xy*.15).rg*.21).g;
      diffuseColor.rgb*=(1.-shade)*(1.-.65*max(kettle,stump))*(.72+1.55*roll);`,
      );
  };
  const clearingMesh = new T.Mesh(plane, soil);
  clearingMesh.receiveShadow = true;
  scene.add(clearingMesh);
  function peaks(radius, base, amplitude, layer) {
    const rows = low ? 22 : 38,
      cols = low ? 380 : 680,
      xyz = [],
      idx = [],
      rgba = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const a = (i / cols) * 2 * Math.PI,
          u = j / rows,
          ax = Math.sin(a),
          az = -Math.cos(a);
        const crest =
          0.54 +
          0.12 * Math.sin(a * 7 + layer) +
          0.09 * Math.sin(a * 19 + 0.9) +
          0.11 * (1 - 2 * Math.abs(Math.sin(a * 13 + layer))) +
          0.12 * noise(ax * 13 + 40, az * 13);
        const spine =
          0.61 + 0.065 * Math.sin(4 * a + layer) + 0.052 * Math.sin(11 * a);
        const shoulder = Math.max(
          0,
          1 - Math.abs(u - spine) / (u < spine ? spine : 1 - spine),
        );
        const r = radius + u * 42 + 3 * Math.sin(a * 6 + layer);
        const fold =
          1 - Math.abs(2 * noise(ax * 27 + u * 3, az * 27 + u * 2) - 1);
        const ravine = Math.abs(
          Math.sin(a * 74 + u * 6 + noise(ax * 19, az * 19) * 4),
        );
        const y =
          base +
          amplitude *
            (crest * 0.99 + 0.14 * fold - 0.09 * ravine) *
            Math.pow(shoulder, 0.91) +
          3.5 * noise(ax * 35 + u * 8, az * 35 - u * 8) * shoulder;
        xyz.push(ax * r, y, az * r);
        const height = y - base,
          snow = T.MathUtils.smoothstep(
            height / amplitude,
            0.34 + layer * 0.016,
            0.66,
          );
        rgba.push(snow, fold, ravine);
        const k = j * (cols + 1) + i;
        if (j < rows && i < cols)
          idx.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("ridge", new T.Float32BufferAttribute(rgba, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { stone: { value: maps.granite }, farRow: { value: layer } },
      vertexShader: `attribute vec3 ridge;varying vec3 p,r;void main(){p=position;r=ridge;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p,r;uniform sampler2D stone;uniform float farRow;
      void main(){vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(n.y<0.)n=-n;
      float grain=texture2D(stone,vec2(p.x*.085+p.z*.032,p.y*.115+p.z*.035)).r;
      float snow=smoothstep(.41,.61,r.x*.75+n.y*.41+.14*r.y-.18*r.z+.65*grain);
      float moon=.4+.65*max(0.,dot(n,normalize(vec3(.5,.8,-.3))));
      vec3 rock=mix(vec3(.013,.020,.044),vec3(.047,.068,.112),.25+.6*r.y+grain);
      vec3 c=mix(rock,vec3(.24,.34,.53)*moon,snow);
      c=mix(c,vec3(.071,.087,.146),farRow*.18+.09);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
    });
    scene.add(new T.Mesh(g, m));
  }
  peaks(100, -14, 36, 1);
  // Closed alpine massif with a measured crest, sloping faces, spurs and a
  // descending reverse slope. UVs follow the face instead of the camera.
  const xs = [],
    coords = [],
    indices = [];
  const cols = low ? 560 : 980,
    rows = low ? 23 : 38;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const a = (i / cols) * 2 * Math.PI - Math.PI,
        u = j / rows,
        seg = (a + 0.88) / 1.52;
      const s = 1 - Math.abs((((seg % 2) + 2) % 2) - 1),
        f = s * (skyline.length - 1);
      const crest = T.MathUtils.lerp(
        skyline[Math.floor(f)],
        skyline[Math.min(skyline.length - 1, Math.ceil(f))],
        f % 1,
      );
      const peak = 8.3 + crest * 12.1 + 1.65 * Math.sin(a * 5.4);
      const side = u < 0.72 ? u / 0.72 : 1 - (u - 0.72) / 0.28;
      const spur = Math.cos(
        a * 32 + 2 * side + noise(Math.sin(a) * 12, Math.cos(a) * 12) * 3,
      );
      const radius =
        55 +
        u * 51 +
        spur * 3.1 +
        2 * noise(13 * Math.sin(a) + u * 4, 13 * Math.cos(a));
      const y =
        -12 +
        side * (peak + 12) +
        Math.sin(Math.PI * side) * (spur * 1.6 + 1.5 * noise(a * 25, side * 7));
      xs.push(Math.sin(a) * radius, y, -Math.cos(a) * radius);
      coords.push(s, side);
      const k = j * (cols + 1) + i;
      if (i < cols && j < rows)
        indices.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
    }
  const massif = new T.BufferGeometry();
  massif.setAttribute("position", new T.Float32BufferAttribute(xs, 3));
  massif.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
  massif.setIndex(indices);
  const alpine = new T.MeshBasicMaterial({
    map: maps.face,
    side: T.DoubleSide,
    fog: false,
    color: "#ced8f0",
  });
  scene.add(new T.Mesh(massif, alpine));
  // Dark spurs interrupt the foot of the snowfields and hold mist in the valley.
  function spurPoint(x, u, layer) {
    const shoulder = 1 - Math.abs(u - 0.5) * 2;
    const lift =
      10 +
      4.6 * Math.sin(x * 0.107 + layer * 2.6) +
      3.9 * noise(x * 0.11, layer + 2);
    return [
      -14.5 + (lift + 2.3 * noise(x * 0.19, u * 4)) * shoulder,
      -47 - layer * 12 + u * 18 + 4.4 * Math.sin(x * 0.074 + layer * 2),
    ];
  }
  for (let layer = 0; layer < 2; layer++) {
    const g = new T.PlaneGeometry(177, 27, low ? 90 : 162, low ? 13 : 21);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position,
      c = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        u = (p.getZ(i) + 13.5) / 27;
      const [y, z] = spurPoint(x, u, layer);
      p.setXYZ(i, x, y, z);
      const shade =
        0.36 + 0.57 * noise(x * 0.23, u * 13) + 0.26 * noise(x * 0.91, u * 61);
      const col = new T.Color(layer ? "#334566" : "#26394d").multiplyScalar(
        shade,
      );
      c.push(col.r, col.g, col.b);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.computeVertexNormals();
    scene.add(
      new T.Mesh(
        g,
        new T.MeshBasicMaterial({
          vertexColors: true,
          side: T.DoubleSide,
          fog: false,
        }),
      ),
    );
  }

  const buckets = new Map(),
    obj = new T.Object3D();
  function instance(g, m, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) {
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz, g.userData.pine ? "YXZ" : "XYZ");
    obj.scale.set(sx, sy, sz);
    obj.updateMatrix();
    if (!buckets.has(g)) buckets.set(g, { m, rows: [] });
    buckets.get(g).rows.push([obj.matrix.clone(), new T.Color(color)]);
  }
  const spruce = pineBuilder(instance, maps, low);
  for (const [x, z, h] of [
    [-4.31, -2.6, 5.78],
    [-7.2, 4, 6.2],
    [7.3, -4.7, 6.6],
    [8.3, 0.8, 4.1],
    [-8.15, -9.9, 3.9],
    [-9, -11, 7.5],
    [4, -13, 5.8],
    [-7.5, -16, 4.7],
    [-3.75, -17.3, 6.15],
    [6.0, -9.6, 4.7],
    [5.4, -13.4, 5.2],
    [-11, 8, 8],
    [10, 7, 7],
  ])
    spruce(x, z, h, true);
  for (let i = 0; i < (low ? 140 : 270); i++) {
    const x = (rand() - 0.5) * 96,
      z = -6 - rand() * 48;
    if (Math.hypot(x * 0.8, z * 0.5) < 4.8) continue;
    spruce(x, z, 2.2 + rand() * 6.7, false);
  }
  const stone = new T.IcosahedronGeometry(1, 2),
    moss = new T.MeshStandardMaterial({
      map: maps.granite,
      bumpMap: maps.granite,
      bumpScale: 0.1,
      roughness: 1,
    });
  const rp = stone.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i),
      y = rp.getY(i),
      z = rp.getZ(i),
      r = 0.79 + 0.32 * noise(x * 3.1 + y, z * 3.6);
    rp.setXYZ(i, (x + 0.16 * y) * r, Math.min(0.74 + 0.09 * x, y) * r, z * r);
  }
  stone.computeVertexNormals();
  for (let i = 0; i < (low ? 360 : 850); i++) {
    const x = (rand() - 0.5) * 39,
      z = (rand() - 0.55) * 29;
    if (
      (Math.abs(x - 1.75) < 2 && Math.abs(z) < 2.1) ||
      Math.hypot(x + 0.72, z - 1.0) < 1
    )
      continue;
    const size = 0.023 + Math.pow(rand(), 5) * 0.43;
    instance(
      stone,
      moss,
      x,
      ground(x, z) - 0.075 * size,
      z,
      size * 1.5,
      size * 0.85,
      size,
      "#b8bac4",
      rand(),
      rand() * 6,
      rand() * 0.4,
    );
  }
  const grass = new T.BufferGeometry();
  grass.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -0.034, 0, 0, 0.037, 0, 0, 0.076, 0.39, 0.024, 0.014, 0, -0.033, 0.055,
        0, -0.017, 0.087, 0.26, 0.044, 0, 0, 0.02, -0.04, 0, 0.02, -0.12, 0.26,
        -0.03,
      ],
      3,
    ),
  );
  grass.computeVertexNormals();
  const blades = new T.MeshLambertMaterial({ side: T.DoubleSide });
  for (let i = 0; i < (low ? 2400 : 5300); i++) {
    const x = (rand() - 0.5) * 34,
      z = (rand() - 0.56) * 24;
    if (
      (Math.abs(x - 1.7) < 1.5 && Math.abs(z) < 1.8) ||
      Math.hypot(x + 0.8, z - 1) < 1.17
    )
      continue;
    const s = 0.15 + rand() * 0.47;
    instance(
      grass,
      blades,
      x,
      ground(x, z) - 0.008,
      z,
      s * 0.49,
      s,
      s * 0.49,
      rand() > 0.45 ? "#797c50" : "#4a5939",
      0,
      rand() * 6,
      rand() * 0.33,
    );
  }
  // Crossed crown cutouts retain holes along the skyline at the far LOD.
  const distantFir = new T.PlaneGeometry(1, 1);
  distantFir.translate(0, 0.5, 0);
  const forest = new T.MeshBasicMaterial({
    map: maps.crown,
    alphaTest: 0.25,
    side: T.DoubleSide,
    fog: false,
  });
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < (low ? 3400 : 6400); i++) {
      const x = (rand() - 0.5) * 174,
        u = 0.38 + 0.62 * rand(),
        [y, z] = spurPoint(x, u, layer);
      const patch = noise(x * 0.084, u * 9 + layer * 9);
      if (patch < 0.22 && i % 3) continue;
      const h = (0.35 + rand() * 1.1) * (0.67 + patch * 0.8);
      const color = layer
        ? ["#536686", "#63738b", "#63788b"][i % 3]
        : ["#405968", "#4e6670", "#3f5564"][i % 3];
      const yaw = rand() * Math.PI;
      for (const angle of [yaw, yaw + Math.PI / 2])
        instance(
          distantFir,
          forest,
          x,
          y - 0.13,
          z,
          h * (0.48 + patch * 0.12),
          h,
          h,
          color,
          0,
          angle,
        );
    }
  for (const [g, { m, rows }] of buckets) {
    const mesh = new T.InstancedMesh(g, m, rows.length);
    rows.forEach(([mat, c], i) => {
      mesh.setMatrixAt(i, mat);
      mesh.setColorAt(i, c);
    });
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
export function buildWorld(scene, maps, low) {
  let seed = 60813;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  scene.fog = new T.FogExp2("#202f48", 0.014);
  const env = new T.HemisphereLight("#a5bbf7", "#42483d", 0.97);
  scene.add(env);
  const moon = new T.DirectionalLight("#b4c7ff", 1.14);
  moon.position.set(10, 18, -18);
  scene.add(moon);
  const time = { value: 0 };
  const fogMat = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { t: time },
    vertexShader: `varying vec2 v;varying vec3 p;void main(){v=uv;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 v;varying vec3 p;uniform float t;
    float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.545);}
    float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 q=vec2(p.x*.08+t*.012,p.y*.31+p.z*.047);float f=n(q)*.55+n(q*2.3)*.29+n(q*5.1)*.16;
    float y=(v.y-.48)*2.1+(f-.5)*1.55;float mask=exp(-y*y*5.)*sin(3.1416*v.x)*smoothstep(.23,.71,f);
    gl_FragColor=vec4(.15,.19,.30,mask*.72);
    #include <colorspace_fragment>
    }`,
  });
  for (let i = 0; i < 5; i++) {
    const bank = new T.Mesh(new T.PlaneGeometry(122, 8.4), fogMat);
    bank.position.set(i % 2 ? 7 : -5, -5.1 + i * 0.55, -27 - i * 5.7);
    bank.rotation.z = 0.034 * Math.sin(i * 2.4);
    bank.renderOrder = -2;
    scene.add(bank);
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(254, 64, 36),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        dust: { value: maps.dust },
        moon: { value: maps.moon },
        t: time,
      },
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;uniform sampler2D dust,moon;uniform float t;
    ${meteorShader}
    void main(){vec3 d=normalize(ray);vec2 a=vec2(atan(d.x,-d.z),asin(d.y));vec2 uv=vec2(.56+a.x*.66,(a.y-.06)/.59);
    vec2 tile=1.-abs(mod(uv,2.)-1.);vec3 stars=texture2D(dust,tile).rgb;
    stars=mix(stars,vec3(.004,.009,.028),smoothstep(.90,1.32,uv.y));
    vec3 c=mix(vec3(.085,.092,.16),stars,smoothstep(-.035,.18,a.y));
    vec2 q=(a-vec2(.34,.255))/vec2(.023,.022);
    c+=vec3(.55,.25,.095)*exp(-2.*length(q))+.025*vec3(1.,.6,.4)*exp(-.20*length(q));
    c=mix(c,texture2D(moon,q*.49+.5).rgb*1.28,1.-smoothstep(.93,1.,length(q)));
    if(t>9.85 && t<14.04) c+=meteorLight(a,t)+brightStars(a,t);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`,
    }),
  );
  sky.renderOrder = -20;
  scene.add(sky);
  const stars = [],
    twinkles = [];
  for (let i = 0; i < (low ? 5400 : 12000); i++) {
    const a = rand() * 6.283,
      e = Math.asin(0.1 + rand() * 0.895),
      r = 240;
    stars.push(
      r * Math.cos(e) * Math.sin(a),
      r * Math.sin(e),
      -r * Math.cos(e) * Math.cos(a),
    );
    twinkles.push(
      rand(),
      rand(),
      T.MathUtils.smoothstep(e, 0.5, 0.84) * 0.8 + 0.14,
    );
  }
  const skyPoints = new T.BufferGeometry();
  skyPoints.setAttribute("position", new T.Float32BufferAttribute(stars, 3));
  skyPoints.setAttribute("twinkle", new T.Float32BufferAttribute(twinkles, 3));
  const dustPoints = new T.Points(
    skyPoints,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { t: time },
      vertexShader: `attribute vec3 twinkle;uniform float t;varying float power;void main(){power=twinkle.z*(.64+.28*sin(t*1.4+twinkle.y*20.));gl_PointSize=.95+1.3*pow(twinkle.x,4.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float power;void main(){float a=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(.76,.83,.99,a*power);}`,
    }),
  );
  dustPoints.renderOrder = -10;
  scene.add(dustPoints);
  landscape(scene, maps, low, rand);
  const site = buildCamp(scene, maps, rand, low);
  return {
    update(t) {
      time.value = t;
      site.update(t);
    },
  };
}
