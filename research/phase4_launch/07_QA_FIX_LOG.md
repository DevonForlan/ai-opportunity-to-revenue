# 07 — Phase 4A：QA、紅隊與資安發現的修正紀錄

- 日期：2026-11-30
- 範圍：`product/crm-audit` v0.1 → v0.2
- 原則：
  1. 每個缺陷都要有回歸測試。
  2. 獨立測試的斷言不為了讓測試通過而放寬。
  3. 「規格變更」與「測試錯誤」必須明確標示。

## 1. 測試來源與獨立程度

| 測試集 | 撰寫者 | 能看到什麼 | 用途 | 能否當作獨立證據 |
|---|---|---|---|---|
| `tests/independent/`（QA，219→229 個測試） | 獨立 QA subagent | PRD 與函式簽名；**看不到** engine 內容 | 找缺陷 | **第一次執行（190/219）可以**。之後我依它修正，所以修正後的「全過」**不能**當準確率證據 |
| `tests/security/`（44 個） | 資安 subagent | 全部程式碼 | 找缺陷、做 PoC | 是資安檢查，不是準確率 |
| `tests/heldout/`（111 個） | 盲測 subagent，在修正**之後**才建立 | i18n 說明、研究文件、函式簽名；**看不到** engine 與其他測試 | **最終驗收** | **第一次執行 103/111** 是本輪唯一的獨立驗收數字 |
| `tests/engine.test.mjs`、`tests/adapters.test.mjs`、`tests/build.test.mjs` | 我（開發者） | 全部 | 回歸測試 | 不能 |
| `tests/e2e/`（4 個瀏覽器 × 2 個情境） | 我 | 全部 | 真實瀏覽器的功能驗收 | 驗證功能可以用，不驗證準確度 |

## 2. 獨立 QA 發現與處理（`tests/independent/FINDINGS.md`）

| # | 發現 | 嚴重度 | 處理 | 回歸測試 |
|---|---|---|---|---|
| 1–2 | 非 ISO 日期無法解析 → 退回用建立日期判斷 → **有互動的聯絡人被誤判為不活躍** | high | 新增 `engine/dates.js`：支援 Y/M/D、年月日、D/M／M/D（依欄位推斷）、月份名稱、上午／下午；無法判讀的日期會**略過並計數**，不再猜測 | independent/dates、adapters、heldout/generic_dates |
| 3 | 剛好 365 天沒有被算進去 | low | 改成 `<=` 截止日 | independent/dates |
| 4–5 | 建立日期無法判讀，或完全沒有日期時，沒有任何提示 | medium | 新增 `a2_skipped_unreadable_dates`、`a2_skipped_no_dates`，並在 UI 顯示 | 同上 |
| 6 | ISO 日期的毫秒被丟掉 | low | 保留毫秒 | 同上 |
| 7–9 | 分號、Tab 分隔的檔案出現「No Record ID」錯誤 | medium | 自動偵測分隔字元 | independent/csv、e2e（semicolon） |
| 10 | UTF-16 檔案被誤讀 | medium | `engine/files.js`：偵測 BOM 與 NUL 位元組；非 UTF-8 檔可改用 Big5 等編碼讀取 | adapters |
| 11–12 | 0 位聯絡人時分數顯示 100、A6 全部被標記 | low | 分數改為 null；A6 標示為未評估 | independent/csv |
| 13–14 | 授權碼缺少 `exp`，或 `exp` 不是日期時，仍被接受 | medium | 必須是真實的 YYYY-MM-DD | independent/license、security/license |
| 15–16 | 單價為負數或 Infinity 時會算出節省金額 | medium | 回傳 null，並記錄 `invalid_price_ignored` | independent/security_tier |
| 17–18 | 全形 `＝＋－＠` 沒有被加上公式注入防護 | low | 先 NFKC 正規化再檢查 | independent、security/formula |
| 19 | 非數字的 Record ID 沒有提示 | low | 新增 `non_numeric_record_id` 提示 | independent/csv |
| 20–23 | 漏抓重複：CJK 全名放在同一欄、中間名縮寫、株式会社、（株） | low | 已補上。另外：中間名縮寫只能對應到「沒有縮寫」的同名者，所以 John A. 和 John B. **不會**被合併（這個規則在修正過程中出現回歸，已由 QA 的陷阱測試抓到並修正） | independent/duplicates、heldout/duplicates |
| — | **規格變更：** 節省金額改為依級距計算 | — | HubSpot 以區塊販售聯絡人（01，PARTIALLY VERIFIED）。原本線性計算的數字保留為 `linear_estimate`；兩個 QA 測試改成斷言 `linear_estimate`，並在測試中註明原因 | independent/security_tier（有註解） |

## 3. 資安發現與處理（`05_SECURITY_REVIEW.md`）

| ID | 處理 |
|---|---|
| S-01 `base-uri` | 已加 `base-uri 'none'` |
| S-02 `'unsafe-inline'` | 改用 script 的 sha256。**在這個過程中自己製造了一個嚴重 bug，已修正：** 某個原始檔是 CRLF 換行，瀏覽器計算雜湊前會把換行正規化，結果雜湊不符，整個 App 被 CSP 擋掉。E2E 抓到了這個問題；build 現在會先把換行統一成 LF，並加了回歸測試 |
| S-04 `__proto__` 欄位 | 自訂欄位的值改用 null-prototype 物件儲存，固定的標準欄位用一般物件 |
| S-05 記憶體 | 改為串流解析、用 Int32Array 做 union-find；上限改為 100 MB。依據 2 GiB 預算測試與瀏覽器實測（見 08） |
| S-06 email 雜湊 | 授權碼改用隨機訂單編號 |
| S-07 exp | 同 QA #13 |
| S-08 .gitignore | 根目錄也加入 `*private*.json`、`*.pem`、`*.key`、`keys/` |
| S-09 預覽版沒有公鑰 | 改為 release gate：`tools/release.mjs` 會以 `RELEASE=1` 強制檢查。已 commit 的 dist 明確標示為預覽版 |
| S-10 可繞過 | 屬於接受的風險，並加上浮水印（`license_ref`）。決策見 `product/crm-audit/docs/LICENSING_AND_PAYMENTS.md` |
| PoC 測試 | 四個「接受風險」的 PoC 已改寫成符合 v0.2；「看不出買家是誰」那一項已有緩解，測試改為斷言浮水印存在 |
| XSS 動態測試 | 從 Node 的 DOM 模擬改成在真實 Chrome 中執行，並用 MutationObserver 檢查 |

## 4. UX 審查 P0／P1（`06_UX_REVIEW.md`）的處理

| 項目 | 處理 |
|---|---|
| P0-1 缺欄位時 KPI 顯示 0 | 改為顯示「未檢查」；分數標示「部分分數」；涵蓋率提示移到 KPI 上方（E2E 驗證） |
| P0-2 授權錯誤沒有訊息 | 改用獨立的 `#license-msg`（E2E 驗證錯誤與過期兩種訊息） |
| P0-3 中文標題 | 支援 zh-TW 與 ja 等標題（PARTIALLY VERIFIED）；匯出教學建議選英文標題；錯誤 E_NO_ID_LANG 會偵測非英文標題 |
| P0-4 匯出教學、zip、xlsx | 新增三個分頁的教學；zip 可以直接讀；xlsx、xls、pdf 給專門的錯誤訊息（E2E 驗證） |
| P1-1～P1-14 | 白話卡片與怎麼修、改成以分母描述的完整句子、A3 顯示組數與多出筆數並附範例組、複製 ID、級距節省說明、A1 引導使用 HubSpot 內建的 Clean up、付費面板重做、警告樣式、`role=status` 與焦點管理、對比、列印報告、繁體中文、欄位檢查。全部完成 |
| P2-1 無法重選同一個檔案 | 已修正 |
| P2-2 Big5 | 已修正 |
| P2-3 天數驗證 | 已修正 |

## 5. 盲測 held-out 驗收（`tests/heldout/RESULTS.md`）
- **第一次執行：103/111 個測試通過；斷言 624/632 通過。** 這是記錄的驗收數字。
- 8 個失敗的分類：
  - 1 個產品缺陷：硬退信原因為 `--` 時被算進 A1。**已修正。**
  - 1 個規格不明確：zip 裡的 `.txt`。**決定只讀 `.csv` 與 `.tsv`。**
  - 6 個是測試者自己的錯誤：ID 格式猜錯，以及 Mailchimp 的「中性」檔案其實帶有狀態欄位。依測試者的 post-run 分析修正，並在檔案中標註。
- 修正後 111/111，但這個數字**不是**獨立證據。

## 6. 仍然沒有解決
- 沒有任何真實的 HubSpot 或 Mailchimp 匯出檔可以驗證。所有標籤、值的格式、日期格式最多只到 PARTIALLY VERIFIED。
- 模糊比對（暱稱、錯字）刻意不做；漏抓的情況記錄在 independent 測試的 SHOULD 項目中。
- 真實 Safari（macOS）沒有測試，只測了 WebKit 引擎。
- 螢幕閱讀器（NVDA／VoiceOver）沒有實測。
