import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import standURL from "./assets/pedestal.glb?url";
import velvetURL from "./assets/velvet.png";
import { ornaments } from "./geometry.js";
import { botanicals } from "./botanicals.js";
import { pastry } from "./pastry.js";
import { setting } from "./setting.js";
import { birthdayLetter, bowPosition } from "./birthday-letter.js";
import "./letter.css";
import { candles } from "./candles.js";

function release(root) {
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set();
  if (root.background?.isTexture) textures.add(root.background);
  root.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry) geometries.add(o.geometry);
    if (o.material) for (const m of [o.material].flat()) materials.add(m);
    if (o.shadow) o.shadow.dispose();
  });
  for (const m of materials) {
    for (const value of Object.values(m))
      if (value?.isTexture) textures.add(value);
    m.dispose();
  }
  for (const g of geometries) g.dispose();
  for (const t of textures) t.dispose();
}

// The authored reveal lasts seven seconds. The candle flames stay alive afterwards.
const duration = 7;

async function createScene(host, { signal, onEnded, onUnavailable, autoplay }) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  signal.throwIfAborted();
  const [{ scene: pedestal }, backdrop] = await Promise.all([
    new GLTFLoader().loadAsync(standURL),
    new T.ImageLoader().loadAsync(velvetURL),
  ]);
  let renderer;
  try {
    signal.throwIfAborted();
    renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
  } catch (error) {
    release(pedestal);
    throw error;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.VSMShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "width:100%;height:100%;display:block;opacity:0";
  host.append(canvas);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 0.1, 45);
  scene.background = new T.Texture(backdrop);
  scene.background.colorSpace = T.SRGBColorSpace;
  scene.background.needsUpdate = true;
  const hero = host.closest(".hero");
  const recipient = hero?.classList.contains("recipient");
  const reduceMotion = () => recipient && motion.matches;
  const inscription = recipient
    ? {
        to: hero.querySelector(".dedication")?.textContent || "",
        message: hero.querySelector(".wish")?.textContent || "",
        from: hero.querySelector(".signature")?.textContent || "",
      }
    : null;
  const perform = birthdayLetter(scene, inscription);
  let waiting = !!recipient,
    trigger = null,
    previousShadowTime = -Infinity;
  const projectedBow = new T.Vector3();
  const batch = ornaments(scene),
    plants = botanicals(batch);
  setting(scene, plants);
  pastry(scene, batch, plants);
  const animate = candles(scene, batch);
  batch.finish();
  const ambient = new T.HemisphereLight(0xffe5dd, 0xad7786, 1.26);
  scene.add(ambient);
  const key = new T.DirectionalLight(0xffe8cf, 2.1);
  key.position.set(-3.2, 5.4, 3.3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.blurSamples = 8;
  Object.assign(key.shadow.camera, {
    left: -3.7,
    right: 3.7,
    top: 3.8,
    bottom: -3.8,
    near: 0.1,
    far: 12,
  });
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.00035;
  scene.add(key);
  const rim = new T.DirectionalLight(0xffcbad, 1.02);
  rim.position.set(2.8, 3.7, -3);
  scene.add(rim);
  let gone = false,
    visible = false,
    frame = 0,
    last = null,
    time = 0;
  let paused = !autoplay, ended = false;
  function draw() {
    if (
      gone ||
      reduceMotion() ||
      !host.clientWidth ||
      !host.clientHeight
    )
      return;
    const zoom = T.MathUtils.smootherstep(time, 0.5, 4.2);
    const aspect = camera.aspect,
      wide = T.MathUtils.smoothstep(aspect, 0.94, 1.55);
    const mix = T.MathUtils.lerp;
    const aimX = mix(0.54 - wide * 0.14, 0.1 - 0.63 * wide, zoom);
    const tall = 1 - T.MathUtils.smoothstep(aspect, 0.46, 0.78);
    const aimY = mix(0.22, 1.3 - 0.67 * tall, zoom) - 0.42 * zoom * (1 - zoom);
    const aimZ = mix(1.98, 0.44, zoom);
    const endDistance = mix(8.25, 11.96, wide);
    const distance = mix(4.25, endDistance, zoom);
    // Read the writing from above, then lower the lens so the open card sits
    // alongside the pedestal and both fit tightly between the frame edges.
    const slope = mix(0.64, mix(0.23, 0.095, wide), zoom);
    const span = mix(
      Math.max(1.24, 1.91 / aspect),
      Math.max(mix(4.28, 3.53, wide), 3.36 / aspect),
      zoom,
    );
    camera.position.set(
      aimX + mix(0.12, mix(0.06, -0.223, wide) * endDistance, zoom),
      aimY + slope * distance,
      aimZ + distance,
    );
    camera.lookAt(aimX, aimY, aimZ);
    camera.fov = T.MathUtils.radToDeg(
      2 * Math.atan(span / (2 * distance * Math.hypot(1, slope))),
    );
    camera.updateProjectionMatrix();
    perform(time);
    animate(time);
    const warmth = T.MathUtils.smoothstep(time, 2.6, 4.9);
    ambient.intensity = 0.94 + 0.32 * warmth;
    key.intensity = 1.58 + 0.52 * warmth;
    if (
      time < previousShadowTime ||
      (previousShadowTime < 6 && time - previousShadowTime >= 0.14)
    ) {
      renderer.shadowMap.needsUpdate = true;
      previousShadowTime = time;
    }
    if (hero && recipient && time >= 4.85)
      hero.classList.remove("candle-sealed");
    renderer.render(scene, camera);
    canvas.style.opacity = "1";
    if (trigger && waiting) {
      projectedBow.copy(bowPosition).project(camera);
      trigger.style.left =
        ((projectedBow.x + 1) * host.clientWidth) / 2 + host.offsetLeft + "px";
      trigger.style.top =
        ((1 - projectedBow.y) * host.clientHeight) / 2 + host.offsetTop + "px";
    }
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const aspect = (camera.aspect = w / h);
    scene.background.repeat.set(
      Math.min(1, aspect / 2),
      Math.min(1, 2 / aspect),
    );
    scene.background.offset.set(
      (1 - scene.background.repeat.x) * 0.5,
      (1 - scene.background.repeat.y) * 0.5,
    );
    renderer.setSize(w, h, false);
    if (visible && !document.hidden) draw();
  }
  function tick(now) {
    frame = 0;
    if (!active()) return;
    if (last === null || now - last >= 1000 / 30 - 1) {
      time += last === null ? 0 : Math.min((now - last) / 1000, 0.25);
      last = now;
      draw();
      if (!ended && time >= duration) {
        ended = true;
        onEnded?.();
      }
    }
    frame = requestAnimationFrame(tick);
  }
  function active() {
    return (
      !gone &&
      visible &&
      !waiting &&
      !paused &&
      !reduceMotion() &&
      !document.hidden
    );
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = null;
    if (reduceMotion()) {
      canvas.style.opacity = "0";
      trigger?.remove();
      trigger = null;
      waiting = false;
      time = Math.max(time, duration);
      hero?.classList.remove("candle-sealed", "candle-playing");
    } else if (visible && !document.hidden) draw();
    if (active()) frame = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    sync();
  });
  const ro = new ResizeObserver(resize);
  io.observe(host);
  ro.observe(host);
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  canvas.addEventListener("webglcontextlost", lost);
  function lost(e) {
    e.preventDefault();
    dispose();
    onUnavailable?.();
  }
  function dispose() {
    if (gone) return;
    gone = true;
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", sync);
    motion.removeEventListener("change", sync);
    canvas.removeEventListener("webglcontextlost", lost);
    trigger?.remove();
    hero?.classList.remove("candle-sealed", "candle-playing");
    release(scene);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  try {
    pedestal.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    scene.add(pedestal);
    if (!reduceMotion()) {
      if (autoplay || recipient) hero?.classList.add("candle-playing");
      if (waiting) {
        hero.classList.add("candle-sealed");
        trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "candle-bow-button";
        const label = document.createElement("span");
        label.textContent = "解開蝴蝶結";
        trigger.append(label);
        hero.append(trigger);
        trigger.onclick = () => {
          waiting = false;
          trigger.remove();
          trigger = null;
          time = 0;
          sync();
        };
      }
    }
    resize();
    draw();
    return { start() { hero?.classList.add("candle-playing"); paused = false; sync(); }, dispose, hasEnding: true };
  } catch (error) {
    dispose();
    throw error;
  }
}

export function prepareScene(host, work, options) {
  return createScene(host, { ...options, autoplay: false });
}

export function mountScene(host) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const loading = new AbortController();
  let scene;
  createScene(host, { signal: loading.signal, autoplay: true }).then(value => {
    if (loading.signal.aborted) value.dispose();
    else scene = value;
  }).catch(() => { /* The illustrated card and personal greeting are already visible. */ });
  return () => { loading.abort(); scene?.dispose(); };
}
