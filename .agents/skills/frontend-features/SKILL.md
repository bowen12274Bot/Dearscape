---
name: frontend-features
description: 實作網頁原型的互動、多頁流程、表單、清單、狀態、本機保存與資料串接。用於需求包含操作或資料行為時，沿用既有專案技術。
---

# 讓原型流程可操作

確認操作起點、預期結果、資料模式與必要例外狀態，再完成流程。沿用既有 UI 與技術；React 範例不是換框架的理由。

## 按需參考

- 篩選／詳情／表單／清單：讀 [references/interactions.md](references/interactions.md)。
- 重整後保留：讀 [references/local-data.md](references/local-data.md)，可複製 assets/useLocalRecords.ts 並提供資料 validator。它只適用小型瀏覽器端陣列；非同步、跨裝置或 SSR 需求選用適合方案。
- 金額／分類合計：讀 [references/calculations.md](references/calculations.md)，按需求調整 assets/money.ts。
- 圖表使用 [chart-ui](../chart-ui/SKILL.md)，不需要就不載入。

## 流程與狀態

- UI state 與領域資料分開。篩選結果、總計從原始資料推導，不保存會不同步的副本。
- 新 React 原型可從 useState／useReducer 起步。跨頁、非同步或大量共用狀態需要時，沿用或引入適當路由與資料工具，不預先加入整套狀態框架。
- 多頁／多步驟流程依需求處理上一頁、返回列表、取消與草稿。可分享的頁面或詳情使用路由；暫時展開與對話框維持 UI state。深層網址與重整符合預期。
- 非同步操作呈現 loading、失敗重試與成功，避免重複送出。區分模擬與真實服務，不假稱完成寄信、下單或同步。
- mock 資料、讀寫與視圖在值得替換時拆開，以便接真實服務；不預建龐大抽象。沒有資料契約時用小型明確型別與貼近情境的資料。

## 驗證

逐一驗證本次主要流程：輸入 → 操作 → 結果，涵蓋會阻斷使用的錯誤、空狀態與返回。保存測重整，計算測已知值，真實串接核對回應及錯誤。結果必須反映到畫面與資料。
