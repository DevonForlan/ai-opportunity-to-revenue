# OPERATIONS：建置、發布、部署、回復與監控（v0.2，草稿）

> 狀態：**可預覽、待發布**。所有正式部署、網域、收款都需要人工授權（AGENTS.md）。
> agent 不會執行本文件中標示「人工」的步驟。

## 1. 產物與版本

| 產物 | 來源 | 用途 |
|---|---|---|
| `dist/crm-audit.html` | `npm run build` | **預覽版**。沒有公鑰，授權永遠無法解鎖。會 commit，CI 檢查它與原始碼一致。 |
| `release/<version>/crm-audit-<version>.html` | `npm run release -- --public-key …` | **正式版**。內含公鑰與 `config/product.json`。不 commit（已列入 .gitignore）。 |
| `release/<version>/SHA256SUMS`、`RELEASE_NOTES.md`、`public.jwk.json` | 同上 | 發布時一起公開，讓使用者可以自行驗證檔案沒有被竄改。 |
| `site/*.html` | 手寫的靜態頁 | Landing、定價、FAQ、指南、隱私權、條款（皆為草稿）。 |

- **版本號（SemVer）：** 改變檢查結果或輸出欄位時升 MINOR；只修 bug 時升 PATCH。版本號寫在 `package.json` 的 `version`，並且必須在 `CHANGELOG.md` 有對應的 `## <version>` 段落，否則 release 會被擋下。
- **engine 版本：** 寫在 `engine/audit.js` 的 `ENGINE_VERSION`，會出現在報告與 JSON 中，方便客服對照。

## 2. Build pipeline 與 CI

**CI：** `.github/workflows/crm-audit-ci.yml`。只要 PR 改到 `product/crm-audit/**` 就會觸發，依序執行：
1. `npm ci`
2. `npm test`：Node 測試，包括 unit、獨立 QA、held-out、security。
3. 檢查已 commit 的 dist 與重新建置的結果完全相同。
4. 在 Playwright 的 Chromium、Firefox、WebKit 上跑 E2E。

這個 workflow 不使用任何 secret，也不做部署。

**本機完整驗收：**
```
npm ci
npx playwright install firefox webkit      # 第一次需要
npm test
npm run test:e2e                           # 預設 Chrome、Edge、Firefox、WebKit
npm run perf:browser                       # 容量測試，約 5–15 分鐘
```

## 3. Release packaging（本機，不會上傳）
```
npm run release -- --public-key <path>/public.jwk.json [--product config/product.json]
```
1. 讀取版本號，檢查 CHANGELOG。
2. 用公鑰建置。如果拿到的是私鑰，build 會拒絕。
3. 跑 `npm test`，並以 `RELEASE=1` 執行 release gate：確認產物內有公鑰。
4. 跑真實瀏覽器 E2E（可用 `--skip-e2e` 跳過，但正式發布不建議）。
5. 輸出 HTML、SHA256SUMS、RELEASE_NOTES 和 public key。

## 4. Static hosting 評估（UNVERIFIED：以下依一般認知整理，本輪沒有查官方最新條款；選定前請人工確認）

| 選項 | 自訂 HTTP header（CSP 等） | 費用 | 備註 |
|---|---|---|---|
| Cloudflare Pages | 可以，用 `_headers` 檔 | 免費方案（UNVERIFIED） | 推薦：可以用 header 設 CSP，App 本身的 meta CSP 也保留 |
| Netlify | 可以，用 `_headers` 檔 | 免費方案（UNVERIFIED） | 推薦的替代方案 |
| GitHub Pages | **不行** | 免費（UNVERIFIED：私人 repo 是否可用取決於方案） | 只能靠頁面裡的 meta CSP；`frame-ancestors` 無法用 meta 設定 |
| 自架 S3＋CDN | 可以 | 依用量 | 對一人產品來說，維運成本過高 |

**建議：** 使用 Cloudflare Pages 或 Netlify，並上傳 `site/_headers`（已提供草稿，與 meta CSP 一致，另外加上 `frame-ancestors 'none'`、`X-Content-Type-Options`、`Referrer-Policy`）。

**決策需要人工：** 帳號建立、網域、是否公開 repo。

## 5. 部署 runbook（人工執行；需授權）
1. **前置：** 已完成 `launch-checklist.md` 的名稱、收款、法務項目，並在 `config/product.json` 填好 `price_display` 與 `buy_url`（必須是 https）。
2. 用 `npm run release -- --public-key …` 產生 `release/<v>/`。
3. 組合靜態站目錄：
   - `site/*.html` 和 `site/_headers`
   - `app/crm-audit-<v>.html`（版本化的檔名，永遠保留）
   - `app/index.html`（目前版本的複本）
   - `app/SHA256SUMS`、`app/public.jwk.json`
4. 上傳到 hosting 的 **preview** 環境，用瀏覽器驗證：
   - DevTools 的 Network 分頁中，載入檔案後沒有任何請求。
   - 用測試授權碼可以解鎖（測試碼用 `tools/issue-license.mjs --order TEST-…` 簽發，並記錄起來，日後可以撤銷）。
   - 下載的檔案雜湊值與 SHA256SUMS 一致。
5. promote 到 production，並在 CHANGELOG 補上發布日期。

## 6. 回復（Rollback）
- **網站：**
  - 把 `app/index.html` 換回上一版的 `crm-audit-<prev>.html` 複本，重新部署。
  - 或者使用 hosting 的「回到上一次部署」功能。
  - 版本化的檔案永遠不刪，所以不會有連結失效。
- **已購買的使用者：** 檔案在他們自己的電腦上，可以繼續用舊版；回復網站不影響他們。
- **授權問題**（例如公鑰設定錯誤，導致所有授權碼都無法解鎖）：
  1. 立即回復到上一版。
  2. 修正後重新發布。
  3. 主動聯絡受影響的買家（需要人工；使用付款平台的客戶清單）。
- **金鑰外洩：**
  1. 產生新的金鑰對，用新公鑰發布新版。
  2. 舊授權碼在新版中失效，所以要用新私鑰為所有有效訂單重新簽發，並寄給買家（人工）。
  3. 在 CHANGELOG 記錄這次事件。

## 7. 監控設計（不違反「不連網」承諾）
- **App 內：** 不加任何遙測。這是產品承諾，而且 CSP 本來就會擋住所有請求。
- **網站：** 只用 hosting 提供的匯總流量統計，或 cookie-less 的統計工具；是否使用由人工決定，並寫進隱私權政策。不在 App 頁面放任何 script。
- **商業指標：**
  - 來源：付款平台後台的訂單、退款、chargeback。
  - 停止條件見 `research/phase4_launch/03_BUSINESS_MODEL_EVIDENCE.md`。
  - 每週記錄一次，存在 `research/` 之外的私人表格（含客戶資料，**不可** commit）。
- **品質訊號：**
  - 客服信箱裡的錯誤代碼（UI 會顯示 E_*／W* 訊息）。
  - FAQ 會請使用者只回報「錯誤訊息文字與欄位標題」，**不要**寄 CSV。
- **可用性：** hosting 狀態頁，以及每月一次手動檢查 SHA256 是否與 release 一致。

## 8. 例行作業

| 頻率 | 工作 |
|---|---|
| 每次 PR | CI 全綠 |
| 每月 | 重跑 `npm run perf:browser`、在最新版瀏覽器跑 E2E、檢查 HubSpot 知識庫的匯出與計費說明是否有變動 |
| 每季 | 檢查 HubSpot 預設屬性清單（`npm run labels` 來源）與 Mailchimp 匯出格式 |
| 退款或 chargeback 時 | 把訂單編號加入 `engine/license.js` 的 `REVOKED_SUBS`，下一版生效（見 LICENSING_AND_PAYMENTS.md） |
