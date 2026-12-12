import { roomKeys } from "../features/gallery/config.js";

export function parseHash(hash) {
  const [path, query = ""] = hash.slice(1).split("?");
  const [name, id] = path.split("/");
  return { name: ["index", "mail", "edit", "view"].includes(name) ? name : "home", id, query };
}

export function sectionHash(section, home) {
  return section ? "#index/" + roomKeys[section - 1] : "#home/" + home;
}

export function createRouter(featured, groups, history) {
  const catalog = new Map([...featured, ...groups.flatMap(group => group.items)].map(work => [work.id, work]));
  let origin = null, lastRoom = 1;
  const byId = id => catalog.get(Number(id)) ?? featured[0];
  return {
    byId,
    sectionFor(name, id, previous) {
      if (name === "home") return 0;
      return roomKeys.indexOf(id) + 1 || (previous === "home" ? 1 : lastRoom);
    },
    showSection(section, home) {
      if (section) lastRoom = section;
      const hash = sectionHash(section, home);
      if (location.hash !== hash) history.replaceState(history.state, "", hash);
    },
    remember(position, id) {
      origin = history.state?.selectionOrigin ?? position ?? origin ?? { section: 0, home: byId(id).id };
      history.replaceState({ ...history.state, selectionOrigin: origin }, "");
      return sectionHash(origin.section, origin.home);
    },
    takeReturn(section) {
      const position = section && origin?.section === section ? origin : null;
      origin = null;
      return position;
    },
  };
}
