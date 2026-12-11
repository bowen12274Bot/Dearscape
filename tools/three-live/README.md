# Three-Live 製作流程

專案使用 three-live 1.5.1 作為開發依賴。執行 `npm ci` 後可從根目錄呼叫鎖版 CLI。第一次執行時，官方啟動器會從 GitHub Releases 取得符合平台的原生程式並快取於使用者目錄。

```sh
npm run test:3d
npm run three-live -- validate tests/fixtures/three-live/buoy.js --json
npm run three-live -- render tests/fixtures/three-live/buoy.js --view=quad --grid --annotations -o test-results/three-live/quad.png
npm run three-live -- convert tests/fixtures/three-live/buoy.js -o test-results/three-live/buoy.glb
```

浮標是工具相容性試件。測試產生四視圖、GLB 及 Three.js 實拍；檔案在 `test-results/three-live/`。正式作品可以把製作原稿放在 `works/<key>/authoring/`，驗收過的 GLB 放在該件的 `assets/`，並由其場景模組明確引用。材質、光照及構圖以實際瀏覽器畫面為準。

## Orca 與 MCP

[專案 Codex 設定](../../.codex/config.toml) 登記 stdio MCP 伺服器 `three-live`。在此工作區執行 `npm ci` 並開啟信任專案的新 Codex 工作階段後，可檢查工具清單。其他支援 MCP 的 agent 可使用專案根目錄為工作目錄，以 `node node_modules/three-live/dist/three-live-cli.js mcp` 啟動。不同 worktree 各自解析鎖版依賴。

已驗證 MCP 握手、列出 10 個工具及 `three_live_validate` 呼叫。CLI 也可直接執行相同的場景檢查。官方作者技能及附帶參考文件存放在 [.agents/skills/three-live-authoring](../../.agents/skills/three-live-authoring/SKILL.md)，來源為 [google/three-live v1.5.1](https://github.com/google/three-live/tree/v1.5.1/skills/three-live-authoring)，含 Apache-2.0 授權。
