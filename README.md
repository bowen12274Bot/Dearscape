[![Dearscape — Send a little world. 冬夜列車穿越積雪的石拱橋](docs/showcase/banner.webp)](https://bowen12274bot.github.io/Dearscape/)

# Dearscape · Send a little world.

**寄出的不只是一張賀卡，而是一個小小的世界。**

Immersive Greetings & Postcards ｜ 沉浸式 3D 電子賀卡與旅行明信片

**[進入 Dearscape，欣賞七件作品](https://bowen12274bot.github.io/Dearscape/)**

## About Dearscape ｜ 作品理念

火車穿過冬夜的高架橋，帆船劃過海灣，蛋糕上的燭光等著被拆開。Dearscape 把這些風景做成可以寄出的賀卡。你可以挑一幅適合對方的風景，換上自己的圖片，在卡面留下幾句話，再用 Gmail 寄出。收件者打開信，先看到你排好的明信片，也能循著信內連結走進會動的風景。

## The Collection ｜ 七件作品

點選封面即可進入該作品的正式放映頁。

### 節日限定賀卡

<table>
<tr>
<td align="center"><a href="https://bowen12274bot.github.io/Dearscape/#home/1"><img src="works/winter/assets/cover.webp" width="210" alt="冬夜小鎮的直式封面"><br><strong>01　冬夜小鎮</strong></a><br><em>A Winter’s Tale</em></td>
<td align="center"><a href="https://bowen12274bot.github.io/Dearscape/#home/2"><img src="works/fireworks/assets/cover.webp" width="210" alt="璀璨跨年夜的直式封面"><br><strong>02　璀璨跨年夜</strong></a><br><em>After Midnight</em></td>
<td align="center"><a href="https://bowen12274bot.github.io/Dearscape/#home/3"><img src="works/lantern/assets/cover.webp" width="210" alt="萬家燈火的直式封面"><br><strong>03　萬家燈火</strong></a><br><em>Lantern Hours</em></td>
</tr>
</table>

### 生日與紀念

<table>
<tr>
<td align="center"><a href="https://bowen12274bot.github.io/Dearscape/#home/4"><img src="works/candle/assets/cover.webp" width="210" alt="為你點亮的燭光的直式封面"><br><strong>04　為你點亮的燭光</strong></a><br><em>A Wish for You</em></td>
<td>「為你留了一盞燭光，祝你生日快樂。」<br><br>收件者輕點緞帶，就能拆開這份生日祝福。</td>
</tr>
</table>

### 旅行與出遊

<table>
<tr>
<td align="center"><a href="https://bowen12274bot.github.io/Dearscape/#home/5"><img src="works/coast/assets/cover.webp" width="210" alt="來自海邊的問候的直式封面"><br><strong>05　來自海邊的問候</strong></a><br><em>Letters from the Sea</em></td>
<td align="center"><a href="https://bowen12274bot.github.io/Dearscape/#home/6"><img src="works/camp/assets/cover.webp" width="210" alt="山野星空的直式封面"><br><strong>06　山野星空</strong></a><br><em>Under the Stars</em></td>
<td align="center"><a href="https://bowen12274bot.github.io/Dearscape/#home/7"><img src="works/case/assets/cover.webp" width="210" alt="旅途的收藏的直式封面"><br><strong>07　旅途的收藏</strong></a><br><em>Things We Carry</em></td>
</tr>
</table>

## The Experience ｜ 從一幅風景到一封信

**看一場放映。** 作品就緒後點擊入場，七件風景依序完整播放。你也可以切換靜態模式，或往下走進長廊。封面居中時，周圍的霧色隨它改變；將滑鼠移到另一張封面，就能看見那件作品的色調。

| 海岸放映中的一刻 | 節日限定長廊 |
| --- | --- |
| ![海邊問候的帆船行經燈塔](docs/showcase/home.webp) | ![霧色環繞三張節日作品封面](docs/showcase/gallery.webp) |

**寫卡片，再寫信。** 點選封面進入書桌。直接點卡面換圖，選取文字調整位置、字型與大小，再決定是否保留底部落款。卡面定稿後填入收件地址與主旨，授權 Gmail、核對預覽，最後確認寄出。

| 生日賀卡書桌 | 網站內的寄送前預覽 |
| --- | --- |
| ![左側卡面與右側祝福編輯欄](docs/showcase/editor.webp) | ![定稿的生日明信片與寄送資訊，取自正式郵件預覽介面](docs/showcase/mail-preview.webp) |

**收到一個小世界。** 靜態郵件保留你選擇的圖片與文字排版。收件者點開專屬連結，即可在原作的動態場景中讀到稱呼、祝福與署名，無須登入 Google。

[![收件者拆開緞帶後，畫面顯示祝福與點亮的生日蠟燭](docs/showcase/recipient.webp)](https://bowen12274bot.github.io/Dearscape/#view/4)

## Features ｜ 主要功能

- **欣賞與選卡**　六件即時 Three.js／WebGL 作品與一件預渲染海岸影片，共用首頁放映、靜態備援與分類循環長廊。桌面可用數字鍵 1～7 直接選卡，手機以滑動切換章節與作品。
- **個人化卡面**　上傳圖片、撰寫祝福、移動文字、調整字型與落款。Canvas 將畫面繪成一張 PNG，保留寄件者的構圖。
- **寄送與分享**　Google Identity Services 透過 OAuth 2.0 取得短期寄信授權。Gmail API 寄出含純文字、HTML、CID 內嵌卡圖與動態展示網址的郵件。

寄信受 Google OAuth 受眾設定限制；Testing 模式僅開放已列入名單的寄件帳號。欣賞作品與編輯卡面可直接使用。動態網址含祝福文字，持有連結的人皆可閱讀。[郵件與授權說明](docs/mail-integration.md)

## Technology & Architecture ｜ 技術與架構

Dearscape 使用原生 JavaScript、Vite 與 GitHub Pages。場景放映、Canvas 卡面繪製與 MIME 郵件封裝均在瀏覽器內完成，無需自建後端。

```text
Application ── Router                     解析網址、記住選卡位置
    ├── Reel ───────────── Works           預備首幀、播放、疊化、離場清理
    ├── Gallery ────────── Works           分類、直式封面、聚焦與環境色
    └── Correspondence                    兩步驟書桌與 Canvas 卡面
         ├── Mail ──────── Recipient Link  定稿、建立分享網址、封裝與寄送
         └── Recipient Link + Works       收件資料與獨立場景展示
```

七件作品各自持有鏡頭、素材與資源清理邏輯。首頁透過同一份播放契約銜接即時場景與影片，當前作品放映時預載下一件。[系統架構](docs/architecture.md) · [作品契約](docs/artwork-contract.md)

## Engineering Quality ｜ 工程驗收

正式版本 `ffc67f0` 在乾淨 checkout 完成建置並通過 13 項候選版工程驗收，包含從第一件播到第七件再返回第一件的完整循環。Playwright 視覺回歸共比較 64 組畫面，其中 61 組逐像素相同。Production 與 QA 分開建置，正式 Pages 通過發布檢查，並保有穩定標籤與可回復版本。[測試方法](docs/testing.md) · [正式發布紀錄](https://github.com/bowen12274Bot/Dearscape/actions/runs/49076852948)

專案持有人已確認 Gmail 真實寄送成功。七件作品的自動化郵件流程另以模擬授權與提交驗證，實寄紀錄的涵蓋範圍不代表所有郵件客戶端或手機裝置。

## Getting Started ｜ 本機開發

需要 Node.js 22.12 以上，建議使用已驗證的 Node.js 24。於專案根目錄執行以下指令即可啟動開發伺服器。

```sh
npm ci
npm run dev
```

開啟 [本機首頁](http://127.0.0.1:5173/)。未配置 OAuth 時，仍可編輯卡面並檢查郵件預覽。

正式建置輸出至 `dist/`。結束開發伺服器後可執行以下指令，開啟 [正式建置的本機預覽](http://127.0.0.1:4173/)。

```sh
npm run build
npm run preview
```

## Documentation ｜ 工程文件

| 想了解的事 | 入口 |
| --- | --- |
| 現行互動與使用限制 | [產品規格](docs/product-spec.md) |
| 模組分工與作品製作 | [系統架構](docs/architecture.md) · [作品契約](docs/artwork-contract.md) · [作品來源](docs/artwork-sources.md) |
| 開始協作與驗收 | [開發指南](docs/development.md) · [測試與驗收](docs/testing.md) · [Agent 工作指引](AGENTS.md) |
| 授權寄信與上線維護 | [郵件整合](docs/mail-integration.md) · [發布與還原](docs/release.md) |

## Project Background ｜ 專案背景

Dearscape 起於程式設計課程作業，後來發展為完整的創意 Web 作品。網站、插畫、七件獨立場景與郵件整合由多位 Agent 分工製作，透過 Git 工作樹、共用作品契約與整合驗收，將不同媒介帶進同一場展覽。

## License ｜ 素材與授權

Three.js 與芫荽字型各有其授權條款。部分美術母檔及逐件素材的授權仍待確認，專案尚未提供涵蓋全部程式與美術的統一授權。[Three.js MIT](public/licenses/three-MIT.txt) · [芫荽 OFL](public/licenses/Iansui-OFL.txt) · [逐件作品來源](docs/artwork-sources.md)
