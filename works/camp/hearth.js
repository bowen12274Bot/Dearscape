import * as T from "three";

function emberWood() {
  const mat = new T.MeshStandardMaterial({
    color: "#504138",
    roughness: 0.99,
    flatShading: true,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec2 grainUV;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ngrainUV=uv;",
      );
    s.fragmentShader =
      "varying vec2 grainUV;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      float stripe=grainUV.x*7.+.38*sin(grainUV.y*13.+grainUV.x*21.)+.11*sin(grainUV.y*29.);
      float split=1.-smoothstep(.018,.14,abs(fract(stripe)-.5));
      float rings=abs(fract(grainUV.y*5.+.14*sin(stripe*2.))-.5);
      float coal=max(split*.92,1.-smoothstep(.008,.038,rings));
      float core=smoothstep(.03,.52,grainUV.y)*(.4+.6*smoothstep(-.17,.82,sin(stripe*2.9+grainUV.y*7.)));
      diffuseColor.rgb*=.43+.41*sin(3.6*stripe+4.*grainUV.y)+.24*smoothstep(.72,.95,grainUV.y);
    `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(.71,.074,.006)*coal*core;
    `,
        );
  };
  return mat;
}

function flameVolume(low, time, wind, heatMap) {
  const slices = low ? 10 : 18,
    positions = [],
    indices = [];
  for (let i = 0; i < slices; i++) {
    const z = -0.38 + (0.76 * (i + 0.5)) / slices;
    positions.push(-0.48, 0, z, 0.79, 0, z, -0.48, 1.26, z, 0.79, 1.26, z);
    const k = 4 * i;
    indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      t: time,
      wind,
      heatMap: { value: heatMap },
      stepSize: { value: 17 / slices },
    },
    vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `
    varying vec3 p;uniform float t,wind,stepSize; uniform sampler2D heatMap;
    float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
    float noise3(vec3 p){
      vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      vec2 k=vec2(0,1);
      return mix(mix(mix(hash(i),hash(i+k.yxx),f.x),mix(hash(i+k.xyx),hash(i+k.yyx),f.x),f.y),
                 mix(mix(hash(i+k.xxy),hash(i+k.yxy),f.x),mix(hash(i+k.xyy),hash(i+1.),f.x),f.y),f.z);
    }
    void main(){
      float y=p.y;vec2 q=p.xz;
      q.x-=(.09+.35*wind)*y*y;
      vec3 adv=vec3(q.x*6.,y*3.3-t*2.1,q.y*6.);
      float n=noise3(adv)*.68+noise3(adv*2.21+3.2)*.32;
      q+=y*(vec2(n,noise3(adv+8.3))-.5)*.57;
      float d=-2.;
      for(int i=0;i<4;i++){
        float a=float(i)*2.399, h=.66+.19*sin(a+1.1)+.16*sin(4.1*t+a)+.16*n;
        vec2 foot=vec2(cos(a),sin(a))*(i==0?.025:.175);
        float width=(.15+.032*cos(a))*(1.-smoothstep(.17,h,y));
        float plume=width-length(q-foot*(1.-.34*y))+(.6-n)*.105;
        d=max(d,min(plume,h-y));
      }
      vec2 uv=vec2(.50+q.x/.66+.16*(n-.5),clamp((y-.08)/1.04+.078*(noise3(adv+5.1)-.5),0.,1.));
      float thermal=texture2D(heatMap,clamp(uv,0.,1.)).r*smoothstep(0.,.08,uv.x)*(1.-smoothstep(.92,1.,uv.x));
      float sliceWeight=exp(-q.y*q.y*63.);
      float fade=smoothstep(.015,.12,y);
      float density=max(smoothstep(-.036,.077,d)*.80,thermal*sliceWeight*(1.35+.98*smoothstep(.27,.70,n)))*fade;
      if(density<.008)discard;
      float heat=clamp(.32+d*4.4+.45*(1.-smoothstep(.08,.69,y))+.31*(n-.5),0.,1.);
      heat=clamp(heat+.28*thermal*sliceWeight,0.,1.);
      vec3 c=mix(vec3(.94,.073,.004),vec3(1.41,.37,.019),smoothstep(.12,.67,heat));
      c=mix(c,vec3(2.,1.51,.53),smoothstep(.64,.93,heat));
      gl_FragColor=vec4(c,1.-exp(-density*stepSize*.57));
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new T.Mesh(geo, m);
  mesh.renderOrder = 2;
  return mesh;
}

export function buildHearth(group, maps, rand, low) {
  const time = { value: 0 },
    wind = { value: 0 };
  function add(geo, mat, x, y, z) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }
  const granite = new T.MeshStandardMaterial({
    map: maps.granite,
    color: "#a79c90",
    emissive: "#392d2b",
    emissiveIntensity: 0.36,
    roughness: 1,
  });
  const stoneShape = new T.IcosahedronGeometry(1, 1);
  const p = stoneShape.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const jitter = 0.82 + 0.13 * Math.sin(9 * x + 3 * z) * Math.cos(3 * y + z);
    p.setXYZ(
      i,
      (x + 0.19 * y) * jitter,
      Math.min(y, 0.83 + 0.19 * z) * jitter,
      (z + 0.15 * x) * jitter,
    );
  }
  stoneShape.computeVertexNormals();
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.21 * rand()) * Math.PI) / 6,
      r = 0.52 + rand() * 0.058;
    const rock = add(
      stoneShape,
      granite,
      Math.cos(a) * r,
      0.022,
      Math.sin(a) * r,
    );
    rock.rotation.set(rand() * 0.39, -a, rand() * 0.37);
    rock.scale.set(
      0.13 + 0.072 * rand(),
      0.18 + 0.12 * rand(),
      0.14 + 0.052 * rand(),
    );
  }
  const ash = new T.MeshStandardMaterial({
    color: "#423b37",
    map: maps.granite,
    roughness: 1,
  });
  const bed = add(new T.SphereGeometry(1, 26, 8), ash, 0, 0.022, 0);
  bed.scale.set(0.51, 0.058, 0.49);
  const charcoal = new T.MeshStandardMaterial({
    color: "#3b2a27",
    roughness: 1,
  });
  const ember = new T.MeshStandardMaterial({
    color: "#ac3817",
    emissive: "#f54b0c",
    emissiveIntensity: 0.69,
  });
  for (let i = 0; i < (low ? 30 : 63); i++) {
    const a = i * 2.399,
      r = Math.sqrt(rand()) * 0.46;
    const m = add(
      stoneShape,
      i % 4 ? charcoal : ember,
      Math.cos(a) * r,
      0.074 + rand() * 0.045,
      Math.sin(a) * r,
    );
    const s = 0.028 + rand() * 0.054;
    m.scale.set(s * 1.3, s * 0.6, s);
    m.rotation.y = a;
  }
  const bark = emberWood();
  const end = new T.MeshStandardMaterial({
    color: "#5c4032",
    roughness: 1,
    flatShading: true,
  });
  const logShape = new T.CylinderGeometry(0.71, 1, 1, 7, 1);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.399 + 0.17;
    const foot = new T.Vector3(Math.cos(a) * 0.46, 0.094, Math.sin(a) * 0.46);
    const head = new T.Vector3(
      -0.1 * Math.cos(a) + 0.05,
      i < 5 ? 0.23 + 0.15 * rand() : 0.17,
      -0.12 * Math.sin(a),
    );
    const dir = head.clone().sub(foot),
      length = dir.length(),
      radius = 0.047 + 0.031 * rand();
    const log = add(logShape, [bark, end, end], 0, 0, 0);
    log.position.copy(foot).lerp(head, 0.5);
    log.scale.set(radius, length, radius * 0.83);
    log.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  }
  group.add(flameVolume(low, time, wind, maps.heat));
  const light = new T.PointLight("#ff963c", 34, 17, 1.7);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(low ? 256 : 512);
  light.shadow.camera.near = 0.16;
  light.shadow.camera.far = 17;
  light.shadow.bias = -0.0012;
  light.shadow.normalBias = 0.016;
  light.shadow.intensity = 0.54;
  light.shadow.radius = 3.5;
  // The occluders are solid props. Only the intensity of the source flickers.
  light.shadow.autoUpdate = false;
  light.shadow.needsUpdate = true;
  light.position.y = 0.77;
  group.add(light);
  const n = low ? 21 : 42,
    g = new T.BufferGeometry();
  const seeds = Array.from({ length: n }, () => [
    rand(),
    rand(),
    rand(),
    rand(),
  ]);
  const attr = new T.Float32BufferAttribute(n * 6, 3);
  const col = new T.Float32BufferAttribute(n * 6, 3);
  g.setAttribute("position", attr);
  g.setAttribute("color", col);
  const sparks = new T.LineSegments(
    g,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.76,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sparks.frustumCulled = false;
  sparks.renderOrder = 3;
  group.add(sparks);
  return (t, gust) => {
    time.value = t;
    wind.value = gust;
    light.intensity =
      22 +
      2.7 * Math.sin(12.3 * t) +
      2.1 * Math.cos(8.7 * t + 0.7) +
      1.2 * Math.cos(22.3 * t) +
      gust * 3.5;
    seeds.forEach(([phase, a, b, c], i) => {
      const life = (phase + t * (0.32 + 0.22 * b)) % 1;
      const x =
        (a - 0.5) * 0.38 +
        life * Math.sin(t * 2 + 9 * a + life * 12) * 0.115 +
        life * life * (0.23 + gust * 1.19);
      const y = 0.32 + life * (0.44 + 1.23 * c + gust * 0.76);
      const z = (b - 0.5) * 0.34 + life * 0.13 * Math.cos(12 * life + 6 * a);
      const brightness =
        Math.sin(Math.PI * life) ** 1.6 *
        (0.5 + 0.5 * Math.sin(7 * c + t * 5) ** 2);
      attr.setXYZ(2 * i, x, y, z);
      attr.setXYZ(2 * i + 1, x - 0.009 * gust, y - 0.014 - 0.031 * b, z);
      col.setXYZ(2 * i, brightness, brightness * 0.56, 0.11 * brightness);
      col.setXYZ(2 * i + 1, 0.35 * brightness, 0.07 * brightness, 0);
    });
    attr.needsUpdate = col.needsUpdate = true;
  };
}
