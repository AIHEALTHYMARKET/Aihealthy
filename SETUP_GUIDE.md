# 從零開始：Firebase + Google 登入 + Firestore Rules + GitHub Pages

全程免費（Firebase Spark 方案 + GitHub Pages），不需要綁信用卡。
Firebase 介面偶爾改版，按鈕名稱可能略有不同，但流程相同。

---

## 第 1 部分　建立 Firebase 專案

1. 開啟 https://console.firebase.google.com/ ，用管理員 Gmail（diabolo.weien@gmail.com）登入。
2. 按「建立專案 / Add project」→ 輸入專案名稱（例如 `bs-learning-hub`）→ 繼續。
3. Google Analytics 可以關閉（用不到）→「建立專案」→ 等待完成 → 繼續。

## 第 2 部分　新增網頁應用程式並取得設定

1. 專案首頁按 `</>`（Web）圖示。
2. 應用程式暱稱填 `learning-hub`。**不要**勾選 Firebase Hosting。→「註冊應用程式」。
3. 畫面會顯示一段 `firebaseConfig = { apiKey: ..., authDomain: ..., projectId: ..., ... }`。
4. 把這 4 個值抄起來（或整段複製）：`apiKey`、`authDomain`、`projectId`、`appId`。
5. 打開本資料夾的 `firebase-config.js`，把 `YOUR_...` 換成你的值，例如：

```js
export const firebaseConfig = {
  apiKey: "AIzaSy...你的",
  authDomain: "bs-learning-hub.firebaseapp.com",
  projectId: "bs-learning-hub",
  appId: "1:1234567890:web:abcdef123456"
};
```

> apiKey 放在前端是正常的，它不是管理員密碼。安全靠 Authentication + Firestore Rules。

## 第 3 部分　啟用 Google 登入

1. 左側「建構 / Build」→「Authentication」→「開始使用 / Get started」。
2. 「登入方式 / Sign-in method」→ 選「Google」→ 開啟「啟用」。
3. 「專案公開名稱」隨意填；「專案支援電子郵件」選你的 Gmail → 儲存。

## 第 4 部分　建立 Firestore 資料庫並發布 Rules

1. 左側「建構」→「Firestore Database」→「建立資料庫」。
2. 版本選 **Standard**；位置建議 `asia-southeast1`（新加坡，離馬來西亞近；**建立後不能更改**）。
3. 模式選 **正式版模式 / Production mode** → 建立。
4. 進入「規則 / Rules」分頁 → 刪除原本全部內容 → 貼上本資料夾 `firestore.rules` 的**全部內容** → 按「發布 / Publish」。
5. 確認規則內的管理員 Email 是 `diabolo.weien@gmail.com`（要換管理員時，這裡與 `app.js` 最上方的 `ADMIN_EMAIL` 兩處都要改）。

## 第 5 部分　上架 GitHub Pages

1. 註冊／登入 https://github.com 。
2. 右上角「+」→「New repository」→ Repository name 填 `learning-hub` → 選 **Public**（GitHub 免費版的 Pages 需要公開倉庫）→「Create repository」。
3. 解壓縮本壓縮檔。進入「Uploading an existing file」（或 Add file → Upload files）。
4. 把解壓縮後資料夾**裡面的所有檔案**拖進去（`index.html`、`styles.css`、`app.js`、`helpers.js`、`firebase-config.js`、`firestore.rules`、`audio` 資料夾…），不是拖整個外層資料夾。
5. 按「Commit changes」。
6. 倉庫 → `Settings` → 左側 `Pages` → Source 選 `Deploy from a branch` → Branch 選 `main`、資料夾選 `/ (root)` → `Save`。
7. 等 1～3 分鐘，重新整理 Pages 設定頁，會看到網址：`https://你的GitHub帳號.github.io/learning-hub/`。

## 第 6 部分　把網站網域加入 Firebase 已授權網域

1. Firebase →「Authentication」→「設定 / Settings」→「已授權網域 / Authorized domains」→「新增網域」。
2. 填 `你的GitHub帳號.github.io`（只填主機名稱，**不要**加 `https://`，也不要加 `/learning-hub`）→ 新增。

## 第 7 部分　第一次使用（管理員）

1. 用 Chrome 開啟你的 GitHub Pages 網址 →「使用 Google 帳號登入」→ 選 `diabolo.weien@gmail.com`。
2. 左側（手機在底部）會出現「管理員後台」。
3. 「課程管理」→ 新增分類 → 新增學習內容（MP3 或 YouTube）。
4. 用另一個 Gmail（或手機）登入當作學員，回管理員後台「會員審核」按「核准會員」。學員按右上角 ↻ 重新整理後即可看到審核專區。

## 第 8 部分　MP3 要放哪裡

**方法 A（建議，最穩定）：放進 GitHub 倉庫**
把 MP3 上傳到倉庫的 `audio` 資料夾 → 後台新增內容時，來源填 `audio/檔名.mp3`。
單檔建議 < 100MB；整個倉庫建議 < 1GB。檔名建議用英文與數字。

**方法 B：Google Drive**
檔案共用設為「知道連結的任何人」→「檢視者」→ 把分享連結貼進後台。
Drive 對大檔案、流量過多時可能暫時不能播放（Google 的限制，不是網站問題）。

**方法 C：其他 https 直連網址**（任何能直接播放 mp3 的網址）。

## 第 9 部分　部署後測試清單（手機 + 電腦各做一次）

- [ ] 管理員登入，看到「管理員後台」。
- [ ] 新增分類、新增 MP3 內容、新增 YouTube 內容都成功，頁面**不會跳回首頁**。
- [ ] 刪除分類時，分類裡的內容一併刪除。
- [ ] 學員（未核准）登入：只看到開放分類；營養課程顯示「需審核」。
- [ ] 核准後學員按 ↻：可進入營養課程；撤銷後再按 ↻：不能進入。
- [ ] MP3：播放 → 關閉視窗 → 重新開啟，會自動接續（會跳出「已接續到 mm:ss」）。
- [ ] YouTube：播放 → 暫停 → 關閉 → 再開，從上次位置開始。
- [ ] 筆記：儲存 → 重新整理或重新登入 → 仍在「我的筆記」。
- [ ] 手機：底部導覽列可切換所有頁面；右上角「登出」可用。

## 常見錯誤

| 畫面訊息 | 原因 / 解法 |
|---|---|
| 尚未完成設定：請先把 Firebase 設定貼進 firebase-config.js | `firebase-config.js` 還是 `YOUR_...`，請依第 2 部分修改並重新上傳 |
| 此網站網域尚未加入「已授權網域」 | 做第 6 部分 |
| 已登入，但沒有權限讀取資料 | Rules 沒發布，或規則內 Email 與你登入的帳號不同（第 4 部分） |
| 已登入，但連不上 Firestore | 還沒建立 Firestore Database（第 4 部分） |
| 在 LINE／WhatsApp 裡按登入沒反應 | App 內建瀏覽器會被 Google 擋住，請改用 Chrome／Safari 開啟 |
| 修改後網站沒變 | GitHub Pages 需 1～2 分鐘；瀏覽器按強制重新整理 |

## 免費額度提醒（Spark）

Firestore 每日免費：讀取 50,000、寫入 20,000。這版把播放進度改為最多每 20 秒寫一次，
並在暫停／關閉時補存，100 位以上同時學習也比較不容易超額。
GitHub Pages：公開倉庫、流量軟上限約 100GB／月。
