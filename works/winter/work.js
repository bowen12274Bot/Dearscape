import poster from "./assets/poster.webp";
import cover from "./assets/cover.webp";
import wideFrame from "./assets/first-frame-wide.webp";
import portraitFrame from "./assets/first-frame-portrait.webp";

export default {
  id: 1,
  num: "01",
  key: "winter",
  stationery: {
    desk: "#404957",
    deskInk: "#fcf6ec",
    paper: "#f7f3ec",
    ink: "#343b46",
    field: "#505c6c",
    fieldInk: "#faf8f2",
    caption: "#ead5bd",
    button: "#cfbaa2",
    buttonInk: "#302d2b",
    rule: "#a39183",
  },
  title: "冬夜小鎮",
  en: "A Winter’s Tale",
  occasion: "聖誕",
  wish: "願這座小鎮的燈火，陪你度過溫暖的冬夜。",
  ink: "#17223d",
  accent: "#f5be98",
  pigments: ["#263245", "#485571", "#b0b9cd", "#b68c7a"],
  moving: true,
  firstFrame: { wide: wideFrame, portrait: portraitFrame, portraitAspect: "17/20" },
  loadScene: () => import("./scene.js"),
  art: poster,
  cover,
};
