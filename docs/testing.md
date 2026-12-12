# 測試與驗收

建議 Node 24，依 lockfile 安裝。瀏覽器測試預設使用已安裝的 Chrome，可透過 BROWSER_CHANNEL 指定可用的 Playwright Chromium。Python 3 用於標準 MIME 解析（可設 PYTHON）。Three-Live 第一次執行需要下載符合平台的原生工具或已有其快取。硬體與軟體渲染能力會影響測試耗時。

## 完整候選

在獨立乾淨 checkout 執行 `npm ci`、`npm run test:candidate`。使用未設定 OAuth 的本機環境。runner 自行開啟 Vite、逐套執行、寫入 test-results/candidate/results.json 與各套日誌，每一套都對應同一 Git HEAD。任一失敗整體回報非零。測試輸出由 Git 忽略。

| 指令 | 驗證範圍 |
|---|---|
| build、build:qa、test:release | 正式 dist、QA dist-qa、單一發布入口、模組可達性、授權、本機子路徑與 QA 404 |
| test:contract | 七件真實模組與首幀、未播放離場、重複清理、收件頁快速卸載。延遲與失敗 fixture、模擬文件可見性及真實影片 pause／resume |
| test:routes | Back／Forward、長廊位置、數字鍵、舊 mail／view 與未知 ID；獨立的 new-work fixture 在書桌、分類與收件頁可用，精選仍為七件 |
| test:browser | 分別跑 test:gallery、test:scroll、test:hero、test:recipient。檢查桌面／觸控模擬、封面可繪製、反向取消、首幀相符、慢載交疊、資料缺欄、Emoji 與多行 |
| test:entrance、test:cycle | 入場與失敗重試、真實放映事件，完整自動經過七件回第一件 |
| test:pages | 實際建置檔在 /Dearscape/ 下播放六個 WebGL 與一個影片，核對字型、封面、書桌與收件深連結 |
| test:mail | MIME 解析、編輯與 PNG 相符，模擬 Google 授權、單次寄送、不確定結果與 QA 模板 |
| test:3d | Three-Live 浮標驗證、四格渲染、匯出 GLB、本機子路徑 Three.js 繪製 |
| test:visual | 兩種視窗實拍七件首屏、首鏡、書桌、三個長廊、自訂 PNG、郵件、收件與拆卡、海岸兩種方向。輸出 test-results/visual。可指定 VISUAL_ROOT 和 VISUAL_OUTPUT 用同一腳本比較其他 checkout |

以上命令皆以 `npm run` 呼叫。獨立執行 test:browser（及其子套件）、test:entrance 或 test:cycle 時先啟動開發伺服器，可設 PREVIEW_URL（含尾斜線）。test:release 使用現有 dist。真實帳戶、實體手機、跨裝置收信與公開部署見 [發布驗收](release.md)。
