# Gmail 寄送整合與驗收

主站的七件作品共用兩步驟書桌。先編輯卡面、稱呼、祝福、署名與底部落款，再按「卡片完成，寫信件」，填入收件地址與主旨。HTML 郵件內嵌編輯器畫布輸出的完整 PNG，純文字版包含祝福及個人化動態賀卡連結。上傳的照片與字型排版呈現在靜態卡面，動態連結沿用原作品場景。[本機編輯頁](http://127.0.0.1:5173/#edit/4)

主站的公開設定由站方提供。兩項設定齊備後，使用者可在信件步驟授權 Gmail 帳號，檢查寄送內容後按「確認以 Gmail 寄出」。本機可用下方的環境變數，Pages 的手動工作流程會從同名 Actions variables 讀取。請將實際使用的來源加入 Google OAuth 設定，例如 `http://127.0.0.1:5173`。沒有設定時仍可完整預覽。

工程師的獨立驗證頁保留「萬家燈火」專用樣板、燈光暖度與場景截圖功能。下文記錄該交付物與操作方式。[獨立測試頁](http://localhost:5178/mail-test/)

## 啟動與設定

以 Node 22.12 以上版本在專案根目錄執行下列指令。本次驗證使用 Node 24 和 Chrome。

```sh
npm ci
npm run dev -- --host localhost --port 5178
```

1. 本機可直接輸入收件資訊並產生預覽。未填正式網址時，可檢查個人化 PNG、HTML 及純文字，控制器會停在 `preview`。這條路徑不會建立可提交給 Gmail 的 raw 郵件。
2. 在 Google Cloud 專案啟用 **Gmail API**。Google Auth Platform 的 Branding 填入應用程式名稱、支援信箱和開發者聯絡方式。外部測試選 External / Testing，將實際授權寄件的 Google 帳號加入 Test users。Data Access 僅加入 `https://www.googleapis.com/auth/gmail.send`。[測試帳號設定](https://support.google.com/cloud/answer/15549945)
3. 建立 Web application 類型的 OAuth Client。Authorized JavaScript origins 加入 `http://localhost:5178` 及正式站的 HTTPS origin。來源須符合瀏覽器使用的協定、主機與埠，專案子路徑只填在下方的公開根網址。此流程使用 GIS 彈窗。[Google 用戶端設定](https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid)
4. 在測試頁的「測試環境設定」填入 Web Client ID 及實際部署的公開根網址。亦可在 Git 已忽略的 `.env.local` 設定下列兩項，重新啟動開發伺服器。這兩項是公開設定，請勿放入 Client Secret。

```dotenv
VITE_GOOGLE_CLIENT_ID=<Web OAuth Client ID>
VITE_PUBLIC_SITE_URL=https://<實際正式網域>/<實際專案路徑>/
```

5. Pages 沿用既有手動 Actions workflow，`npm run build` 會把測試入口建在 `dist/mail-test/index.html`。正式環境可在建置步驟以 `env` 傳入同名 GitHub Actions variables，或先在獨立測試頁輸入設定。正式 UI 應由站方固定公開根網址。寄件前須確認這個地址已部署本作品。網址格式檢查無法驗證網域的所有權或部署內容。

## 網站與作品接線

| 來源 | 交給寄送模組的資料 |
| --- | --- |
| `src/features/correspondence/letter.js` 的 `draft(work)` | 沿用 `email / to / from / message`，在確認預覽前取得 `subject` 和作品支援的設定。燈光暖度 `warmth` 請給數值。 |
| 作品的 `settingsFrom(draft)` 與 `shareHash(settings)` | 稱呼、署名、祝福及暖度經作品正規化後產生 `#view/3?…`。收件者 Email 和 OAuth 資料不進入序列化。Fragment 可以由持有連結的人讀取。 |
| 作品的 `renderEmail(settings, {image, url})`、`plainEmail(settings, url)` | HTML 使用作品原版及其 escaping；`image` 為本封信的 `cid:…`。純文字內含相同的個人化內容與完整網址。 |
| `captureStill(settings)` 回呼 | 傳回最終 PNG 或 JPEG Blob。測試頁以固定設定建立作品場景，呼叫既有 `scene.captureStill({personalized:true})` 並釋放場景。WebGL 輸出失敗時，使用作品 poster 和原有 `composeCard` 合成，預覽會註明靜態封面的暖度限制。 |

`mail-test/main.js` 是可執行範例。郵件層只依賴上述方法與作品 ID。已有 manifest 的作品可直接傳 manifest；「萬家燈火」在目前基底由作品現有的匯出組合。範例沿用 `3d/lantern` 提交 `5316b53` 的 `works/lantern/email/render.js`，Git blob 為 `cc8d22d9f066cb77b20b8ac0644071b9770129aa`。

**給網站工程師**　每個寄送畫面建立一個 `createDelivery({onState})`。呼叫 `prepare(work, draft, {siteUrl, captureStill, showPreview})`。在 `showPreview` 顯示傳入的 `email / subject / html / plain / image / cid / url`，以該 Blob 替換預覽中的 CID。在此階段 await `loadGoogleIdentity()`，取得 `googleAuthorization(api, clientId)` 回傳的函式。待 `ready` 後，從確認按鈕 click **直接**呼叫 `delivery.confirm(authorize)`，再由 GIS 開啟視窗。請勿在這次 click 與 confirm 之間等待載圖或載入 SDK。[GIS Token Model](https://developers.google.com/identity/oauth2/web/guides/use-token-model)

返回修改、換作品或卸載時呼叫 `reset()` 作廢既有快照與延遲授權回呼。正在 POST 時它會回傳 false，應讓同一控制器保有這次寄送直到結束。成功與結果不明均需由使用者明確開始另一封郵件。切換分頁後回來可繼續當前操作；強制關頁後可能無法取得 Gmail 回應，請核對 Gmail 寄件備份。應用程式不會跨頁或跨裝置追蹤郵件。

主站的 `postcardMail(work)` 直接讀取共用編輯頁的插畫、作品配色與落款選項。`recipientUrl` 將稱呼、訊息與署名寫入展示網址。獨立測試頁使用萬家燈火專用的 `shareHash` 與 `readHash`，額外記錄燈光暖度。

## 封裝與提交

- `src/features/mail/mime.js` 檢查單一收件地址與單行主旨，以 UTF-8 encoded-word 折行主旨，以 CRLF 封裝 multipart/alternative。第一部分為純文字，第二部分為 multipart/related，其第一部分為 HTML，第二部分為帶 Content-ID 的 inline 圖片。完整郵件轉成無 padding 的 Base64URL。署名只進入賀卡內容，Gmail 以授權帳號決定寄件身分。
- `src/features/mail/oauth.js` 使用 Google 官方 SDK。僅明確確認時請求 token，檢查授予範圍與有效期。憑證僅存在當次呼叫的記憶體。沒有 refresh token、後端、資料庫或站內帳號。
- `src/features/mail/gmail.js` 只 POST 到 `users/me/messages/send`，JSON 僅含 `raw`。401、403、配額限制及無效格式有各自提示。斷線、逾時、伺服器錯誤或無法確認的成功回應進入 `unknown`，不會自動重送。[Gmail 寄信指南](https://developers.google.com/workspace/gmail/api/guides/sending) · [messages.send](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/send)
- `src/features/mail/delivery.js` 固定表單、作品參數、樣板與圖片，避免等待授權期間被修改。主要狀態為 `idle → validating → preparing → ready → authorizing → sending → sent`，另有 `preview / cancelled / failed / unknown`。
- 輸入支援單一 ASCII 信箱、單行主旨（最多 256 個 UTF-16 code units）及最多 12 MiB 的 PNG/JPEG。地址驗證只檢查格式。此流程沒有開信追蹤或投遞保證。

## 驗收紀錄

| 階段 | 已驗證 | 待實際驗證 |
| --- | --- | --- |
| M1 授權 | Chrome 在 `http://localhost:5178` 載入官方 SDK，使用提供的 Client ID 成功初始化 Token Client。模擬測試涵蓋 scope、權限不足、取消、關窗、彈窗受阻、SDK 載入失敗及失效 token。 | 真實彈窗、Google 來源白名單、同意及取得 token。初始化成功本身無法驗證白名單。 |
| M2 郵件 | Python 標準 MIME 解析器還原中英文、Emoji、特殊字元、多行、長署名、HTML、CID 與超過 3 MiB 的圖片部分。測試核對 SHA-256、CRLF 與標頭。 | 尚無實寄證據。待確認收件地址，實際核對 Gmail 收件匣的中文、版面、內嵌圖和連結。 |
| M3 作品 | Chrome 驗證七件作品的主站編輯流程、落款、圖片、收件者連結及模擬提交。獨立頁另驗證萬家燈火的 PNG、暖度、重複點擊、斷線及授權取消。 | 以實際 Gmail 帳號提交並核對收件。 |
| M4 部署 | Vite production build 與本機 `/Dearscape/` 子路徑驗證，包括收件者免 OAuth 開啟展示頁。既有首頁、作品和編輯流程通過 Pages 回歸。 | 尚未取得正式公開根網址，未部署或跨裝置實寄。Cloud 審核與帳號名單由專案擁有者確認。 |

重跑下列指令。MIME 交叉檢查需要可執行的 Python 3（可用 `PYTHON` 指定）；瀏覽器驗證使用已安裝的 Chrome。

```sh
node --test tests/mail/delivery.test.mjs
npm run build
node tests/mail/pages.mjs
node tests/browser/pages.mjs
```

郵件瀏覽器測試會攔截對外連線，所有授權回呼及 Gmail API 回應均為測試資料。實寄時由寄件者在測試頁核對地址與預覽，親自完成 Google 授權。驗收紀錄請保留測試日期、部署版本、已提交畫面、實際收件畫面及另一裝置開啟結果，遮蔽信箱、私人祝福與個人化網址。請勿附上授權回應、網路請求標頭或 HAR。

## 公開發布與合併

`gmail.send` 屬於 Google 的 sensitive scope。External / Testing 模式下，實寄僅適用於列入名單並完成授權的測試帳號。公開上線前，負責人應依實際專案狀態確認驗證要求，準備可驗證所有權的網域、公開首頁、隱私權政策、聯絡方式、scope 必要性說明及操作示範影片。隱私說明須涵蓋收件資訊、Google 寄送與分享連結可讀內容；Workspace 管理員也可能另有限制。[Gmail scope 分類](https://developers.google.com/workspace/gmail/api/auth/scopes) · [敏感權限驗證](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification) · [Workspace 使用者資料政策](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)

主站的接點在 `src/features/mail/review.js` 與 `src/features/mail/postcard.js`。執行 `npm run test:mail` 可驗證七件作品的編輯入口、落款、內嵌圖片、收件者網址，以及模擬授權與寄送。獨立頁亦保留在正式建置入口中。真實 Gmail 收件與跨裝置開啟仍待驗證。
