import poster from "./assets/poster.webp";
import cover from "./assets/cover.webp";
import wideFrame from "./assets/first-frame-wide.webp";
import portraitFrame from "./assets/first-frame-portrait.webp";

export default {
  id: 6,
  num: "06",
  key: "camp",
  stationery: {
    desk: "#17232f",
    deskInk: "#edf2f4",
    paper: "#304354",
    ink: "#f0f2eb",
    field: "#aab8bd",
    fieldInk: "#23333c",
    caption: "#dcc1a7",
    button: "#bda188",
    buttonInk: "#292925",
    rule: "#ab917b",
  },
  title: "山野星空",
  en: "Under the Stars",
  occasion: "山野旅行",
  wish: "山裡的星星很亮，想分一點安靜給你。",
  ink: "#273446",
  accent: "#efd0a1",
  pigments: ["#1d2b41", "#404e69", "#949db8", "#b2886a"],
  moving: true,
  firstFrame: { wide: wideFrame, portrait: portraitFrame, portraitAspect: "1/1" },
  loadScene: () => import("./scene.js"),
  art: poster,
  cover,
};
