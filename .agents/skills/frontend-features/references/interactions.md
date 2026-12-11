# 常用互動：選需要的部分

## 分類／搜尋

資料陣列各項有穩定 id。篩選條件用 state，呈現結果由陣列 `.filter` 算出；空結果顯示具體提示。分類按鈕用 `button` 與 `aria-pressed`，不要只有顏色區分。更改條件不改原始資料。

## 詳情

少量資料可用原生 `<dialog>` 搭配 React ref 的 `showModal()`／`close()`。開啟時保留來源按鈕，關閉回到該按鈕；提供可見關閉按鈕、標題 `aria-labelledby`，支援 Escape。不要只做 hover 才能看的詳情。開啟前確認 dialog 未開啟，避免重複 showModal。

## 表單

用 `<form onSubmit>`、帶 label 的欄位，`required`、`type="email"` 等原生限制先完成。處理 submit 時 `preventDefault()`，去除文字前後空白，必填空白不可接受。錯誤就在欄位旁顯示，對應 `aria-describedby`。成功提示用 `role="status"`，清楚說明本機保存或模擬完成。用 React 輸出文字，不把使用者輸入交給 `dangerouslySetInnerHTML`。

## 紀錄管理

用 `crypto.randomUUID()` 產生 id，`map`／`filter`／展開陣列作不可變更新，React key 用 id。編輯表單用 id 找紀錄，不用目前陣列索引。不要因示例而新增刪除、排序或匯出；需求明確要求哪些操作才做哪些。

金額、日期、必填規則照需求處理。日期用 `YYYY-MM-DD` 保留本地日曆語意，避免以 UTC 轉換導致日期偏移；只在需求要求排序時排序。
