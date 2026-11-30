# 上市前資安檢查清單（v0.2）

依據：`research/phase4_launch/05_SECURITY_REVIEW.md`（S-01 到 S-13），以及 Phase 4 的修正。
✅ 表示有自動化測試；👤 表示要人工確認。

## 已處理（有測試）
- ✅ **CSP：**
  - `default-src 'none'`、`connect-src 'none'`、`form-action 'none'`、`base-uri 'none'`（S-01）。
  - script 只允許 sha256 雜湊，不用 `'unsafe-inline'`（S-02）。
  - 測試：`tests/security/csp.test.mjs`、`tests/build.test.mjs`。
- ✅ **頁面不含網路 API、外部 URL、`<a>`、`<img>` 或 storage。**
  - 測試：`csp.test.mjs`。
  - E2E 會在 4 個瀏覽器實測：載入檔案後，網路請求數為 0。
- ✅ **XSS：**
  - 所有來自檔案的字串，包括檔名、欄位名、ID、值，以及授權碼欄位，都只透過 textContent 插入。
  - 測試：在真實 Chrome 中載入惡意 payload，用 MutationObserver 確認沒有產生 script／img 等元素。檔案：`tests/security/xss.test.mjs`。
- ✅ **CSV 公式注入：** 包含全形字元。測試：`formula-injection.test.mjs`、`tests/independent`。
- ✅ **Prototype pollution：** 以 `__proto__` 命名的欄位正確計入（S-04）。測試：`prototype-pollution.test.mjs`。
- ✅ **ReDoS 與極長輸入：** 公司名稱已設上限。測試：`redos.test.mjs`。
- ✅ **授權：**
  - `exp` 必須是真實日期（S-07）。
  - 不含 email 雜湊（S-06）。
  - 有撤銷清單；付費報告有浮水印。
  - 測試：`security/license.test.mjs`、`independent/license.test.mjs`。
- ✅ **私鑰：**
  - build 會拒絕私鑰；keygen 會拒絕寫進 repo。
  - 根目錄與產品目錄的 .gitignore 都已排除（S-08）。
  - 測試：`build-and-secrets.test.mjs`。
- ✅ **SELF_TEST 測試掛鉤不會出現在正式 build。** 測試：`build-and-secrets.test.mjs`。
- ✅ **Release gate：** 正式版必須內含公鑰（S-09）；由 `tools/release.mjs` 強制執行。
- ✅ **Supply chain：**
  - 執行時沒有任何相依套件。
  - Playwright 只是開發工具，版本已固定，lockfile 有 integrity；已從 1.49 升級，修補 GHSA-7mvr-c777-76hp。
- ✅ **記憶體與可用性：** 檔案大小上限依實測決定（見 TEST_RESULTS 的容量表）。測試：`resource-limits.test.mjs`。

## 發布前人工確認 👤
- [ ] 用正式公鑰跑 `npm run release`，全部通過；SHA256SUMS 與上傳後的檔案一致。
- [ ] hosting 設定 `_headers`，包含 CSP、`frame-ancestors 'none'`、`X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`；上線後用 DevTools 檢查 response header。
- [ ] 私鑰有兩份離線備份，而且不在任何雲端同步的資料夾裡。
- [ ] 在真實的 Safari（macOS）上跑一次完整流程。E2E 只測過 WebKit 引擎，不等於 Safari。
- [ ] 在 FAQ 與隱私權政策中說明：瀏覽器擴充功能可以讀取任何頁面內容，這超出本工具的控制範圍（S-12）。
- [ ] 決定是否開源，並依決定更新 FAQ 中「如何驗證不連網」的說明（S-11）。
- [ ] 客服流程：只要求使用者提供錯誤訊息與欄位標題，**絕不**要求寄送 CSV（公司政策與 PDPA）。

## 接受的風險（已記錄）
- 前端付費限制可以被繞過（S-10）。決策見 `LICENSING_AND_PAYMENTS.md`。
- meta CSP 的限制（S-03）：例如 `frame-ancestors` 無效；在 hosting 層用 header 補上。
- ECDSA 簽章可延展（malleability，S-13）：撤銷清單是以 payload 中的 `sub` 判斷，不受影響。
