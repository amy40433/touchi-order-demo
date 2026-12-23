# 偷吃甜點訂購網站 · Firebase 版

Vue 3 / Vite 前台、管理後台、Firebase Authentication、Cloud Firestore、Cloud Functions 與 Firebase Hosting。

## 內容

- 前台訂購、加購、運費、優惠與付款說明
- 後台商品、日期、表單、優惠、付款方式及訂單管理
- 伺服器重新計價、驗證訂單、以台灣日期交易配號、送單重試防重複
- 後台登入由 Firebase Authentication 驗證，管理員名單由伺服器檢查
- 前台只取得公開設定，手動優惠碼留在伺服器
- Firestore 不開放瀏覽器直接讀寫

本專案使用人工付款流程。街口／LINE Pay 的線上交易 API 尚未串接。圖片隨設定分段存入 Firestore，設定總量上限 5 MB。

## 部署前

使用 Node.js 22、npm、Firebase CLI。建議建立**獨立 Firebase 專案**。部署會更新所選專案的預設 Hosting、Firestore 規則與 Functions，請確認專案 ID。Cloud Functions 部署需要 Blaze 方案，使用量可能產生費用。

1. 在 Firebase Console 建立專案及 Web App，記下 Web SDK 設定。
2. 啟用 Authentication → Sign-in method → Email/Password。
3. 建立 Cloud Firestore 預設資料庫。可選台灣地區，建立後位置不可直接變更。
4. 在專案根目錄複製 `.env.example` 為 `.env.local`，填入該 Web App 的公開設定。部署時 `VITE_FIREBASE_USE_EMULATORS=false`、`VITE_CHECKOUT_MODE=remote`。
5. 在終端機安裝並部署，將下列 `YOUR_PROJECT_ID` 換成自己的 Firebase 專案 ID。

```powershell
npm ci
npm --prefix functions ci
npx firebase-tools@14 login
npx firebase-tools@14 deploy --project YOUR_PROJECT_ID
```

Hosting 部署前會執行 `npm run build`。完成後 CLI 會顯示網站網址。

## 建立管理員與發布設定

1. Firebase Console → Authentication → Users → 新增使用者，設定管理員 Email 和密碼，複製該使用者的 UID。
2. Firestore → 建立集合 `admins`。新增文件時，文件 ID 填入該 UID，新增欄位 `enabled`，類型選 Boolean，值設為 `true`。
3. 開啟網站的 `/admin`，用該帳號登入。
4. 首次進入時確認商品、價格、日期、運費、付款方式及優惠活動，移除不使用的示範優惠，再按「儲存修改」發布。
5. 開啟網站首頁測試下單，再到後台檢查訂單與狀態。

原專案雲端內的資料不包含在壓縮檔中，本版不會自動搬移舊雲端的訂單或設定。第一次發布的是目前本機可用的設定與預設展示資料，請先核對。管理員只需在 Firebase Console 設定，不要將服務帳戶金鑰放進 `VITE_` 變數。

## 本機開發

若 `.env.local` 指向已部署的 Firebase 專案，`npm run dev` 會連到該專案的 Functions，後台儲存與下單會寫入該專案。建議使用獨立測試專案或 Emulator。

```powershell
npm run dev
```

純介面預覽可暫時將 `VITE_CHECKOUT_MODE=local`，這時訂單只在瀏覽器測試，部署前務必改回 `remote`。

### Emulator

建立本機 `.env.local`，將 `VITE_FIREBASE_PROJECT_ID` 設為 `demo-touchi`，API Key、App ID 可填測試值，Auth Domain 填 `demo-touchi.firebaseapp.com`，並將 `VITE_FIREBASE_USE_EMULATORS=true`。啟動 Emulator 後再啟動 Vite。

```powershell
npx firebase-tools@14 emulators:start --only auth,firestore,functions --project demo-touchi
npm run dev
```

Emulator UI 通常在 `http://127.0.0.1:4000`。在 Auth Emulator 建立測試帳號，再依上方方式於 Firestore Emulator 設定 `admins/{UID}`。測試後部署前請改回真正的 Web App 設定並關閉 Emulator。

## 驗證

```powershell
npm test
npm run build
```

額外的 Auth／Firestore 整合測試會使用虛擬專案 `demo-touchi`，不寫入正式資料。

```powershell
npx firebase-tools@14 emulators:exec --only auth,firestore --project demo-touchi "node tests/run-emulator-smoke.mjs"
```

## 主要檔案

- `firebase.json`、`firestore.rules`、`firestore.indexes.json`　部署與規則
- `functions/`　登入權限、設定、訂單及重新計價 API
- `src/lib/firebase*.js`　前端 Firebase 連線
- `src/data/firebaseCatalog.js`　公開商品設定載入

前端與伺服器各有一份計價規則。調整 `src/data/rules.js` 時，請同步更新 `functions/pricing.js`，並執行測試。
