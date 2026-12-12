import { featured as works } from "../../works/catalog.js";
import { Exhibition, deckMarkup } from "../features/gallery/deck.js";
import { roomKeys } from "../features/gallery/config.js";
import { createReelDissolve, hero, prepareFirstFrame, updateHero } from "../features/home/hero.js";
import { entrance, preferredMode, saveMode } from "../features/home/entrance.js";
import { FilmSlot } from "../features/home/film-slot.js";
import {
  draft,
  sheet,
  fitEditor,
  presentation,
} from "../features/correspondence/letter.js";
import { mountDesk, mountFace } from "../features/correspondence/writing-desk.js";
import { icon, logo } from "./markup.js";

export function start(exhibitionGroups) {
  const allWorks = new Map(
    [...works, ...exhibitionGroups.flatMap((g) => g.items)].map((w) => [
      w.id,
      w,
    ]),
  );
  const memory = exhibitionGroups.map(() => ({ start: 0 }));
  let deck = null, selectionOrigin = null,
    lastRoom = 1;

  const app = document.querySelector("#app");
  const dissolve = createReelDissolve();
  const byId = (id) => allWorks.get(id) || works[0];
  let selected = 1,
    route = "",
    current,
    cleanup = () => {},
    epoch = 0,
    timer = 0,
    heroVisible = true;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let mode = preferredMode(), entered = false, gate = null;
  let reelState = "preparing", standby = null, preloadTimer = 0;
  function displayMode() {
    const button = app.querySelector(".display-mode");
    if (!button) return;
    button.innerHTML = icon(mode === "3d" ? "cube" : "picture", 19);
    button.setAttribute("aria-pressed", String(mode === "3d"));
    button.title = mode === "3d" ? "切換至靜態圖片" : "切換至 3D 放映";
  }
  function theme(w) {
    document.body.classList.toggle("day", w.id === 5);
    document.body.style.setProperty("--ink", w.ink);
    document.body.style.setProperty("--accent", w.accent);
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
  async function live(w) {
    const el = document.querySelector(".stage");
    if (!el || !w.moving) return;
    const token = epoch;
    try {
      const mod = await w.loadScene();
      if (token === epoch) cleanup = mod.mountScene(el, w);
    } catch {
      /* Poster is available independently of WebGL. */
    }
  }
  function following(delta = 1) {
    const index = works.findIndex(w => w.id === selected);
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
      standby = new FilmSlot(work, app.querySelector(".hero"));
      standby.onChange = () => { if (reelState === "ended") schedule(); };
      standby.prepare();
    }, reelState === "ended" ? 0 : 200);
  }
  function schedule() {
    clearTimeout(timer);
    clearTimeout(preloadTimer);
    if (route !== "home" || !heroVisible || !entered || reducedMotion.matches || document.hidden ||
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
    const stage = app.querySelector(".hero .stage");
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
  function showSection(index) {
    teardown();
    heroVisible = index === 0;
    route = heroVisible ? "home" : "index";
    if (heroVisible) watch(current);
    else lastRoom = index;
    const hash = heroVisible
      ? "#home/" + selected
      : "#index/" + roomKeys[index - 1];
    if (location.hash !== hash) history.replaceState(history.state, "", hash);
    document.title =
      "Dearscape｜" +
      (heroVisible ? current.title : exhibitionGroups[index - 1].label);
  }
  function change(delta) {
    const next = following(delta);
    if (next === current) return;
    const hero = app.querySelector(".hero");
    const prepared = standby?.work === next ? standby : null;
    if (prepared) standby = null;
    if (dissolve.retain(hero.querySelector(".stage"), cleanup)) cleanup = () => {};
    teardown(true);
    selected = next.id;
    current = next;
    theme(next);
    updateHero(hero, next);
    if (route === "home")
      history.replaceState(history.state, "", `#home/${next.id}`);
    document.title = "Dearscape｜" + next.title;
    watch(next, prepared);
  }
  function selectWork(id) {
    const at = works.findIndex((w) => w.id === id);
    if (at >= 0) change(at - works.findIndex((w) => w.id === selected));
  }
  function render() {
    const [path, query = ""] = location.hash.slice(1).split("?");
    const [name, id] = path.split("/");
    const next = ["index", "mail", "edit", "view"].includes(name)
      ? name
      : "home";
    const previous = route;
    if (next === "home" || next === "index") {
      const section =
        next === "home"
          ? 0
          : roomKeys.indexOf(id) + 1 || (previous === "home" ? 1 : lastRoom);
      if (deck) {
        deck.set(section);
        if (!section && id && works.some((w) => w.id === Number(id)))
          selectWork(Number(id));
        return;
      }
      teardown();
      route = next;
      if (next === "home" && works.some((w) => w.id === Number(id)))
        selected = Number(id);
      heroVisible = section === 0;
      const returnWork = section && selectionOrigin?.section === section ? current?.id : null;
      if (returnWork)
        memory[section - 1].start = selectionOrigin.start;
      selectionOrigin = null;
      current = byId(selected);
      theme(current);
      document.body.classList.add("in-exhibition");
      app.innerHTML = deckMarkup(
        hero(current, works),
        exhibitionGroups,
        logo,
      );
      app.querySelector(".hero header").insertAdjacentHTML("beforeend",
        '<button type="button" class="display-mode" data-act="display" aria-label="3D 放映"></button>');
      deck = new Exhibition(
        app.firstElementChild,
        exhibitionGroups,
        memory,
        section,
        showSection,
      );
      showSection(section);
      if (returnWork) deck.rail.showWork(returnWork);
    } else {
      if (next === "mail" || next === "edit") {
        selectionOrigin = history.state?.selectionOrigin ?? (deck
          ? { section: deck.section, start: deck.rail?.memory.start ?? 0, home: selected }
          : selectionOrigin ?? { section: 0, home: byId(Number(id)).id });
        history.replaceState({ ...history.state, selectionOrigin }, "");
      }
      if (deck) {
        deck.destroy();
        deck = null;
      }
      teardown();
      route = next;
      heroVisible = false;
      document.body.classList.remove("in-exhibition");
      current = byId(Number(id));
      theme(current);
      document.title = route === "view" ? "Dearscape｜給你的賀卡" : "Dearscape｜" + current.title;
      app.innerHTML =
        route === "view"
          ? presentation(current, new URLSearchParams(query))
          : sheet(current, route === "edit", selectionOrigin.section
            ? `#index/${roomKeys[selectionOrigin.section - 1]}`
            : `#home/${selectionOrigin.home}`);
      if (route === "edit") {
        const closeDesk = mountDesk(app.querySelector(".writing-desk"),current,draft(current));
        const stopFit = fitEditor(app.querySelector(".workspace"));
        cleanup = () => { closeDesk(); stopFit(); };
      } else if (route === "mail") mountFace(app.querySelector(".card-face"),current,draft(current));
      scrollTo({ top: 0, behavior: "instant" });
      if (route === "view") live(current);
      if (previous) {
        const head = app.querySelector("h1");
        head.tabIndex = -1;
        head.focus({ preventScroll: true });
      }
    }
  }
  let pageTransition;
  function navigate() {
    pageTransition?.skipTransition();
    const match = /^#edit\/(\d+)$/.exec(location.hash);
    if (
      !deck?.section ||
      !match ||
      !document.startViewTransition ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      render();
      return;
    }
    const origin = deck.rooms[deck.section].querySelector(
      '.art-piece[aria-hidden="false"][data-work="' + match[1] + '"] img',
    );
    if (!origin) {
      render();
      return;
    }
    origin.style.viewTransitionName = "picked-art";
    const transition = document.startViewTransition(() => {
      render();
      const dest = app.querySelector(".print-surface canvas");
      if (dest) dest.style.viewTransitionName = "picked-art";
    });
    pageTransition = transition;
    // A second navigation can intentionally skip the snapshot before it is ready.
    transition.ready.catch((error) => {
      if (error.name !== "AbortError") console.warn("Mail transition snapshot", error);
    });
    transition.finished.finally(() => {
      if (pageTransition !== transition) return;
      pageTransition = null;
      app
        .querySelector(".print-surface canvas")
        ?.style.removeProperty("view-transition-name");
    });
  }
  app.addEventListener("pointerdown", (e) => {
    const dock = app.querySelector(".scene-dock");
    if (dock)
      dock.classList.toggle(
        "touch-open",
        e.pointerType === "touch" && dock.contains(e.target),
      );
  });
  app.addEventListener("click", (e) => {
    const dot = e.target.closest(".scene-dot");
    if (dot) {
      selectWork(Number(dot.dataset.scene));
      return;
    }
    const button = e.target.closest("[data-act]");
    if (button) {
      const act = button.dataset.act;
      if (act === "next" || act === "prev") {
        change(act === "next" ? 1 : -1);
      }
      if (act === "display") switchMode(mode === "3d" ? "static" : "3d");
    } else {
      const a = e.target.closest("a");
      if (a?.hash === "#home" && route === "home")
        scrollTo({ top: 0, behavior: "smooth" });
      if (a?.hash === "#index" && deck?.section === 0) {
        e.preventDefault();
        deck.set(1);
      }
    }
  });
  window.addEventListener("keydown", (e) => {
    if (
      gate || !["home", "index"].includes(route) ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.isComposing ||
      e.target.closest("input,textarea,select,[contenteditable]")
    )
      return;
    if (heroVisible && ["ArrowRight", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      change(e.key === "ArrowRight" ? 1 : -1);
      return;
    }
    if (deck?.key(e)) return;
    if (heroVisible && /^[1-7]$/.test(e.key)) {
      e.preventDefault();
      location.hash = `edit/${e.key}`;
    }
  });
  window.addEventListener("hashchange", navigate);
  document.addEventListener("visibilitychange", () => schedule());
  reducedMotion.addEventListener("change", () => schedule());
  render();
}
