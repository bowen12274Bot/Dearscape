import poster from "./assets/poster.webp";
import cover from "./assets/cover.webp";
import wideFrame from "./assets/first-frame-wide.webp";
import portraitFrame from "./assets/first-frame-portrait.webp";

export default {
  id: 2,
  num: "02",
  key: "fireworks",
  stationery: {
    desk: "#302c3b",
    deskInk: "#f7eff4",
    paper: "#f3eced",
    ink: "#413642",
    field: "#514c59",
    fieldInk: "#f6f0f3",
    caption: "#ddc4aa",
    button: "#a996af",
    buttonInk: "#231c29",
    rule: "#b99c85",
  },
  title: "璀璨跨年夜",
  en: "After Midnight",
  occasion: "跨年",
  wish: "願新年的第一束光，照亮你期待的日子。",
  ink: "#30213d",
  accent: "#ffd79a",
  pigments: ["#292338", "#58485d", "#ac8bad", "#d4ac76"],
  moving: true,
  firstFrame: { wide: wideFrame, portrait: portraitFrame, portraitAspect: "9/10" },
  loadScene: () => import("./scene.js"),
  art: poster,
  cover,
};
