# 作品公開契約

在 `works/<key>/work.js` 使用穩定的數字 id 與 key。提供 num、title、en、occasion、wish、ink、accent、pigments、橫向 art、直式 cover、可選的書桌 stationery（燭光使用書桌預設色）。提供動態作品時設定 moving、firstFrame 的 wide／portrait／portraitAspect，以及顯式動態 import 的 loadScene。從作品目錄顯式引用資產，讓 Vite 處理 Pages 子路徑。於 catalog 的分類登記作品。首頁另維護固定七件及其快捷鍵。替換作品資產時保持 ID 與 URL，重新驗證兩種方向的首鏡、封面和書桌。

| 呼叫者 | 契約與所有權 |
|---|---|
| 首頁 FilmSlot | await work.loadScene() 後呼叫 prepareScene(host, work, {signal, onShotChange, onEnded, onUnavailable})。就緒時首幀可展示並停在開頭，回傳 start()、dispose()、hasEnding。開始後有結尾的作品應通知 onEnded。 |
| 收件展示 | mountScene(host, work) 同步回傳清理函式，內部可非同步啟動。減少動態效果或解碼失敗可保留 poster。燭光負責拆卡互動，海岸依視窗方向選片。 |
| 作品 | 自己處理準備中取消、前背景、監聽器、畫格、模型、GPU 物件或影片來源。離場清理可重入。FilmSlot 負責自己的 host、逾時與晚到的結果。 |
| 作者工具 | 個別作品可以提供截圖、鏡頭控制、材質工具。正式書桌從共用 Canvas 輸出。 |

測試以可觀察的 DOM、事件及媒體狀態確認生命週期。GPU 實際回收時間需另外量測。
