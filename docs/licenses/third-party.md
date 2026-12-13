# 第三方資源與待確認項目

本清單說明 Dearscape 使用哪些外部資源，以及在哪裡查閱它們的條款。正式網站隨附的授權聲明保存在 `public/licenses/`。本專案的非商業條件不會縮減第三方原授權已給予的權利。[Dearscape 授權入口](../../LICENSE.md)

## 正式網站

| 資源 | 用途與授權來源 |
| --- | --- |
| Three.js 0.180.0 | 即時場景、模型載入與繪製。Three.js 作者以 MIT 授權，散布時保留原聲明。[隨站發布的 MIT 全文](../../public/licenses/three-MIT.txt) |
| 芫荽（Iansui） | 作品文字使用的字型衍生檔 `src/assets/fonts/B1-upright.woff`。字型軟體適用 SIL Open Font License 1.1，包含 The Iansui Project Authors 的著作權聲明。[隨站發布的 OFL 全文](../../public/licenses/Iansui-OFL.txt) |
| 系統字型 | Palatino Linotype、Georgia、微軟正黑體等由裝置提供。展示圖中的排字不授予字型檔的散布權。[網站字型設定](../../src/styles/base.css) |
| Google Identity Services 與 Gmail API | 網站使用 Google 提供的身分授權與寄信服務。Google 的服務、名稱與標誌依其自身條款使用。[Google APIs Terms of Service](https://developers.google.com/terms) |

## 開發與製作工具

| 資源 | 用途與授權來源 |
| --- | --- |
| Vite 8.4.2、Playwright 1.66.0、Three-Live 1.5.1 | 建置、瀏覽器驗收與作品製作。三個套件分別標示 MIT、Apache-2.0、Apache-2.0；其附帶元件保留各自聲明。確切相依版本見 [package-lock.json](../../package-lock.json)。 |
| frontend-design、three-live-authoring | 兩個隨庫開發 Skill 各自附 Apache License 2.0。[frontend-design 聲明](../../.agents/skills/frontend-design/LICENSE.txt) · [上游來源](../../.agents/skills/frontend-design/UPSTREAM.json) · [three-live-authoring 聲明](../../.agents/skills/three-live-authoring/LICENSE) |
| 課程原型工具及 starter | build-from-brief、frontend-features、chart-ui 中源自課程的內容，其再授權權限**待確認**。starter 使用的 React、Lucide、TypeScript 等套件依各自條款。[來源紀錄](../../.agents/skills/build-from-brief/references/sources.md) · [starter 相依版本](../../.agents/skills/build-from-brief/assets/starter/package-lock.json) |
| 海岸影片的製作工具 | 原製作流程使用 FFmpeg／libx264。工具與編碼器的條款依實際版本及建置組態核對。成片中的美術權利另依素材來源判斷。[海岸製作紀錄](../artwork-sources.md) |

## 素材權利待確認

七件作品的封面、主圖、首鏡、貼圖、模型及成片已有逐件來源索引，但部分外部可編輯插畫與字型母檔、素材作者及再授權證明仍待補齊。凡具體素材含有權利未釐清的第三方部分，該部分標記為**待確認**。展示圖、動畫截圖及影片中如包含這些素材，也沿用相同界線。已具獨立授權的字型檔，依上表所列 OFL 使用。[七件作品的成品與來源索引](../artwork-sources.md)
