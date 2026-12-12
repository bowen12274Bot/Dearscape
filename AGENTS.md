# Dearscape 工作指引

1. 先讀 [產品規格](docs/product-spec.md)，確認目前已驗收的行為。
2. 讀 [架構](docs/architecture.md) 找到狀態擁有者。更動路由要保護返回位置、未知 ID、舊 mail 和 view 連結。更動 Reel 要保護待播首幀、完整放映、疊化後預載及晚到取消。
3. 作品改動先讀 [契約](docs/artwork-contract.md) 與 [來源](docs/artwork-sources.md)。保留穩定 ID、Poster、現有色票。製作 3D 時讀 [Three-Live 說明](tools/three-live/README.md) 與[作者技能](.agents/skills/three-live-authoring/SKILL.md)。作品自行釋放 renderer、動畫、監聽器及媒體來源。
4. 長廊保留前章直至目標封面可畫，測中途反向取消與 cover 像素。維護信件時遵守 [郵件邊界](docs/mail-integration.md)。
5. 依 [測試方法](docs/testing.md) 驗證改動。多位 Agent 可從同一提交建立獨立 worktree、各自 npm ci，測試指定含結尾斜線的 PREVIEW_URL。新增測試資料放 tests/fixtures/。
6. 交付清楚標明 SHA、通過／失敗、模擬／實測。合併、實寄與部署遵循使用者本輪授權。[歷史索引](archive/README.md) 用於追溯原稿。
