import wideFilm from "./assets/coast-wide.mp4";
import portraitFilm from "./assets/coast-portrait.mp4";

const shots = [
  [0, "紅帆進灣"], [4.5, "浮標起飛"], [8.7, "飛回燈塔"], [14.3, "一灣風景"],
];

export function prepareScene(host, work, { signal, onShotChange, onEnded, onUnavailable }) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const listeners = new AbortController();
    const events = { signal: listeners.signal };
    const portrait = matchMedia(`(aspect-ratio < ${work.firstFrame.portraitAspect})`);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.setAttribute("aria-hidden", "true");
    let started = false, ready = false, resumeAt = 0, lastShot;

    function dispose() {
      if (listeners.signal.aborted) return;
      listeners.abort();
      video.pause();
      video.removeAttribute("src");
      video.load();
      video.remove();
      reject(new DOMException("Film closed", "AbortError"));
    }
    function fail() {
      reject(new Error("海岸影片無法播放"));
      dispose();
      onUnavailable?.();
    }
    function sync() {
      if (!started || !ready || document.hidden) video.pause();
      else video.play().catch(error => {
        if (error.name !== "AbortError" && !listeners.signal.aborted) fail();
      });
    }
    function start() { started = true; sync(); }
    function selectFilm() {
      if (ready) resumeAt = video.currentTime;
      ready = false;
      video.pause();
      video.poster = portrait.matches ? work.firstFrame.portrait : work.firstFrame.wide;
      video.src = portrait.matches ? portraitFilm : wideFilm;
    }
    function reportShot() {
      if (!ready) return;
      const shot = shots.findLastIndex(([start]) => video.currentTime >= start);
      if (lastShot !== shot) {
        lastShot = shot;
        onShotChange?.(shots[shot][1], shot);
      }
    }
    function playable() {
      if (ready || video.seeking || video.readyState < video.HAVE_FUTURE_DATA) return;
      ready = true;
      reportShot();
      resolve({ start, dispose, hasEnding: true });
      sync();
    }
    signal.addEventListener("abort", dispose, events);
    portrait.addEventListener("change", selectFilm, events);
    document.addEventListener("visibilitychange", sync, events);
    video.addEventListener("loadedmetadata", () => {
      if (resumeAt) video.currentTime = Math.min(resumeAt, video.duration - 1 / 24);
    }, events);
    video.addEventListener("canplay", playable, events);
    video.addEventListener("seeked", playable, events);
    video.addEventListener("timeupdate", reportShot, events);
    video.addEventListener("error", fail, events);
    video.addEventListener("ended", () => { started = false; onEnded?.(); }, events);
    host.append(video);
    selectFilm();
  });
}

export function mountScene(host, work) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const controller = new AbortController();
  prepareScene(host, work, { signal: controller.signal })
    .then(scene => { if (!controller.signal.aborted) scene.start(); })
    .catch(() => { /* The recipient page already displays the illustration. */ });
  return () => controller.abort();
}
