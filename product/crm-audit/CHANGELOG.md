# Changelog

格式參考 Keep a Changelog；版本號採 SemVer。`0.x` 代表尚未正式上市。
- **MINOR：** 改變檢查結果或輸出欄位。
- **PATCH：** 只修 bug。

## 0.2.0 — 2026-11-30（Phase 4，未發布）

### 新增
- **平台 adapter 架構：** 共用 engine，平台差異集中在 `engine/mapping.js`。支援三種平台：
  - HubSpot：英文標題，以及繁中、日、德、法、西文標題（後五者 PARTIALLY VERIFIED）。
  - Mailchimp：zip 內每種狀態一個 CSV。
  - Generic CSV：Salesforce／Zoho 類標題。
- **檔案輸入：**
  - 可直接讀 `.zip`，包括 HubSpot 寄出的壓縮檔，以及 Mailchimp 的匯出檔。
  - 自動偵測 UTF-16，非 UTF-8 檔可改用 Big5／Shift_JIS／GB18030／Windows-1252 讀取。
  - 自動偵測分號、Tab、`|` 分隔。
  - Excel、PDF 檔會給明確的錯誤訊息。
- **日期：** 支援 `YYYY/M/D`、`年月日`、`D/M/Y` 與 `M/D/Y`（依每個欄位自動判斷）、英文月份、上午／下午、毫秒與時區。
- **節省金額改為依級距（tier）計算：** 可輸入區塊大小與目前合約級距；顯示距離下一級距還有多少人，也保留「按人數計費」的對照數字。已排定降級（Marketing contact until next update）的聯絡人不重複計算。
- **A1 擴充：** 加入 quarantined 與 invalid email address。
- **A2 擴充：** 加入 last contacted、last engagement 與 sales email 等日期欄位。
- **A3 擴充：**
  - 顯示多出來的紀錄來自哪個來源（Record source）。
  - 能比對中文全名放在同一欄的情況、中間名縮寫、株式会社／（株）。
- **A6：** 不再把約 272 個 HubSpot 預設屬性誤判為自訂屬性。
- **前後比較：** 可比較清理前後，或 CRM 搬遷前後的兩份匯出檔。
- **付費功能：** 每項檢查一個動作檔。HubSpot 是 Record ID 清單；Mailchimp 是在本機產生的 email 清單。
- **新介面：**
  - 英文與繁體中文，可切換。
  - 三步驟匯出教學、欄位檢查、涵蓋率提示、白話說明的檢查卡片、複製 ID。
  - 可列印的報告。
  - 無障礙：狀態朗讀、焦點管理、對比 ≥ 3:1。
  - RWD（390／768／1366 px）。
- **授權：**
  - 授權碼改用隨機訂單編號，不再含 email 雜湊。
  - 必須有有效的到期日，並支援撤銷清單。
  - 付費報告會蓋上訂單編號浮水印。
  - 新增 agency 方案與 `seats` 欄位。
- **建置：**
  - CSP 改用 script 的 sha256 雜湊（不再用 `'unsafe-inline'`），並加上 `base-uri 'none'`。
  - 頁面不含任何外部連結。
  - 新增 `config/product.json`，存放對外顯示的價格與購買網址。
- **工具：**
  - `tools/release.mjs`：打包 release、release gate、SHA256SUMS。
  - `tools/perf-browser.mjs`：瀏覽器容量測試。
  - `tools/gen-hubspot-labels.mjs`：產生 HubSpot 欄位標籤表。
  - CI workflow。

### 修正（詳見 `research/phase4_launch/07_QA_FIX_LOG.md`）
- 無法解析的日期不再退回用建立日期判斷，也就不會把有互動的聯絡人誤判為不活躍。
- 授權碼錯誤時會顯示訊息（原本訊息會被立刻清掉）。
- 缺少欄位時，KPI 改顯示「未檢查」，不再顯示 0，分數也標示為部分分數。
- 負數或 Infinity 單價不再產生節省金額。
- 0 位聯絡人時不再顯示分數 100。
- 全形 `＝＋－＠` 也會加上公式注入防護。
- 只有空白行的檔案會回報錯誤。
- 以 `__proto__` 命名的欄位會正確計入 A6。
- 公司名稱極長時，去除公司後綴的處理不會變得極慢。

### 效能
- CSV 解析改為 slice 加串流處理，不再保留兩份資料：5 萬列約 0.55 秒（原本 1.6 秒）。

## 0.1.0 — 2026-11-30（Phase 3）
- 第一版 MVP：HubSpot CSV、A1–A6、免費／付費分級、離線授權碼、單一 HTML 檔。
