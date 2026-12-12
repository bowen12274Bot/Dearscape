import { featured as works } from "../../works/catalog.js";
import { Exhibition, deckMarkup } from "../features/gallery/deck.js";
import { createRouter, parseHash } from "./router.js";
import { draft } from "../features/correspondence/drafts.js";
import { hero } from "../features/home/hero.js";
import { createReel } from "../features/home/reel.js";
import {
  sheet,
  fitEditor,
  presentation,
  mountRecipient,
} from "../features/correspondence/letter.js";
import { mountDesk, mountFace } from "../features/correspondence/writing-desk.js";
import { logo } from "./markup.js";

export function start(exhibitionGroups) {
  const router = createRouter(works, exhibitionGroups, history);
  const memory = exhibitionGroups.map(() => ({ start: 0 }));
  let deck = null;

  const app = document.querySelector("#app");
  const { byId } = router;
  let route = "", current;
  let closePage = () => {};
  const reel = createReel(works, work => {
    theme(work);
    router.showSection(0, work.id);
    document.title = "Dearscape｜" + work.title;
  });
  function theme(w) {
    document.body.classList.toggle("day", w.id === 5);
    document.body.style.setProperty("--ink", w.ink);
    document.body.style.setProperty("--accent", w.accent);
  }
  function showSection(index) {
    reel.leave();
    route = index === 0 ? "home" : "index";
    if (index === 0) reel.enter(app.querySelector(".hero"));
    router.showSection(index, reel.current.id);
    document.title = "Dearscape｜" + (index === 0 ? reel.current.title : exhibitionGroups[index - 1].label);
  }
  function render() {
    const { name: next, id, query } = parseHash(location.hash);
    const previous = route;
    if (next === "home" || next === "index") {
      const section = router.sectionFor(next, id, previous);
      if (deck) {
        deck.set(section);
        if (!section && id && works.some((w) => w.id === Number(id)))
          reel.select(Number(id));
        return;
      }
      closePage();
      closePage = () => {};
      route = next;
      if (next === "home" && works.some((w) => w.id === Number(id)))
        reel.select(Number(id));
      const origin = router.takeReturn(section);
      const returnWork = origin ? current?.id : null;
      if (origin) memory[section - 1].start = origin.start;
      theme(reel.current);
      document.body.classList.add("in-exhibition");
      app.innerHTML = deckMarkup(
        hero(reel.current, works),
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
      const returnHash = next === "view" ? null : router.remember(deck && {
        section: deck.section, start: deck.rail?.memory.start ?? 0, home: reel.current.id,
      }, id);
      if (deck) {
        deck.destroy();
        deck = null;
      }
      reel.leave();
      closePage();
      closePage = () => {};
      route = next;
      document.body.classList.remove("in-exhibition");
      current = byId(Number(id));
      theme(current);
      document.title = route === "view" ? "Dearscape｜給你的賀卡" : "Dearscape｜" + current.title;
      app.innerHTML =
        route === "view"
          ? presentation(current, new URLSearchParams(query))
          : sheet(current, route === "edit", returnHash);
      if (route === "edit") {
        const closeDesk = mountDesk(app.querySelector(".writing-desk"),current,draft(current));
        const stopFit = fitEditor(app.querySelector(".workspace"));
        closePage = () => { closeDesk(); stopFit(); };
      } else if (route === "mail") mountFace(app.querySelector(".card-face"),current,draft(current));
      scrollTo({ top: 0, behavior: "instant" });
      if (route === "view") closePage = mountRecipient(app.querySelector(".stage"), current);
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
      reel.select(Number(dot.dataset.scene));
      return;
    }
    const button = e.target.closest("[data-act]");
    if (button) {
      const act = button.dataset.act;
      if (act === "next" || act === "prev") {
        reel.change(act === "next" ? 1 : -1);
      }
      if (act === "display") reel.toggleMode();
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
      reel.awaitingEntry || !["home", "index"].includes(route) ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.isComposing ||
      e.target.closest("input,textarea,select,[contenteditable]")
    )
      return;
    if (route === "home" && ["ArrowRight", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      reel.change(e.key === "ArrowRight" ? 1 : -1);
      return;
    }
    if (deck?.key(e)) return;
    if (route === "home" && /^[1-7]$/.test(e.key)) {
      e.preventDefault();
      location.hash = `edit/${e.key}`;
    }
  });
  window.addEventListener("hashchange", navigate);
  render();
}
