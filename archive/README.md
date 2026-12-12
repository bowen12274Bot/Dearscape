# 歷史版本索引

原始路徑與完整相依目錄可在 `stable/pages-79e4363`（79e4363afe5758b1ee7d298eceda7a75cd523724）取得。Stage 2 工作底稿另有本機標籤 `baseline/consolidation-stage-2`。若要比較原型，在另一目錄取出完整版本：

```sh
git worktree add --detach ../Dearscape-history stable/pages-79e4363
python -m http.server 4178 --bind 127.0.0.1 --directory ../Dearscape-history
```

| 歷史路徑 | 內容與讀法 |
|---|---|
| docs/briefs/phase-0-v2/ | 需求、否決案例與圖片索引。先讀 decision register，再對照 references |
| docs/decisions/phase-0.2.md | 長廊與霧色探索。固定聚焦、眼睛入口已被中央／Hover 聚焦及直達編輯取代 |
| docs/reviews/phase-0/、phase-0.2/ | 歷史畫面、互動驗收與展示。保留同層素材與引用 |
| docs/reviews/PHASE-0.2.md、TESTING.md、phase-0-notes.md | 搭配上一列的原始歷史驗收報告，記錄早期固定聚焦、播放控制及舊快捷鍵行為 |
| docs/reviews/writing-desk/ | 在上列伺服器開啟 /docs/reviews/writing-desk/。同一 checkout 的 works/coast/assets/ 提供相對路徑的 poster.webp 及 first-frame-wide.webp |
| archive/before-phase-0.2.zip | 更早原型封存，解壓後從 phase-0/index.html 進入 |
| phase-0.2-baseline 舊 tag | 完整原型與字型試映。原型在 prototypes/phase-0/ |
| src/scenes/scenic-plate.js | 早期場景備援工廠。僅舊版分支需要，以上穩定版可取回 |

私人 Stage 0 備份包含部署 artifact、all-refs.bundle、兩個未提交工作樹與校驗清單，保管人可依備份根目錄 RESTORE.md 復原。此索引只記來源，不分發私人備份。現行需求見 [產品規格](../docs/product-spec.md)。
