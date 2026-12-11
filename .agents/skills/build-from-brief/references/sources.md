# 來源與維護範圍

本技能群從 2026-10-11 課程原型包調整為個人網頁原型工作流（2026-10-22）。保留技能名稱與路徑以相容既有呼叫。

- frontend-design：保留上游內容與 Apache-2.0 授權，不修改。UPSTREAM.json 記錄取得的 commit、URL 與 SHA-256；不自動追蹤 main。個人整合規則位於 build-from-brief。
- build-from-brief、frontend-features、chart-ui 與 TypeScript helper：由原課程內容調整，不是其他 UI／圖表技能的移植。移除課程頁數、互動數、純前端與時間限制。
- starter 保留 React＋TypeScript＋Vite＋CSS、Lucide 與固定 lockfile。它是中性工程入口，不是視覺模板，不代表套件為最新或已通過正式上線審核。既有專案沿用原工具。
- 初始化腳本可從目標專案執行，不依賴技能放在專案內；只新增檔案，不安裝、連網、刪檔或修改 Git。

原始參考來源（按需查閱）：

- https://github.com/anthropics/skills/tree/main/skills/frontend-design
- https://react.dev/learn/choosing-the-state-structure
- https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage

來源 hash 對應保留的上游檔案；整合技能的本機修改不應宣稱為上游原版。
