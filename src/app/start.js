import { featured as works } from "../../works/catalog.js";
import { Exhibition, deckMarkup } from "../features/gallery/deck.js";
import { roomKeys } from "../features/gallery/config.js";
import { hero, updateHero } from "../features/home/hero.js";
import {
  draft,
  sheet,
  presentation,
  confirmDialog,
  recipientUrl,
} from "../features/correspondence/letter.js";
import { icon, logo } from "./markup.js";

export function start(exhibitionGroups) {
  const allWorks = new Map(
    [...works, ...exhibitionGroups.flatMap((g) => g.items)].map((w) => [
      w.id,
      w,
    ]),
  );
  const memory = exhibitionGroups.map(() => ({ start: 0, pinned: null }));
  let deck = null,
    lastRoom = 1;

  const app = document.querySelector("#app");
  const byId = (id) => allWorks.get(id) || works[0];
  let selected = 1,
    route = "",
    current,
    cleanup = () => {},
    epoch = 0,
    timer = 0,
    heroVisible = true,
    hold = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function theme(w) {
    document.body.classList.toggle("day", w.id === 5);
    document.body.style.setProperty("--ink", w.ink);
    document.body.style.setProperty("--accent", w.accent);
  }
  function teardown() {
    epoch++;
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
  function schedule() {
    clearTimeout(timer);
    if (route !== "home" || !heroVisible || hold || document.hidden) return;
    timer = setTimeout(
      () => {
        const focused = document.activeElement;
        const dock = app.querySelector(".scene-dock");
        const hovering =
          matchMedia("(hover:hover)").matches && dock?.matches(":hover");
        if (
          hovering ||
          (focused?.closest(".hero") &&
            focused.matches("a,button") &&
            !focused.matches(".hold"))
        )
          schedule();
        else change(1);
      },
      current.moving ? 19000 : 8500,
    );
  }
  function watch(w) {
    live(w);
    schedule();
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
    const next =
      works[
        (works.findIndex((w) => w.id === selected) + delta + works.length) %
          works.length
      ];
    if (next === current) return;
    const prev = current,
      hero = document.querySelector(".hero");
    teardown();
    selected = next.id;
    current = next;
    theme(next);
    updateHero(hero, prev, next);
    if (route === "home")
      history.replaceState(history.state, "", `#home/${next.id}`);
    document.title = "Dearscape｜" + next.title;
    watch(next);
  }
  function selectWork(id) {
    const at = works.findIndex((w) => w.id === id);
    if (at >= 0) change(at - works.findIndex((w) => w.id === selected));
  }
  function setHold(value) {
    hold = value;
    const button = app.querySelector(".hold");
    button.setAttribute("aria-label", hold ? "繼續輪播" : "暫停輪播");
    button.innerHTML = icon(hold ? "play" : "pause", 14);
    schedule();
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
      current = byId(selected);
      theme(current);
      document.body.classList.add("in-exhibition");
      app.innerHTML = deckMarkup(
        hero(current, works, hold),
        exhibitionGroups,
        logo,
      );
      deck = new Exhibition(
        app.firstElementChild,
        exhibitionGroups,
        memory,
        section,
        showSection,
      );
      showSection(section);
    } else {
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
      document.title = "Dearscape｜" + current.title;
      app.innerHTML =
        route === "view"
          ? presentation(current, new URLSearchParams(query))
          : sheet(current, route === "edit");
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
    const match = /^#mail\/(\d+)$/.exec(location.hash);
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
      const dest = app.querySelector(".still img");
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
        .querySelector(".still img")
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
      setHold(true);
      selectWork(Number(dot.dataset.scene));
      return;
    }
    const button = e.target.closest("[data-act]");
    if (button) {
      const act = button.dataset.act;
      if (act === "next" || act === "prev") {
        setHold(true);
        change(act === "next" ? 1 : -1);
      }
      if (act === "hold") setHold(!hold);
      if (act === "cancel") button.closest("dialog").close();
      if (act === "confirm") {
        button.closest("dialog").close();
        location.hash = recipientUrl(current, draft(current));
      }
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
  app.addEventListener("input", (e) => {
    if (e.target.form?.id !== "edit-form") return;
    const k = e.target.name;
    draft(current)[k] = e.target.value;
    const out = app.querySelector(`[data-out="${k}"]`);
    if (out) out.textContent = e.target.value;
  });
  app.addEventListener("submit", (e) => {
    if (e.target.id === "edit-form") {
      e.preventDefault();
      confirmDialog(app, current);
    }
  });
  window.addEventListener("keydown", (e) => {
    if (
      !["home", "index"].includes(route) ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.isComposing ||
      e.target.closest("input,textarea,select,[contenteditable]")
    )
      return;
    if (deck?.key(e)) return;
    if (heroVisible && /^[1-7]$/.test(e.key)) {
      e.preventDefault();
      location.hash = `mail/${e.key}`;
    }
    if (["ArrowRight", "ArrowLeft"].includes(e.key) && heroVisible) {
      e.preventDefault();
      setHold(true);
      change(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  window.addEventListener("hashchange", navigate);
  document.addEventListener("visibilitychange", schedule);
  render();
}
