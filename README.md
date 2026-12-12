# Dearscape

Dearscape 是可欣賞、編寫與寄送的 3D 賀卡網站。首頁展出七件作品，使用者也可在分類長廊選卡，在書桌完成卡面與信件。網站使用原生 JavaScript、Vite、Three.js 與預先渲染的海岸影片。

## 本機啟動

建議 Node.js 24、npm 與 Git，從專案根目錄執行：

```sh
npm ci
npm run dev
```

開啟 [首頁](http://127.0.0.1:5173/)、[旅行長廊](http://127.0.0.1:5173/#index/travel) 或 [生日賀卡書桌](http://127.0.0.1:5173/#edit/4)。未設定 Gmail 時可本機編輯、預覽並欣賞收件者畫面。配置寄送見 [郵件整合](docs/mail-integration.md)。

## 建置與驗收

```sh
npm run build
npm run preview
```

正式輸出在 `dist/`，本機預覽預設為 4173 埠。`npm run build:qa` 另在 `dist-qa/` 建立含郵件測試頁的版本。從乾淨 checkout 完整驗收可執行 `npm run test:candidate`。瀏覽器、Python 與作者 CLI 的環境條件見 [測試說明](docs/testing.md)。

## 專案導覽

1. [產品規格](docs/product-spec.md) 說明已實現的互動與限制。
2. [架構](docs/architecture.md) 說明入口、狀態所有權及模組依賴。
3. [作品契約](docs/artwork-contract.md) 與 [製作來源](docs/artwork-sources.md) 供新增或維護作品。
4. [開發](docs/development.md)、[測試](docs/testing.md) 和 [發布與還原](docs/release.md) 提供操作方式。
5. [歷史索引](archive/README.md) 提供舊原型的還原路徑。
