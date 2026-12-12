import * as T from "three";

// A moving, relief-mapped scenic plate. Depth is an art-directed approximation.
export function mountScene(host, work, options = {}) {
  if (!work.moving || (!options.onReady && matchMedia("(prefers-reduced-motion: reduce)").matches))
    return () => {};
  let renderer;
  try {
    renderer = new T.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
  } catch (error) {
    options.onError?.(error);
    return () => {};
  }
  const coast = work.key === "coast";
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  camera.position.z = 2;
  const relief = new T.PlaneGeometry(2, 2, 72, 48);
  const uniforms = {
    plate: { value: null },
    crop: { value: new T.Vector2(1, 1) },
    anchor: { value: new T.Vector2(0.5, 0.5) },
    time: { value: 0 },
    pan: { value: new T.Vector2() },
    sea: { value: Number(coast) },
  };
  const surface = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
 varying vec2 vUv;
 uniform vec2 crop,anchor,pan;
 uniform float time;
 void main(){
 vUv=(uv-anchor)*crop+anchor;
 float near=pow(1.-vUv.y,2.);
 vec3 p=position;
 // Pin the frame edges to the poster while the interior foreground moves.
 vec2 edge=1.-position.xy*position.xy;
 p.xy+=edge*near*(pan*.009+vec2(sin(time*.16)*.009,sin(time*.14)*.005));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `uniform sampler2D plate; uniform float time,sea; varying vec2 vUv;
 void main(){
 vec2 u=vUv;
 float water=(1.-smoothstep(.48,.67,u.y))*(1.-smoothstep(.46,.55,u.x));
 u.x+=sea*water*.00095*sin(u.y*96.+time*1.1);
 u.y+=sea*water*.0007*cos(u.x*75.+time*.85);
 gl_FragColor=texture2D(plate,u);
 #include <colorspace_fragment>
 }`,
  });
  scene.add(new T.Mesh(relief, surface));
  const count = coast ? 74 : 148,
    xyz = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    xyz[i * 3] = Math.random() * 2 - 1;
    xyz[i * 3 + 1] = Math.random() * 2 - 1;
    xyz[i * 3 + 2] = Math.random();
  }
  const flecks = new T.BufferGeometry();
  flecks.setAttribute("position", new T.BufferAttribute(xyz, 3));
  const pigment = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      time: uniforms.time,
      sea: uniforms.sea,
      ratio: { value: renderer.getPixelRatio() },
    },
    vertexShader: `
 uniform float time,sea,ratio;varying float opacity;
 void main(){vec3 p=position;float z=p.z;
 if(sea>.5){p.x=p.x*.47-.53;p.y=p.y*.13-.15;opacity=pow(max(0.,sin(time*1.6+z*74.)),5.)*.53;}
 else{p.y=mod(p.y+1.-time*(.026+.06*z),2.)-1.;p.x+=sin(time*.3+z*50.)*.023;opacity=.19+.47*z;}
 gl_Position=vec4(p.xy,0.,1.);gl_PointSize=(1.5+3.*z)*ratio;}
 `,
    fragmentShader: `varying float opacity;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.95,.97,1.,opacity*(1.-smoothstep(.12,.5,r)));}`,
  });
  scene.add(new T.Points(flecks, pigment));
  let disposed = false,
    playing = !options.onReady,
    ready = false,
    visible = false,
    frame = 0,
    elapsed = 0,
    last = 0;
  const aim = new T.Vector2();
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const source = uniforms.plate.value?.image,
      original = source ? source.width / source.height : 16 / 9;
    uniforms.crop.value.set(
      Math.min(1, w / h / original),
      Math.min(1, original / (w / h)),
    );
    uniforms.anchor.value.x = parseFloat(getComputedStyle(host).backgroundPositionX) / 100;
  }
  function tick(now) {
    frame = 0;
    if (disposed || !ready || !visible || document.hidden) return;
    if (last && now - last < 32) {
      frame = requestAnimationFrame(tick);
      return;
    }
    elapsed += Math.min((now - (last || now)) / 1000, 0.06);
    last = now;
    uniforms.time.value = elapsed;
    uniforms.pan.value.lerp(aim, 0.045);
    renderer.render(scene, camera);
    canvas.style.opacity = "1";
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!disposed && playing && ready && visible && !document.hidden)
      frame = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    sync();
  });
  io.observe(host);
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  function point(e) {
    const box = host.getBoundingClientRect();
    aim.set(
      ((e.clientX - box.left) / box.width) * 2 - 1,
      ((e.clientY - box.top) / box.height) * 2 - 1,
    );
  }
  function lost(e) {
    e.preventDefault();
    ready = false;
    options.onUnavailable?.();
    canvas.style.opacity = "0";
    sync();
  }
  host.parentElement.addEventListener("pointermove", point);
  const parent = host.parentElement;
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", lost);
  const tex = new T.TextureLoader().load(
    work.art,
    () => {
      if (disposed) return;
      tex.colorSpace = T.SRGBColorSpace;
      uniforms.plate.value = tex;
      ready = true;
      resize();
      renderer.render(scene, camera);
      canvas.style.opacity = "1";
      options.onReady?.(() => { playing = true; sync(); });
      sync();
    },
    undefined,
    error => options.onError?.(error),
  );
  return () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    parent.removeEventListener("pointermove", point);
    document.removeEventListener("visibilitychange", sync);
    canvas.removeEventListener("webglcontextlost", lost);
    relief.dispose();
    surface.dispose();
    flecks.dispose();
    pigment.dispose();
    tex.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}

export function prepareScene(host, work, { signal, onUnavailable }) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const dispose = mountScene(host, work, {
      onReady: start => resolve({ start, dispose }),
      onError: reject,
      onUnavailable,
    });
    signal.addEventListener("abort", () => {
      dispose();
      reject(signal.reason);
    }, { once: true });
  });
}
