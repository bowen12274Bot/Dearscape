# 開發與作者交接

從 [專案入口](../README.md) 安裝。一般 Runtime 只需 repo 與 npm 鎖檔。多工作線使用各自的 Git worktree 及 node_modules，預覽用 `npm run dev -- --port 5174`。切換分支前用 `git status --short` 及 `git worktree list` 核對現況。新增作品先讀 [作品契約](artwork-contract.md)，既有作品的素材與原稿位置見 [來源索引](artwork-sources.md)。

Three-Live 工具版本由 lockfile 固定，製作與輸出命令見 [工具說明](../tools/three-live/README.md)。各作品可保留可重建的作者腳本，正式採用的檔案透過明確 import 進入場景。若製作工具還需要 Chrome、Python 或 FFmpeg，交接應記錄執行版本、原始輸入、輸出指令與成果 SHA。大檔與未確認授權的外部母檔由保管人管理。新增或更改發佈素材時附上來源、授權與畫面比較。

歷史版本包含必要相對路徑的還原方法，見 [歷史索引](../archive/README.md)。私人備份目前在同一台機器；異機副本由保管人決定。
