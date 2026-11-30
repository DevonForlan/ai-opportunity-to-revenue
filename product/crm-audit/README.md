# Contact Audit（暫定名稱）v0.2：在瀏覽器中執行的聯絡人健檢（HubSpot／Mailchimp／CSV）

單一 HTML 檔，可以離線使用。CSP 禁止所有網路請求，資料不會離開使用者的電腦。

**狀態：可預覽、待發布。** 尚未上市、尚未收款，也沒有任何客戶。

## 馬上試用（本機）
1. 用 Chrome、Edge、Firefox 或 Safari 開啟 `dist/crm-audit.html`。這是預覽版，沒有公鑰，所以授權永遠不會解鎖。
2. 拖入 `tests/fixtures/portal.csv`。這是合成資料，有 3,061 位聯絡人。
3. 切換中文介面、在「設定」中輸入單價、用「前後比較」再載入一次同一個檔案、按列印。

## 功能（v0.2）
- **平台：**
  - HubSpot（CSV 或 zip；英文、繁中、日、德、法、西文標題）
  - Mailchimp（zip 內每種狀態一個 CSV）
  - Generic CSV（Salesforce、Zoho 類的標題）
- **檢查 A1–A6：** 付了費卻收不到信、不活躍、重複（含來源分析）、無效或角色信箱、缺少關鍵欄位、很少使用的自訂屬性。缺少欄位的檢查會標示「未檢查」。
- **依級距計算的節省金額、前後比較、繁中與英文介面、列印報告。**
- **免費／付費：**
  - 免費：數量與範例 ID。
  - 付費：離線授權碼，解鎖完整 ID、修正清單 CSV、每項檢查的動作檔。報告會帶訂單編號。

## 指令
```
npm ci && npx playwright install firefox webkit    # 第一次需要
npm test              # Node：unit、獨立 QA、盲測 held-out、資安（約 400 個測試）
npm run test:e2e      # 真實瀏覽器：Chrome、Edge、Firefox、WebKit
npm run build         # 產生 dist/crm-audit.html（預覽版）
npm run perf:browser  # 容量測試：1 萬到 100 萬列
npm run release -- --public-key <public.jwk.json>   # 正式版打包（本機，不會上傳）
```

## 文件
- **規格：** `docs/PRD.md`
- **架構：** `docs/ARCHITECTURE.md`
- **測試結果：** `TEST_RESULTS.md`
- **變更紀錄：** `CHANGELOG.md`
- **營運：** `docs/OPERATIONS.md`（hosting、部署、回復、監控）、`docs/LICENSING_AND_PAYMENTS.md`、`docs/SECURITY_CHECKLIST.md`
- **上市素材（草稿）：**
  - `site/`：landing、pricing、FAQ、guide、privacy、terms、`_headers`
  - `marketing/`：SEO、demo、marketplace listing、launch checklist
- **研究與決策：** `research/phase4_launch/`，總結在 `10_LAUNCH_READINESS_REPORT.md`
