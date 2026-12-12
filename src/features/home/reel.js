import { icon } from "../../app/markup.js";
import { createReelDissolve, prepareFirstFrame, updateHero } from "./hero.js";
import { entrance, preferredMode, saveMode } from "./entrance.js";
import { FilmSlot } from "./film-slot.js";

export function createReel(works, onSelection) {
  const dissolve = createReelDissolve();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let current = works[0], host = null, epoch = 0;
  let cleanup = () => {}, timer = 0;
  let mode = preferredMode(), entered = false, gate = null;
  let reelState = "preparing", standby = null, preloadTimer = 0;
  function displayMode() {
    const button = host?.querySelector(".display-mode");
    if (!button) return;
    button.innerHTML = icon(mode === "3d" ? "cube" : "picture", 19);
    button.setAttribute("aria-pressed", String(mode === "3d"));
    button.title = mode === "3d" ? "切換至靜態圖片" : "切換至 3D 放映";
  }
  function teardown(changingWork = false) {
    epoch++;
    if (!changingWork) dissolve.clear();
    clearTimeout(preloadTimer);
    standby?.dispose();
    standby = null;
    gate?.close();
    gate = null;
    reelState = "preparing";
    cleanup();
    cleanup = () => {};
    clearTimeout(timer);
  }
  function following(delta = 1) {
    const index = works.findIndex(w => w.id === current.id);
    return works[(index + delta + works.length) % works.length];
  }
  function preloadNext() {
    if (standby || mode !== "3d") return;
    const work = following();
    if (!work.moving) return;
    // Allow the current film to paint before preparing the next renderer.
    const token = epoch;
    preloadTimer = setTimeout(async () => {
      // Compiling the following WebGL scene can block the incoming film's fade.
      await dissolve.settled();
      if (token !== epoch || standby || document.hidden || reducedMotion.matches) return;
      standby = new FilmSlot(work, host);
      standby.onChange = () => { if (reelState === "ended") schedule(); };
      standby.prepare();
    }, reelState === "ended" ? 0 : 200);
  }
  function schedule() {
    clearTimeout(timer);
    clearTimeout(preloadTimer);
    if (!host || !entered || reducedMotion.matches || document.hidden ||
        reelState === "preparing") return;
    preloadNext();
    if (reelState === "film") return;
    if (reelState === "ended" && mode === "3d" && following().moving &&
        (!standby || standby.state === "preparing")) return;
    const delay = reelState === "ended" ? 0 : reelState === "ambient" ? 19000 : 8500;
    timer = setTimeout(() => change(1), delay);
  }
  function switchMode(next, remember = true) {
    mode = next;
    if (remember) saveMode(mode);
    teardown();
    watch(current);
  }
  async function watch(w, prepared = null) {
    const token = epoch;
    const stage = host.querySelector(".stage");
    const showing3d = mode === "3d" && w.moving;
    const firstFrame = showing3d && prepareFirstFrame(stage, w);
    stage.toggleAttribute("data-show-frame", showing3d);
    delete stage.dataset.shot;
    let slot = prepared, timeout;
    const active = () => token === epoch;
    cleanup = () => {
      clearTimeout(timeout);
      slot?.dispose();
    };
    function play() {
      if (!active()) return;
      entered = true;
      gate?.close();
      gate = null;
      const scene = slot?.scene;
      stage.dataset.playback = scene ? "playing" : "static";
      reelState = scene?.hasEnding ? "film" : scene ? "ambient" : "static";
      scene?.start();
      dissolve.reveal();
      schedule();
    }
    function failed() {
      if (!active()) return;
      clearTimeout(timeout);
      stage.removeAttribute("data-show-frame");
      stage.dataset.playback = "static";
      if (gate) gate.failed();
      else {
        reelState = "static";
        dissolve.reveal();
        schedule();
      }
    }
    function ready() {
      if (!active()) return;
      if (slot?.state === "failed") { failed(); return; }
      clearTimeout(timeout);
      stage.dataset.playback = "ready";
      if (slot?.shot) stage.dataset.shot = slot.shot;
      if (gate) gate.ready();
      else play();
    }
    displayMode();
    stage.dataset.playback = "preparing";
    if (!entered && showing3d) {
      gate = entrance(w, {
        enter: play,
        retry() { teardown(); watch(w); },
        usePoster() { switchMode("static", false); },
      });
    }
    if (!showing3d) {
      entered = true;
      timeout = setTimeout(failed, 45000);
      const poster = new Image();
      poster.src = w.art;
      try { await poster.decode(); ready(); } catch { failed(); }
      return;
    }
    const stillReady = firstFrame && prepared?.state !== "ready"
      ? firstFrame.decode().then(() => { if (active()) dissolve.reveal(); }).catch(() => {})
      : null;
    if (!slot) slot = new FilmSlot(w, stage);
    else if (slot.state !== "failed") {
      if (stage.moveBefore) stage.moveBefore(slot.host, null);
      else stage.append(slot.host);
    }
    slot.onShot = name => { if (active()) stage.dataset.shot = name; };
    slot.onEnded = () => {
      if (!active()) return;
      stage.dataset.playback = "ended";
      reelState = "ended";
      schedule();
    };
    slot.onChange = ready;
    if (prepared) {
      if (slot.state !== "preparing") ready();
      return;
    }
    // On a cold selection, present the time-zero still before WebGL setup.
    await stillReady;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (active()) slot.prepare();
  }
  function change(delta) {
    const next = following(delta);
    if (next === current) return;
    if (!host) { current = next; return; }
    const prepared = standby?.work === next ? standby : null;
    if (prepared) standby = null;
    if (dissolve.retain(host.querySelector(".stage"), cleanup)) cleanup = () => {};
    teardown(true);
    current = next;
    updateHero(host, next);
    onSelection(next);
    watch(next, prepared);
  }
  function selectWork(id) {
    const at = works.findIndex((w) => w.id === id);
    if (at >= 0) change(at - works.findIndex((w) => w.id === current.id));
  }

  return {
    get current() { return current; },
    get awaitingEntry() { return Boolean(gate); },
    enter(element) {
      host = element;
      document.addEventListener("visibilitychange", schedule);
      reducedMotion.addEventListener("change", schedule);
      watch(current);
    },
    leave() {
      document.removeEventListener("visibilitychange", schedule);
      reducedMotion.removeEventListener("change", schedule);
      teardown();
      host = null;
    },
    change,
    select: selectWork,
    toggleMode() { switchMode(mode === "3d" ? "static" : "3d"); },
  };
}
