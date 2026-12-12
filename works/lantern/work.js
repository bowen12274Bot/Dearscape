import poster from "./assets/poster.webp";
import cover from "./assets/cover.webp";
import wideFrame from "./assets/first-frame-wide.webp";
import portraitFrame from "./assets/first-frame-portrait.webp";

export default {
  id: 3,
  num: "03",
  key: "lantern",
  title: "萬家燈火",
  en: "Lantern Hours",
  occasion: "新春",
  wish: "把一盞燈留給你，願新的一年平安團圓。",
  ink: "#481d34",
  accent: "#ffc694",
  pigments: ["#3e292d", "#80534e", "#b79679", "#d0a077"],
  moving: true,
  firstFrame: { wide: wideFrame, portrait: portraitFrame, portraitAspect: "9/10" },
  loadScene: () => import("./scene.js"),
  art: poster,
  cover,
};
