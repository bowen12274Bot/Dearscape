# 發布與還原

正式站以 GitHub Pages 的 /Dearscape/ 子路徑提供服務。Git 屬性固定 HTML、raw GLSL、favicon 與隨附文字授權的 LF，以便控制 Windows 與 Linux 之間的輸出位元組。Vite base 為 ./，深連結保留在 hash。Production 命令 npm run build 產生 dist/。獨立郵件實驗室在 npm run build:qa 的 dist-qa/，僅供本機驗證。

1. 在獨立 checkout 記錄候選 SHA，按 [測試手冊](testing.md) 驗收，人工操作首頁、長廊、書桌、郵件與收件頁。核對正式與 QA 資產清單，保存 SHA、套件環境、發佈 artifact 與校驗值。
2. 經批准後再核對遠端 main。若仍為候選祖先，可 fast-forward 至已測 SHA；若已有更新，先另建整合候選並重跑，不覆寫他人成果。推送及觸發手動 workflow 由發布授權決定。
3. 以站方既有 VITE_GOOGLE_CLIENT_ID 與 VITE_PUBLIC_SITE_URL 建置。手動 Pages workflow 先 npm ci、build、test:release，再上傳 dist。核對 Actions 成功、部署 SHA、專案首頁與 #view、資產及授權。公開 /Dearscape/mail-test/ 應回 404。
4. 持有人授權後以真實 Gmail 帳號實寄、從另一部裝置開啟信內連結並驗收手機真機。保存遮蔽個人資訊的收件結果。
5. 如需回復，以記錄的穩定 SHA 或封存 artifact 經批准重新發布。需要保留 main 歷史時用回復提交並重新驗收。避免強制推送。核對部署紀錄、首頁七件、收件網址與實際公開資產。Stage 0 的穩定 SHA 為 79e4363afe5758b1ee7d298eceda7a75cd523724，原發布包另有 SHA-256 與本機還原手冊。
