import winter from "./winter/work.js";
import fireworks from "./fireworks/work.js";
import lantern from "./lantern/work.js";
import candle from "./candle/work.js";
import coast from "./coast/work.js";
import camp from "./camp/work.js";
import suitcase from "./case/work.js";

export const featured = [
  winter,
  fireworks,
  lantern,
  candle,
  coast,
  camp,
  suitcase,
];
export const groups = [
  {
    label: "節日限定賀卡",
    en: "Festivities",
    items: [winter, fireworks, lantern],
  },
  { label: "生日與紀念", en: "Occasions", items: [candle] },
  { label: "旅行與出遊", en: "Voyages", items: [coast, camp, suitcase] },
];
