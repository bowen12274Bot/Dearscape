# 架構與狀態所有權

```text
index.html → src/main.js → start(groups)
  ├─ router → parseHash / sectionHash / history.state.selectionOrigin
  ├─ home/reel → entrance、hero＋dissolve、FilmSlot → work.loadScene()
  ├─ gallery/deck → rail → fog
  ├─ correspondence/letter → drafts、recipient-link、editor-markup
  │                         → 收件場景 mountScene
  └─ writing-desk → card-face、mail/review → postcard、delivery → oauth / mime / gmail
                                             postcard → recipient-link
works/catalog → 各 work → 專屬 scene 或 coast/film → 素材與模型
```

| 模組 | 擁有的狀態與邊界 |
|---|---|
| app/start | 組裝作品分類，切換頁面，持有目前 deck、長廊位置記憶及頁面的關閉函式，分派按鍵與 View Transition。向 Reel 發出入場、離場、選片指令，接收作品變更更新主題與網址。 |
| app/router | 解析 hash、解析作品與分類、建立章節網址。將開卡來源寫入該筆瀏覽記錄，回到分類時傳回一次位置資料。只接收位置快照。 |
| home/reel | 擁有正在選取的精選、入場狀態、模式、排程、當期／候播資源、非同步世代與疊化生命週期。離開首屏撤銷候播、計時器與監聽器。下一件開始疊化後，要等舊層釋放才準備再下一件。 |
| home/film-slot、hero、entrance | Slot 管理載入逾時、AbortSignal、就緒／失敗與 host。hero 管理仍可見的舊畫面及其釋放，entrance 管理入場對話框及模式偏好。 |
| gallery | Deck 控制章節、方向與轉場取消。Rail 維護循環、可見作品及 Hover，Fog 接收聚焦作品。 |
| correspondence | drafts 依 ID 持有分頁記憶體草稿；recipient-link 為純資料函式。letter 產生頁面與收件掛載清理；writing-desk 維護兩步驟、選取與上傳圖片。card-face 共用繪製可列印的 Canvas。 |
| mail | review 凍結預覽內容，postcard 供正式靜態模板與分享連結。delivery 控制單次提交；oauth、mime、gmail 各自處理授權、封裝及傳輸。 |
| works | 各作品持有其鏡頭、材質、影片／WebGL 和清理。首頁精選與分類在 catalog 分開登記。四件作品內的 card.js 用於場景或作者截圖，與正式卡面輸出有不同構圖。 |

site.css 按順序引入長廊、全站基礎、書桌紙面、郵件、收件頁、共用響應式覆寫、精選標題與控制。入口模組仍按原本時機載入入場 CSS、互動書桌 CSS 與燭光 CSS。共用斷點保留在 styles/responsive.css。改樣式需核對窄版、低高度與長文。

Production 只從 index.html 建置。QA 另外載入 mail-test/index.html 與燈火專用模板。tests/fixtures 的入口可在本機開發時載入，正式產物禁止包含這些模組。
