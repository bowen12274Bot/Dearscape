import poster from "./assets/poster.webp";
import cover from "./assets/cover.webp";
import wideFrame from "./assets/first-frame-wide.webp";
import portraitFrame from "./assets/first-frame-portrait.webp";

export default {
  id: 4,
  num: "04",
  key: "candle",
  title: "為你點亮的燭光",
  en: "A Wish for You",
  occasion: "生日",
  wish: "為你留了一盞燭光，祝你生日快樂。",
  ink: "#59364e",
  accent: "#ffd9b7",
  pigments: ["#452d39", "#815264", "#c6a0a1", "#e2c0ad"],
  moving: true,
  firstFrame: { wide: wideFrame, portrait: portraitFrame, portraitAspect: "1/1" },
  loadScene: () => import("./scene.js"),
  art: poster,
  cover,
};
