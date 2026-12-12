import * as T from "three";
import { buildWorld, loadMaps } from "./world.js";
import { settingsFrom, readHash } from "./settings.js";
import { composeCard, fontReady } from "./card.js";
import { aim, duration, shotAt, shots } from "./storyboard.js";

export async function createCamp(host, options = {}) {
  const { signal } = options,
    low =
      options.quality === "low" || (!options.quality && host.clientWidth < 620);
  const maps = await loadMaps(signal);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.055, 440);
  let renderer;
  function release() {
    const geos = new Set(),
      mats = new Set(),
      textures = new Set(Object.values(maps));
    scene.traverse((n) => {
      if (n.geometry && !n.isSprite) geos.add(n.geometry);
      for (const m of [].concat(n.material || [])) {
        mats.add(m);
        if (m.map) textures.add(m.map);
      }
      if (n.isLight && n.shadow) n.shadow.dispose();
      if (n.isInstancedMesh) n.dispose();
    });
    for (const r of [...geos, ...mats, ...textures]) r.dispose();
  }
  try {
    signal?.throwIfAborted();
    renderer = new T.WebGLRenderer({
      antialias: !low,
      powerPreference: "high-performance",
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.info.autoReset = false;
    const canvas = renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "width:100%;height:100%;display:block;opacity:1";
    const world = buildWorld(scene, maps, low);
    let view = options.view === "postcard" ? "postcard" : "story";
    let reportedShot;
    let t = 0,
      frames = 0,
      frame = 0,
      last = 0,
      width = 1,
      height = 1,
      dpr = 1,
      disposed = false,
      lost = false,
      visible = true,
      playing =
        options.autoplay !== false &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches,
      settings = settingsFrom(options.settings);
    function draw(at, w, h, kind) {
      world.update(at);

      aim(camera, at, w / h, kind);

      renderer.info.reset();

      renderer.render(scene, camera);
      frames++;
    }
    function display() {
      draw(t, width, height, view);
      const index = view === "story" ? shotAt(t) : -1;
      if (index !== reportedShot) {
        reportedShot = index;
        options.onShotChange?.(shots[index]?.name ?? null, index);
      }
    }
    function resize(
      w = host.clientWidth,
      h = host.clientHeight,
      ratio = devicePixelRatio,
    ) {
      if (disposed) return;
      width = Math.max(1, Math.round(w));
      height = Math.max(1, Math.round(h));
      dpr = Math.min(low ? 1 : 1.5, Math.max(0.5, ratio || 1));
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      if (!lost) display();
    }
    function tick(now) {
      frame = 0;
      t += last ? Math.min((now - last) / 1000, 0.15) : 0;
      last = now;
      if (options.onEnded && t >= duration) {
        t = duration;
        display();
        pause();
        options.onEnded();
        return;
      }
      display();
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      frame = last = 0;
      if (playing && visible && !lost && !document.hidden && !disposed)
        frame = requestAnimationFrame(tick);
    }
    function start() {
      playing = true;
      sync();
    }
    function pause() {
      playing = false;
      sync();
    }
    function setTime(at) {
      if (disposed || lost) return;
      t = Number.isFinite(Number(at)) ? Math.max(0, Number(at)) : 0;
      last = 0;
      display();
    }
    function onLost(e) {
      e.preventDefault();
      lost = true;
      canvas.style.opacity = "0";
      sync();
      options.onUnavailable?.();
    }
    function onRestored() {
      lost = false;
      scene.traverse((object) => {
        if (object.castShadow && object.shadow) object.shadow.needsUpdate = true;
      });
      resize();
      canvas.style.opacity = "1";
      sync();
    }
    async function captureStill({
      width: w = 1440,
      height: h = 1080,
      time: at = 2.1,
      personalized = true,
      view: captureView = "postcard",
    } = {}) {
      await fontReady();
      if (disposed || lost) throw new Error("The camp renderer is unavailable");
      w = Math.round(w);
      h = Math.round(h);
      if (
        !Number.isFinite(w + h + at) ||
        Math.min(w, h) < 64 ||
        Math.max(w, h) > 4096
      )
        throw new RangeError("Invalid capture size or time");
      const ph = personalized ? Math.round(h * 0.625) : h;
      let output;
      try {
        renderer.setPixelRatio(1);
        renderer.setSize(w, ph, false);
        draw(at, w, ph, captureView);
        if (personalized) output = composeCard(canvas, w, h, settings);
        else {
          output = document.createElement("canvas");
          output.width = w;
          output.height = h;
          output.getContext("2d").drawImage(canvas, 0, 0);
        }
      } finally {
        resize(width, height, dpr);
        last = 0;
      }
      return new Promise((resolve, reject) =>
        output.toBlob(
          (blob) =>
            blob ? resolve(blob) : reject(new Error("PNG encoding failed")),
          "image/png",
        ),
      );
    }
    await renderer.compileAsync(scene, camera);
    signal?.throwIfAborted();
    const ro = new ResizeObserver(() => resize()),
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        sync();
      });
    function dispose() {
      if (disposed) return;
      disposed = true;
      sync();
      ro.disconnect();
      io.disconnect();
      signal?.removeEventListener("abort", dispose);
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      release();

      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
    const gl = renderer.getContext(),
      ext = gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = ext
      ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    function stats() {
      return {
        quality: low ? "low" : "high",
        time: t,
        view,
        shot: view === "story" ? shotAt(t) : -1,
        duration,
        playing,
        frames,
        width,
        height,
        dpr,
        gpu,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      };
    }
    resize();
    host.append(canvas);
    ro.observe(host);
    io.observe(host);
    signal?.addEventListener("abort", dispose, { once: true });
    document.addEventListener("visibilitychange", sync);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    sync();
    return {
      start,
      pause,
      replay() {
        setTime(0);
        start();
      },
      setTime,
      setView(kind) {
        if (disposed || lost) return;
        view = kind === "postcard" ? "postcard" : "story";
        display();
      },
      nextShot() {
        const next = view === "story" ? (shotAt(t) + 1) % shots.length : 0;
        view = "story";
        setTime(shots[next].start);
      },
      resize,
      stats,
      captureStill,
      updateSettings(next) {
        const fields =
          next instanceof FormData ? Object.fromEntries(next) : next;
        settings = settingsFrom({
          ...settings,
          ...fields,
          recipientName:
            fields.recipientName ?? fields.to ?? settings.recipientName,
          senderName: fields.senderName ?? fields.from ?? settings.senderName,
        });
      },
      dispose,
    };
  } catch (err) {
    release();

    renderer?.dispose();
    renderer?.forceContextLoss();
    throw err;
  }
}
export async function prepareScene(host, work, options) {
  const scene = await createCamp(host, { ...options, autoplay: false });
  return { start: scene.start, dispose: scene.dispose, hasEnding: true };
}

export function mountScene(host, work) {
  if (!work.moving || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return () => {};
  const controller = new AbortController();
  createCamp(host, {
    signal: controller.signal,
    settings: readHash(location.hash),
  }).catch((error) => {
    if (error.name !== "AbortError")
      console.warn("Camp poster fallback", error);
  });
  return () => controller.abort();
}
