import * as T from "three";
import { makeKit } from "../winter/model-kit.js";
import { buildLuggage } from "./luggage.js";
import { buildRailway } from "./railway.js";
import lining from "./assets/album-lining.webp";
import postcard from "./assets/alpine-postcard.webp";
import hide from "./assets/olive-hide.webp";
import wood from "./assets/table-grain.webp";
import wall from "./assets/studio-wall.webp";
import stone from "./assets/rock-grain.webp";

export const duration = 27;
export const shots = [
  { start: 0, title: "行李箱上的車票" },
  { start: 1.2, title: "收藏的山谷" },
  { start: 5.6, title: "搭上山間列車" },
  { start: 12, title: "繞過山村" },
  { start: 23, title: "回到出發點" },
];
const smooth = T.MathUtils.smoothstep;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Integrate a one-second acceleration and braking ramp. The distance travelled
// is one complete circuit after 21 seconds, independent of frame rate or seeking.
function lapAt(time) {
  const travel = 21;
  const elapsed = T.MathUtils.clamp(time - 4.5, 0, travel);
  if (elapsed < 1) return (elapsed * elapsed) / (2 * (travel - 1));
  if (elapsed > travel - 1)
    return 1 - (travel - elapsed) ** 2 / (2 * (travel - 1));
  return (elapsed - 0.5) / (travel - 1);
}

function release(scene, maps, renderer) {
  const resources = new Set(Object.values(maps));
  scene.traverse((obj) => {
    obj.shadow?.dispose();
    if (obj.geometry) resources.add(obj.geometry);
    if (obj.isInstancedMesh) obj.dispose();
    for (const m of [].concat(obj.material || [])) {
      resources.add(m);
      for (const value of Object.values(m))
        if (value?.isTexture) resources.add(value);
    }
  });
  for (const r of resources) r.dispose();
  renderer?.dispose();
  renderer?.forceContextLoss();
}

export async function createJourney(host, options = {}) {
  const signal = options.signal;
  signal?.throwIfAborted();
  const maps = {},
    scene = new T.Scene(),
    loader = new T.TextureLoader();
  let renderer;
  const results = await Promise.allSettled(
    Object.entries({ lining, postcard, wood, hide, wall, stone }).map(
      async ([key, url]) => {
        const tex = await loader.loadAsync(url);
        maps[key] = tex;
        tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = 4;
      },
    ),
  );
  let lid, railway, sun;
  const camera = new T.PerspectiveCamera(37, 1, 0.035, 85);
  const low = options.quality === "low" || host.clientWidth < 600;
  try {
    signal?.throwIfAborted();
    const failed = results.find((r) => r.status === "rejected");
    if (failed) throw failed.reason;
    for (const [key, x, y] of [
      ["wood", 24, 22],
      ["hide", 3, 2],
      ["wall", 4, 2],
      ["stone", 12, 8],
    ]) {
      maps[key].wrapS = maps[key].wrapT = T.RepeatWrapping;
      maps[key].repeat.set(x, y);
    }
    renderer = new T.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !low;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene.background = new T.Color("#586355");
    scene.fog = new T.FogExp2("#7a8068", 0.034);
    const kit = makeKit();
    lid = buildLuggage(scene, kit, maps);
    railway = buildRailway(scene, kit, maps);
    scene.add(new T.HemisphereLight("#fff2d7", "#908370", 1.62));
    sun = new T.DirectionalLight("#ffddac", 2.26);
    sun.position.set(-3.5, 6.9, 2.5);
    sun.castShadow = !low;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -4,
      right: 4,
      top: 4,
      bottom: -4,
      near: 0.2,
      far: 15,
    });
    sun.shadow.normalBias = 0.009;
    sun.shadow.bias = -0.0003;
    scene.add(sun);
    const rim = new T.DirectionalLight("#d0ddcb", 0.84);
    rim.position.set(3, 3, -2);
    scene.add(rim);
    scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = o.receiveShadow = true;
        if (o.geometry === kit.geometry.plane) o.castShadow = false;
      }
    });
  } catch (e) {
    release(scene, maps, renderer);
    throw e;
  }
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    width: "100%",
    height: "100%",
    display: "block",
    opacity: "1",
  });
  let at = 0,
    raf = 0,
    last = 0,
    playing = false,
    dead = false,
    lost = false,
    visible = true,
    shot = -1,
    w = 1,
    h = 1;
  const eye = new T.Vector3(),
    target = new T.Vector3(),
    nearEye = new T.Vector3(),
    nearTarget = new T.Vector3();
  function draw() {
    if (dead || lost) return;
    const open = smooth(at, 1.2, 4.45),
      rise = smooth(at, 2.85, 4.85);
    lid.rotation.x = -1.76 * open;
    railway.world.scale.y = 0.055 + 0.945 * rise;
    const lap = lapAt(at);
    railway.update(lap, at);
    const a = w / h,
      portrait = a < 0.95;
    const close = smooth(at, 5.6, 8.3) * (1 - smooth(at, 22.5, 25.5));
    const lead = railway.lead.position;
    target.set(portrait ? 0 : -0.45, T.MathUtils.lerp(0.45, 1.53, open), -0.09);
    eye.set(-1.65 + 0.48 * open, 3.13 + 0.21 * open, 5.5 + 0.12 * open);
    // Fit the full width of the trunk on narrow phones, keeping the train legible in its own shot.
    const wideScale = Math.max(1.02 + 0.19 * open, 1.37 / a);
    eye.sub(target).multiplyScalar(wideScale).add(target);
    nearTarget.set(lead.x - 0.14, 1.01, lead.z - 0.14);
    nearEye.set(lead.x - 0.5, 1.6, lead.z + (portrait ? 2.39 : 2.13));
    // Look down across the forest while the train travels on the far rails.
    const overlook = smooth(lap, 0.32, 0.52) * (1 - smooth(lap, 0.83, 0.97));
    nearEye.y += overlook * 2.55;
    nearEye.z -= overlook * 0.8;
    nearTarget.z += overlook * 0.12;
    if (a < 0.62)
      nearEye
        .sub(nearTarget)
        .multiplyScalar(0.62 / a)
        .add(nearTarget);
    eye.lerp(nearEye, close);
    target.lerp(nearTarget, close);
    camera.fov = T.MathUtils.lerp(38, portrait ? 37 : 32, close);
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const index = shots.findLastIndex((s) => at >= s.start);
    if (index !== shot) {
      shot = index;
      options.onShotChange?.(shots[index].title, index);
    }
  }
  function resize() {
    w = Math.max(1, host.clientWidth);
    h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.5));
    renderer.setSize(w, h, false);
    draw();
  }
  function tick(now) {
    if (last) at = Math.min(duration, at + Math.min(0.25, (now - last) / 1000));
    last = now;
    draw();
    if (at >= duration) {
      playing = false;
      raf = 0;
      last = 0;
      options.onEnded?.();
      return;
    }
    raf = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(raf);
    last = 0;
    raf =
      playing && visible && !lost && !document.hidden && !dead
        ? requestAnimationFrame(tick)
        : 0;
  }
  function start() {
    if (dead || lost || playing) return;
    if (at >= duration) at = 0;
    playing = true;
    sync();
  }
  function pause() {
    playing = false;
    sync();
  }
  function setTime(t) {
    at = T.MathUtils.clamp(Number(t) || 0, 0, duration);
    last = 0;
    draw();
  }
  const ro = new ResizeObserver(resize),
    io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
  function onLoss(e) {
    e.preventDefault();
    lost = true;
    canvas.style.visibility = "hidden";
    pause();
    options.onUnavailable?.();
  }
  function dispose() {
    if (dead) return;
    dead = true;
    pause();
    ro.disconnect();
    io.disconnect();
    canvas.removeEventListener("webglcontextlost", onLoss);
    document.removeEventListener("visibilitychange", sync);
    signal?.removeEventListener("abort", dispose);
    canvas.remove();
    release(scene, maps, renderer);
  }
  try {
    signal?.throwIfAborted();
    host.append(canvas);
    resize();
    ro.observe(host);
    io.observe(host);
    document.addEventListener("visibilitychange", sync);
    canvas.addEventListener("webglcontextlost", onLoss);
    signal?.addEventListener("abort", dispose, { once: true });
    return {
      start,
      pause,
      setTime,
      dispose,
      stats: () => ({
        time: at,
        playing,
        shot,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      }),
    };
  } catch (e) {
    dispose();
    throw e;
  }
}

export async function prepareScene(host, work, options = {}) {
  const scene = await createJourney(host, options);
  return { start: scene.start, dispose: scene.dispose, hasEnding: true };
}

export function mountScene(host, work) {
  if (reduced()) return () => {};
  const controller = new AbortController();
  createJourney(host, { signal: controller.signal })
    .then((scene) => {
      if (!controller.signal.aborted) scene.start();
    })
    .catch((e) => {
      if (!controller.signal.aborted)
        console.warn("Travel album fallback", e.message);
    });
  return () => controller.abort();
}
