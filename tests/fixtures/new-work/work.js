import poster from "../../../works/coast/assets/poster.webp";
import cover from "../../../works/coast/assets/cover.webp";

export default {
  id: 120, num: "T", key: "sample", title: "擴充試件", en: "Study", occasion: "測試", wish: "來自試件",
  art: poster, cover, ink: "#334455", accent: "#ddeeff", pigments: ["#334455","#556677","#778899","#aabbcc"],
  firstFrame: { wide: poster, portrait: cover, portraitAspect: "1/1" },
  moving: true, loadScene: () => import("./scene.js"),
};
