# Dearscape 工作指引

- 網站入口為 `index.html` 與 `src/main.js`。本機啟動、測試及 Pages 操作見 [README](README.md)。
- 擴充一件作品時，在 `works/<key>/` 維護它的素材與作品資料，沿用已有的 ID。首頁的精選順序和分類收錄由 `works/catalog.js` 管理。
- 3D 製作先讀 [Three-Live 操作說明](tools/three-live/README.md) 與 [作者技能](.agents/skills/three-live-authoring/SKILL.md)。每件作品可在自己的 `authoring/` 保留原稿，在 `assets/` 放入確定要展示的輸出。網站以明確的 import 載入發布素材。
- 三維場景掛載後回傳清理函式，離場時釋放渲染迴圈與 WebGL 資源。保留 poster 備援。
- 修改長廊時保留前一章直到目標封面可繪製，並核對中途反向取消。瀏覽器測試中的 `check-scroll.cjs` 會比對實際封面像素。
- 多 agent 分工可從同一提交建立獨立 Git worktree。每個 worktree 安裝自己的依賴，預覽可用 `npm run dev -- --port 5174`。測試其他埠時設定 `PREVIEW_URL` 為該預覽根網址（含結尾斜線）。
