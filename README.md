# Dearscape

靜態 3D 賀卡網站。首頁七件精選皆可放映。冬夜、跨年煙火、萬家燈火、生日燭光、山野星空與旅行箱鐵路由 Three.js 即時繪製。海岸播放從 3D 場景輸出的橫式或直式影片。展覽封面與郵件各自使用作品目錄提供的素材。

## 本機預覽

使用 Node.js 22.12 以上，建議 Node.js 24。從專案根目錄執行：

```sh
npm ci
npm run dev
```

[首頁](http://127.0.0.1:5173/) · [海岸動態場景](http://127.0.0.1:5173/#home/5) · [五件測試長廊](http://127.0.0.1:5173/tests/fixtures/gallery.html?galleryTest=5#index/festivals) · [四章實拍](http://127.0.0.1:5173/docs/reviews/phase-0.2/)

## 開發位置

首頁依瀏覽器記住的模式入場。靜態圖片直接顯示。3D 放映會先準備第一鏡，點擊或按 Enter 後從頭播放。入場前的右上角圖片圖示只在這次略過放映。首次造訪預設為 3D，裝置偏好減少動態效果時則預設為靜態圖片。冬夜小鎮共四鏡、26 秒，[璀璨跨年夜](http://127.0.0.1:5173/#home/2) 共三鏡、21 秒，[萬家燈火](http://127.0.0.1:5173/#home/3) 共三鏡、18 秒，[為你點亮的燭光](http://127.0.0.1:5173/#home/4) 的拆卡演出為 7 秒，海岸影片共四鏡、18 秒。作品從第 0 秒放映，完整播完才自動換至下一件。離開分頁會暫停播放。右上角可切換 3D 與靜態圖片，選擇保存在目前瀏覽器。直接開啟郵件或分類網址可直接瀏覽該頁。

[山野星空](http://127.0.0.1:5173/#home/6) 共四鏡、18 秒，第三鏡從火圈拉遠至銀河與流星。[旅途的收藏](http://127.0.0.1:5173/#home/7) 共五鏡、27 秒。箱中列車繞行一圈，回站後鏡頭停留在打開的旅行箱，接回首頁第一件作品。

| 位置 | 用途 |
|---|---|
| `works/<key>/` | 作品 ID、標題、祝福、色票、封面、橫圖及可選場景入口。精選排列和分類集中在 `works/catalog.js`。 |
| `src/features/` | 首頁放映、分類長廊、靜態郵件與收件者畫面。 |
| `src/app/`、`src/scenes/` | 頁面狀態與網址、共用畫面標記、Three.js 場景的掛載及釋放。 |
| `src/assets/fonts/`、`public/licenses/` | B1.1 直立題字與發布時附帶的第三方授權。 |
| `tools/three-live/`、`tests/` | 3D 製作工具驗證、測試試件、網站與實際畫面回歸。 |
| `docs/`、`archive/` | 需求工作包、決策、歷史畫面及完整舊版的還原方式。 |

## 測試與發布

| 指令 | 內容 |
|---|---|
| `npm run test:browser` | 保持本機開發伺服器運行，執行桌面、手機觸控、無限循環及封面延遲回歸。 |
| `npm run test:entrance` | 在本機開發伺服器實測等待入場、完整四鏡播放、模型載入失敗、重試及靜態模式。 |
| `npm run test:3d` | Three-Live 檢查浮標、渲染四視圖、匯出 GLB，再於暫時的子路徑網站用 Three.js 實際繪製。 |
| `npm run test:pages` | 建置正式網站並在 `/Dearscape/` 下驗證場景、封面、字體、編輯及收件者網址。 |
| `npm run test:mail` | 測試 MIME、七件作品的編輯與預覽，以及模擬授權、提交和結果不明的處理。 |
| `npm run build`、`npm run preview` | 產生 `dist/`，在 4173 埠預覽建置結果。 |
| `npm run build:qa` | 建立 `dist-qa/`，含獨立郵件測試頁與收件者入口。 |
| `npm run test:release` | 檢查現有 `dist/` 的發布檔、授權及本機 Pages 子路徑。 |

瀏覽器回歸可分別執行 `npm run test:gallery`、`npm run test:scroll`、`npm run test:hero`、`npm run test:recipient`。
在開發伺服器執行 `npm run test:cycle` 可額外驗證七件連續播放一整輪並回到冬夜。

測試預設使用已安裝的 Chrome。截圖、模型和測試報告在 `test-results/`。Pages 工作流程由使用者手動執行。Vite 採相對資產路徑與 hash 路由。

七件作品共用兩步驟書桌。先在卡面換圖、移動文字及調整字型，再填收件地址與郵件主旨。主旨預填「Dearscape｜作品名」，可以修改。建置時提供 `VITE_GOOGLE_CLIENT_ID` 和 `VITE_PUBLIC_SITE_URL` 後，可在信件步驟授權 Gmail，看過寄送預覽再確認寄出。未配置時可預覽完整卡面與個人化收件者畫面。[體驗生日賀卡](http://127.0.0.1:5173/#edit/4) · [郵件設定與驗證](docs/mail-integration.md)

[3D 製作說明](tools/three-live/README.md) · [設計決策](docs/decisions/phase-0.2.md) · [歷史原型還原](archive/README.md)
