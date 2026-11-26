# BS GLOBAL Learning Hub（GitHub Pages + Firebase Spark）— 修復版

純前端學習中心：Firebase Authentication（Google 登入）＋ Cloud Firestore（資料、會員審核、進度、筆記）。
免費架構：GitHub Pages + Firebase Spark。

- **從零設定：請看 `SETUP_GUIDE.md`**
- **修了哪些問題：請看 `CODE_REVIEW.md`**

## 檔案
| 檔案 | 用途 |
|---|---|
| index.html / styles.css | 頁面與樣式 |
| app.js | 主要程式 |
| helpers.js | 網址解析、跳脫等工具函式 |
| firebase-config.js | **你要填入自己的 Firebase 設定** |
| firestore.rules | 貼到 Firebase Console → Firestore → Rules 發布 |
| audio/ | 選用：放要在 GitHub 上播放的 MP3 |

## 管理員
Email 固定為 `diabolo.weien@gmail.com`。要更換時，必須同時修改：
1. `firestore.rules` 的 `isAdmin()`
2. `app.js` 最上方的 `ADMIN_EMAIL`

## 限制（請務必理解）
1. **會員審核保護的是 Firestore 資料，不是媒體檔案本身。** Drive、GitHub 的 MP3、YouTube 只要拿到網址就能播放。這不是 DRM。
2. YouTube 使用官方 IFrame Player，播放器可能顯示 YouTube 品牌與連結，無法完全隱藏。影片必須允許嵌入。
3. 免費不是無限：Firestore Spark 每日讀 50,000／寫 20,000；GitHub Pages 流量約 100GB／月（軟上限）。
4. GitHub 免費版的 Pages 需要公開倉庫，因此前端程式碼任何人都看得到（Firebase 設定本來就是公開資訊，安全靠 Rules）。
5. 會員被核准後，需按畫面右上角 ↻（或重新登入）才會更新權限。
