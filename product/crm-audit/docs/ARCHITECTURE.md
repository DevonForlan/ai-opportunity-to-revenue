# 架構（v0.2）

## 原則
1. **單一 HTML 檔，不使用網路，也不儲存資料。** CSP 為 `default-src 'none'`、`connect-src 'none'`、`form-action 'none'`、`base-uri 'none'`，script 只允許 sha256 雜湊。
2. **engine 是純函式**（不碰 DOM），可以在 Node 測試；UI 只負責呈現。
3. **平台差異集中在 adapter**；engine 的檢查只認得標準欄位（canonical fields）。
4. 所有來自檔案的字串都**只**透過 textContent 插入。

## 模組

```
web/index.html   版面、CSS、CSP 佔位字（__SCRIPT_SRC__）
web/i18n.js      EN／zh-TW 字串表與 makeT()
web/app.js       UI：讀檔 → prepare → audit → applyTier → 繪製；授權、下載、比較、列印
engine/files.js  sniff（zip／xls／pdf／text）、decodeBytes（BOM、UTF-16、Big5 等）、unzip（DecompressionStream）、fileToTexts
engine/csv.js    detectDelimiter、parseCSV（slice 加 onRow 串流）、toCSV（公式注入防護）、codedError
engine/dates.js  parseDate（多種格式）、inferDayFirst（依欄位判斷）
engine/hubspot_labels.js  由 tools/gen-hubspot-labels.mjs 從研究得到的 schema 產生
engine/mapping.js  標準欄位、PLATFORMS adapter（hubspot、mailchimp、generic）、detectPlatform、mapHeader、isTrue／isFlagged
engine/audit.js  prepare（串流 → 標準聯絡人）、audit（A1–A6、分數、computeSavings）、applyTier、fixCSV、actionFiles、compareResults
engine/license.js  verifyLicense（WebCrypto ECDSA P-256）、REVOKED_SUBS、newLicensePayload／signLicense（賣方用）
build.mjs        內嵌所有模組 → 換行統一為 LF → 計算 sha256 並寫入 CSP → 輸出 dist；拒絕私鑰
```

## Adapter 介面（`engine/mapping.js` 的 `PLATFORMS[id]`）

| 屬性 | 用途 |
|---|---|
| `lookup` | 正規化後的標題 → 標準欄位（NFKC、不分大小寫與空白、彎引號、結尾冒號都會統一） |
| `known`、`knownPatterns` | 平台的預設欄位，不算成自訂屬性（A6） |
| `signature` | 平台偵測用的標題 |
| `requiresId`、`requiredFields`、`billingField` | 決定哪些檢查可以執行 |
| `prepare(contact, ctx)` | 設定 `billable`、`pending`、`optedOut`、`bounced`、`status` |
| `billing`、`removeAction` | 對使用者顯示的計費規則與處置方式 |

新增一個 CRM 平台的步驟：寫好 alias 表 → 寫 `prepare` → 在 detectPlatform 加入 signature → 在 adapters 測試加入樣本 → 在 i18n 加入匯出教學。

## 資料流與效能
- `File.arrayBuffer` → `fileToTexts`（zip 會解壓縮，並處理編碼）→ `prepare`。
- `prepare` 一邊串流解析，一邊建立聯絡人，不保留整份 records；全部讀完後，再依欄位推斷日期格式並解析日期。
- `audit` 可以重複執行，例如修改單價或天數時，不會重新解析檔案。重複判斷用 Int32Array 做 union-find。
- **容量：** 上傳上限 100 MB（`MAX_FILE_MB`），依據 2 GiB heap 預算測試與瀏覽器實測。數字見 `TEST_RESULTS.md`。

## 授權
- **payload：** `{v, sub（隨機訂單編號）, plan, exp（必填）, seats?}`，以 ECDSA P-256 簽章。
- **公鑰：** 在 build 時內嵌。
- **其他：** 撤銷清單隨版本發布；付費輸出帶 `license_ref`。可被繞過的風險已接受，見 `LICENSING_AND_PAYMENTS.md`。
