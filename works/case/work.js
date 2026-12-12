import poster from "./assets/poster.webp";
import cover from "./assets/cover.webp";
import wideFrame from "./assets/first-frame-wide.webp";
import portraitFrame from "./assets/first-frame-portrait.webp";

export default {
  id: 7,
  num: "07",
  key: "case",
  stationery: {
    desk: "#dad8cb",
    deskInk: "#383b31",
    paper: "#f7efdc",
    ink: "#494234",
    field: "#e7e7dd",
    fieldInk: "#3b3d34",
    caption: "#625844",
    button: "#586351",
    buttonInk: "#faf6e9",
    rule: "#a79978",
  },
  title: "旅途的收藏",
  en: "Things We Carry",
  occasion: "旅行紀念",
  wish: "一路收下的風景裡，總有一幕想和你分享。",
  ink: "#384c50",
  accent: "#ffdda8",
  pigments: ["#303e39", "#626e61", "#aeb39b", "#c3a987"],
  moving: true,
  firstFrame: {
    wide: wideFrame,
    portrait: portraitFrame,
    portraitAspect: "19/20",
  },
  loadScene: () => import("./scene.js"),
  art: poster,
  cover,
};
