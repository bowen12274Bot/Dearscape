import poster from "./assets/poster.webp";
import cover from "./assets/cover.webp";
import wideFrame from "./assets/first-frame-wide.webp";
import portraitFrame from "./assets/first-frame-portrait.webp";

export default {
  id: 5,
  num: "05",
  key: "coast",
  stationery: {
    desk: "#e3eae7",
    deskInk: "#243e45",
    paper: "#fcfaf2",
    ink: "#31474b",
    field: "#eff3f0",
    fieldInk: "#2b4248",
    caption: "#496364",
    button: "#416669",
    buttonInk: "#fbfaf2",
    rule: "#96ada9",
  },
  title: "來自海邊的問候",
  en: "Letters from the Sea",
  occasion: "海島旅行",
  wish: "把今天的海風寄給你，願你的日子也有晴天。",
  ink: "#d3eee0",
  accent: "#155655",
  pigments: ["#23454b", "#507a7b", "#9dbeb3", "#e7cc9e"],
  moving: true,
  firstFrame: { wide: wideFrame, portrait: portraitFrame, portraitAspect: "1/1" },
  loadScene: () => import("./film.js"),
  art: poster,
  cover,
};
