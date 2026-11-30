# 06 — UX 審查與 App 頁面重新設計規格（Phase 4A，作為 4G 的輸入）

- 日期：2026-11-30。審查對象：`product/crm-audit/web/index.html`、`web/app.js`（engine 0.1.0），以及 `site/index.html`。
- 方法：
  1. 閱讀原始碼和 PRD／README／marketing 文件。
  2. 用 `build({ selfTest })` 建出四個暫存頁面，以 Chrome（Playwright，真實 viewport）截圖：
     - 空白狀態
     - 有結果（`tests/fixtures/portal.csv`，免費版）
     - 缺欄位（拿掉退訂、硬退信、互動日期欄位）
     - 錯誤（沒有 Record ID）
  3. 用 Playwright 做鍵盤 Tab 順序、計算後色彩、表格溢出的量測。
- 限制：
  - **沒有**實際操作 HubSpot 後台；所有 HubSpot 操作步驟只根據官方 Knowledge Base 文章，或標成 UNVERIFIED。
  - 沒有做螢幕閱讀器（NVDA／VoiceOver）的實測。
  - 沒有測授權碼「有效」的狀態，因為這個 build 沒有設定公鑰。
- 本文件**沒有**修改任何產品檔案。

## 0. 截圖索引

截圖位於 scratchpad，屬於暫存檔，重開機後可能會消失；重要的觀察已經寫進本文。目錄：

`C:\Users\DEVON~1.TSE\AppData\Local\Temp\claude\b4ae81ecd30cf6ee\c2b32f21-af2a-4e6e-b324-6672cac094d3\scratchpad\ux\`

| 代號 | 檔案 | 內容 |
|---|---|---|
| S1 | `empty_1366.png`、`empty_768.png`、`empty_390.png` | 首次開啟（空白狀態） |
| S2 | `results_1366.png`、`results_1366_full.png`、`results_768_full.png`、`results_390_full.png` | 有結果（免費版） |
| S3 | `missing_1366_full.png`、`missing_390_full.png` | A1／A2 欄位缺少時的結果 |
| S4 | `noid_1366.png`、`noid_390.png` | 錯誤：找不到 Record ID |
| S5 | `badkey_1366.png` | 輸入錯誤授權碼並按 Unlock 之後 |
| S6 | `focus_drop_1366.png`、`focus_price_1366.png` | 鍵盤焦點樣式 |
| S7 | `results_dark_1366_full.png` | 深色模式 |

注意：Chrome `--headless=new --window-size=390,...` 在 Windows 上的實際 viewport 是 **504px**（已用 `innerWidth` 量測確認），所以 390 寬度的截圖改用 Playwright 重拍。之後的 4G 驗收請不要用 CLI 截圖判斷手機版面。

---

## 1. 整體結論（從非技術行銷人員的角度）

這個工具的核心承諾清楚：找出「付了錢卻永遠寄不到信」的行銷聯絡人，而且資料不離開電腦。隱私訊息放在第一屏，也是對的。

但頁面目前比較像工程師的除錯輸出，問題集中在四個地方：

- **使用前：** 沒有告訴使用者「怎麼從 HubSpot 匯出」，只列了欄位名稱，而且收在摺疊區裡。
- **看結果時：**
  - 出現 A1–A6 代碼、內部屬性名稱、意義不一致的「Share」欄位，以及一個沒有解釋的「heuristic」分數。
  - 缺欄位時，分數反而**變高**，節省金額顯示 **0**，看起來像「已經檢查過、沒有問題」。
- **看完之後：** 沒有任何「在 HubSpot 裡該點哪裡」的步驟。範例 Record ID 也不知道怎麼用。
- **付費時：**
  - 授權失敗的訊息會被立刻清掉（已確認是 bug）。
  - 付費方案的價格、購買方式和價值都沒有說明。
  - 開發用的字串「Licensing is not configured in this build」會直接出現在使用者畫面上。

台灣使用者還有一個**會直接卡住**的問題：HubSpot 匯出時，欄位標題的語言預設跟帳號語言相同（VERIFIED，HubSpot KB「Export records」）。但工具目前只認得英文欄位名，所以中文介面的帳號匯出後，很可能一開始就出現「No "Record ID" column found」。

---

## 2. 問題清單（依優先級排序）

### P0：上市前必須修（會誤導使用者，或讓目標使用者無法完成任務）

| # | 問題 | 證據 | 建議 |
|---|---|---|---|
| P0-1 | **缺欄位時，分數變高，KPI 顯示「0」。** A1／A2 沒有評估時，分數從 85 升到 89，「marketing contacts to downgrade」顯示 0，「estimated monthly saving」也顯示 0。原因是 `penalty` 只計算已評估的檢查，`removable` 也只來自 A1。黃色的 not-evaluated 提示在 KPI 卡片**下方**，使用者先看到的是「0」。 | S3 | 只要 A1 沒有評估，「可降級」和「節省」兩張 KPI 就改成「—／未檢查」，並附原因連結。分數卡片標示「部分分數：已檢查 4/6 項」，或在 A1 缺少時乾脆不顯示分數。涵蓋率橫幅放在 KPI **上方**。 |
| P0-2 | **授權失敗沒有任何回饋。** `unlock` 的處理程序先呼叫 `setError("License not accepted…")`，接著呼叫 `render()`。`render()` 成功時會執行 `setError("")`，錯誤訊息因此立刻被清空。Playwright 實測：輸入 `abc` 並按 Unlock 後，`#error` 是空字串。 | S5；`web/app.js` 的 `render()` 與 `unlock` 處理程序 | 授權錯誤改用獨立的 `#license-msg`（放在授權欄位旁），不要和檔案錯誤共用 `#error`。成功時也要顯示確認訊息。這是產品 bug，交給實作的 agent 修正。 |
| P0-3 | **中文介面的 HubSpot 帳號會卡在第一步。** 匯出對話框的「Language of column headers」預設是帳號語言，而且預設屬性的標題會被翻譯（VERIFIED，KB「Export records」）。`engine/mapping.js` 只有英文別名，中文標題的確切字樣 UNVERIFIED。 | S4（目前遇到的錯誤畫面）；`mapping.js` | (a) 上線前，在 onboarding 步驟明確寫「Language of column headers 選 English」。(b) 錯誤訊息要偵測「標題看起來不是英文」，並給出同樣的指示。(c) 等到從真實的 zh-TW 匯出檔驗證中文標題後，再加入 zh-TW 別名；在那之前**不要**猜。 |
| P0-4 | **沒有匯出教學，而且官方的匯出流程會產生工具不接受的檔案。** HubSpot 用 email 寄下載連結；超過 2 MB 的 CSV 會自動壓縮成 zip；預設只匯出「Properties and associations in your view」（以上皆 VERIFIED，KB「Export records」）。所以使用者常會：拿到 zip、只有目前檢視的欄位、或選了 XLSX 格式。`accept=".csv"` 會讓 zip 在檔案選擇器裡直接看不到，拖放 zip 也沒有專門的錯誤訊息。 | S1；`index.html` 的 `<details>` 預設是收合的 | 新增「步驟 1：從 HubSpot 匯出」的編號步驟（見 §4.3），首次使用時預設展開。對 `.zip`、`.xlsx`、`.xls` 給出專門的錯誤訊息（見 §4.8）。 |

### P1：公開上市前應該修（理解、信任、轉換）

| # | 問題 | 證據 | 建議 |
|---|---|---|---|
| P1-1 | **術語太多。** 包括 A1–A6 代碼、A5 標題裡的內部名稱「lifecyclestage, hubspot_owner_id」、「Priority」與「High／Medium／Low」的意思、「health score (heuristic)」。 | S2 | 每個檢查都用白話標題、一句「為什麼重要」和一段「怎麼在 HubSpot 修」（見 §4.6）。代碼只放在小字裡，方便客服對照。 |
| P1-2 | **「Share」欄位的分母不一致。** A1／A2／A4 除以行銷聯絡人數，A3／A5 除以全部聯絡人數，A6 除以自訂屬性數（顯示 30.0%）。使用者會誤以為 A6 的問題最嚴重。 | S2 的 A6 那一列 | 拿掉「Share」欄，改成一句完整的話，例如「60 of 2,4xx marketing contacts (2.5%)」，或「3 of 10 custom properties」。 |
| P1-3 | **A3 的「Affected 120」容易誤解。** 120 是所有重複群組裡的**全部**紀錄，真正多出來、需要合併掉的是 `extra_records`。而且免費版移除了 `groups`，ID 只是一串平攤的清單，看不出誰和誰重複。 | S2 | 顯示「N groups · M extra records」。免費版至少顯示 1–3 組完整的群組作為範例。 |
| P1-4 | **沒有「下一步」的操作指引。** 「What to do」只有一句話，例如「Set as non-marketing contacts.」。在 390px 寬度下，這一欄完全在畫面外（表格寬 471px、容器寬 358px，需要水平捲動，而且沒有提示）。 | S2；`results_390_full.png` | 改成每個檢查一張卡片：白話說明、步驟化的修正方法、範例 ID 與複製按鈕（見 §4.5、§4.6）。 |
| P1-5 | **範例 Record ID 不知道怎麼用。** 10 個 ID 用等寬字型擠在一起，而且會被斷在數字中間（`word-break:break-all`，例如「1033 / 6」）。沒有複製按鈕，也沒有說明如何在 HubSpot 用 ID 找到聯絡人（UNVERIFIED：index 是否支援以 Record ID 篩選「is any of」）。 | S2 | 改成 `word-break: normal`，ID 之間用「, 」分隔。加上「Copy IDs」按鈕。說明文字只寫已驗證的部分，沒驗證的標 UNVERIFIED，等 4G 實測後再補。 |
| P1-6 | **節省金額的呈現。** 「0.6」沒有幣別、也沒有說明是不是「每月」。「(your currency)」讀起來很奇怪。另外沒有提到 HubSpot 的方案可能是**按級距**購買行銷聯絡人；60 個聯絡人可能完全不會改變帳單（級距 UNVERIFIED，KB 沒有寫明）。 | S2 | 讓使用者選幣別（純顯示用）。標籤改成「estimated per month, at the price you entered」。加上一行級距提醒（見 §4.7），文案不得寫出任何具體級距數字。 |
| P1-7 | **A1 與 HubSpot 內建工具重疊，但頁面沒有說。** HubSpot 的「Clean up contacts」工具預設就會顯示 unsubscribed 與 bounced 群組（VERIFIED，KB「Set contacts as non-marketing」）。不說清楚，反而會傷害信任。 | KB | 在 A1 的修正步驟中，直接推薦 HubSpot 內建的 Clean up contacts。本工具的價值定位改為：一次看完 6 項檢查、可以交給客戶的報告、檔案不離開電腦。 |
| P1-8 | **免費／付費區塊。** 有以下幾個問題：開發用字串「(Licensing is not configured in this build.)」會給使用者看到；沒有價格、沒有購買方式、沒有說明「完整清單」能拿來做什麼；最顯眼的按鈕是對行銷人員沒有用的「Download results (JSON)」；「Download fix list (CSV)」是灰色的，卻沒有說明原因；授權欄位在付費之前就一直顯示。 | S2 | 照 §4.9 的文案重做。JSON 改成次要的文字連結（「for developers」）。授權欄位收在「Already have a key?」裡。開發字串只能在開發版顯示。 |
| P1-9 | **「Notes on your file」藏起了影響正確性的資訊。** 「unparsable engagement dates (30)」的字很小、顏色很淡。但根據 `audit.js` 的邏輯：日期解析失敗時，會退回用 Create date 判斷，可能把**有互動**的聯絡人誤算進 A2。 | S2；`audit.js` 的 A2 | 用警告樣式顯示，並寫明影響範圍（見 §4.8 的 W2）。是否修改 engine 的退回邏輯，交給 engine 負責人決定。 |
| P1-10 | **無障礙（a11y）：輔助技術的通知。** `aria-live="polite"` 套在整個 results 區段上，而且價格欄位每打一個字就重新 render 一次，螢幕閱讀器可能反覆朗讀整張表，也可能完全不朗讀（因為區段原本是隱藏的）。上傳後焦點也不會移動。 | `index.html`、`app.js` | 用一個專門的 `role="status"` 元素，只朗讀一句摘要（見 §4.10）。完成後把焦點移到結果的 `<h2 tabindex="-1">`。價格欄位改成 `change` 事件，或加上 300 ms 的 debounce。 |
| P1-11 | **無障礙：對比與狀態。** 輸入框與拖放區的邊框 `#e2e2dc` 在白底上的對比約 1.3:1（計算值），不符合 WCAG 1.4.11 要求的 3:1。檔案讀取時沒有任何「分析中」的狀態，也不顯示檔名。 | S1；計算後樣式 | 邊框色改為 `≥ 3:1`（例如 `#8a8a82`）。拖放區下方顯示「檔名 · N 列 · 分析中…／完成」。 |
| P1-12 | **代理商報告無法直接交付。** 缺少以下幾項：列印用 CSS（現在會把上傳區、輸入框、授權區都印出來）；報告標題、客戶或帳號名稱、稽核日期（`as_of` 有計算出來但沒有顯示）；說明用到了哪些欄位；「Print / Save as PDF」按鈕。 | 原始碼（沒有 `@media print`） | 參考 §4.11 的報告區塊：加上 `@media print` 並隱藏輸入區，加入選填的「Report for（客戶名稱）」欄位，只存在記憶體中。 |
| P1-13 | **沒有繁體中文介面。** 目標使用者包含台灣，但 PRD 已經把多語系介面列為 v0.1 不做。 | PRD §4 | 至少把 onboarding、各檢查說明、錯誤訊息提供 EN／zh-TW 切換。文案見 §4，全部以字串表的形式提供。 |
| P1-14 | **PRD F2 的「欄位對應報告」沒有做出來。** PRD 要求列出找到與缺少的欄位，但 UI 只在有檢查無法評估時才提到缺欄位。 | PRD F2 對照 S2 | 加入 §4.4 的「欄位檢查」清單，找到的打勾，缺少的打叉。 |

### P2：可以排在後面做

- **P2-1：同一個檔案無法重新上傳。** 原因是 `<input type=file>` 的值沒有重設，選同一個檔案不會觸發 `change`。在 `readFile` 之後設定 `e.target.value = ""` 即可。
- **P2-2：文字編碼。** 以 `readAsText(file, "utf-8")` 讀取檔案。如果使用者先用 Excel 開啟並另存，台灣 Windows 可能會存成 Big5／CP950，中文姓名和公司名稱會變成亂碼，影響 A3 的重複判斷。Excel 另存是否也會改變 ID 或日期格式，目前 UNVERIFIED。onboarding 要提醒「不要先用 Excel 開啟再存檔」。偵測到大量 `�` 時，要給出警告（見 §4.8 的 W3）。
- **P2-3：天數欄位缺少驗證回饋。** 設定了 `min=30`，但輸入 10 時會被靜默改成 30。應該顯示提示。
- **P2-4：表格語意。** 缺少 `<caption>`、`scope="col"`。嚴重度目前用顏色加文字表示，這部分合格。改成卡片式之後，這一項就不適用了。
- **P2-5：深色模式。** 目前看起來正常（S7）。改版後需要重新檢查對比。
- **P2-6：首屏。** 在 1366×900 下，第一個結果在首屏內看得到（S2）。在 768／390 寬度下，結果會在首屏下方，需要搭配 P1-10 的焦點移動和捲動。
- **P2-7：landing 頁的定價表。** `site/index.html` 寫著「$[49]」等帶方括號的測試價格，上市前要替換。App 頁和 landing 頁的價格要一致。

---

## 3. 驗證狀態（HubSpot 相關事實）

| 事實 | 狀態 | 來源 |
|---|---|---|
| 匯出流程：CRM > Contacts → View settings（view configuration icon）→ Sharing → Export；可以選 File format、Export name、Language of column headers；Customize 有「Properties and associations in your view」（預設）／「All properties on records」等選項；以 email 寄送下載連結；CSV 超過 2 MB 會自動壓縮成 zip | VERIFIED（官方 KB，2026-11-30 取得；UI 可能隨改版變動） | https://knowledge.hubspot.com/import-and-export/export-records |
| 欄位標題語言預設為帳號語言，預設屬性的標題會被翻譯 | VERIFIED | 同上 |
| 在 index 勾選聯絡人 → More → Set as non-marketing contacts；生效時間是下一個 update date；方案級距不會自動調降，要等到續約日 | VERIFIED | https://knowledge.hubspot.com/records/set-contacts-as-non-marketing |
| Clean up contacts 工具的路徑（帳號名稱 > Account & Billing > Marketing Contacts > Clean up contacts），預設列出 unsubscribed／bounced 群組；以 workflow「Set marketing contact status」處理需要 Pro／Enterprise | VERIFIED | 同上 |
| 「Marketing contact until next update」屬性的意義 | VERIFIED | https://knowledge.hubspot.com/records/marketing-contacts |
| 行銷聯絡人按什麼級距購買 | UNVERIFIED（上述兩篇 KB 都沒有寫） | — |
| 合併重複聯絡人、Manage duplicates 工具的路徑 | UNVERIFIED（本次沒有查證） | — |
| 封存（archive）自訂屬性的路徑 | UNVERIFIED | — |
| 在 contacts index 以 Record ID 批次篩選 | UNVERIFIED | — |
| 中文介面下各欄位標題的確切中文字樣 | UNVERIFIED | — |

以上三個 KB 網址，應該由負責 4G 的 agent 補登到 `research/16_SOURCE_LOG.md`（本審查沒有修改該檔案）。

建議：A1 名單中，如果有聯絡人的「Marketing contact until next update = Yes」，代表已經排定降級，不應該再算進可節省的人數。將來可以把這個欄位加進匯出清單；這屬於 engine 的範圍，這裡只先記錄。

---

## 4. App 頁面重新設計規格

### 4.1 區段順序

1. **Header：** 產品名稱、一句價值說明、隱私徽章、語言切換（EN／中文）。
2. **步驟 1：從 HubSpot 匯出。** 編號步驟加欄位清單。首次使用時預設展開；載入檔案後自動收合。
3. **步驟 2：選擇檔案。** 拖放區加上檔名與狀態列。
4. **步驟 3（選填）：設定。** 每 1,000 位的單價與幣別、不活躍天數、報告對象名稱。
5. **欄位檢查（Column check）：** 找到／缺少的欄位，以及因此無法執行的檢查。
6. **摘要：** 涵蓋率橫幅（放在最前面）→ 4 張 KPI 卡 → 分數說明。
7. **發現事項（Findings）：** 依優先級排序的卡片，每張包含白話標題、為什麼重要、數字、怎麼修、範例 ID。
8. **節省金額怎麼算：** 公式、生效時間、級距提醒。
9. **完整清單與修正檔：** 免費／付費面板。
10. **報告動作：** Print / Save as PDF、Download fix list、Download raw results (JSON)（列為次要）。
11. **Footer：** 非 HubSpot 官方工具、engine 版本、稽核日期、「結果為估計值」。

### 4.2 Header 與隱私

| 元素 | EN | zh-TW |
|---|---|---|
| H1 | Contact Audit for HubSpot | HubSpot 聯絡人健檢 |
| 副標 | Find marketing contacts you pay for but can't email, plus duplicates and data gaps. | 找出你付了費卻寄不到信的行銷聯絡人，以及重複與資料缺漏。 |
| 隱私徽章 | Runs only in this browser. Your file is not uploaded anywhere — this page is blocked from making network requests. | 只在這個瀏覽器裡執行。你的檔案不會上傳到任何地方，這個頁面已被設定為無法發出網路請求。 |
| 隱私補充（可展開） | The report shows record IDs and counts, not names or emails. Nothing is saved after you close the tab. | 報告只顯示紀錄 ID 和數量，不顯示姓名或 email。關閉分頁後，不會留下任何資料。 |

註：「不保存資料」的依據是 PRD 的非功能需求和 AC6 建置檢查。文案不要寫「100% 安全」之類無法證明的說法。

### 4.3 步驟 1：從 HubSpot 匯出

標題：**Step 1 — Export your contacts from HubSpot**／**步驟 1：從 HubSpot 匯出聯絡人**

| # | EN | zh-TW | 狀態 |
|---|---|---|---|
| 1 | In HubSpot, go to **CRM > Contacts** and open the **All contacts** view. | 在 HubSpot 進入 **CRM > Contacts（聯絡人）**，打開 **All contacts（所有聯絡人）** 檢視。 | VERIFIED（KB 用的是「All [records]」，我們代入 contacts；「All contacts」是推論出的字樣） |
| 2 | Open **View settings** (the settings icon at the top right), then choose **Export**. | 點右上角的檢視設定圖示，打開 **View settings**，再選 **Export（匯出）**。 | VERIFIED |
| 3 | Set **File format** to **CSV**. | **File format** 選 **CSV**。 | VERIFIED（可以選格式；預設值 UNVERIFIED） |
| 4 | Set **Language of column headers** to **English**. *(This tool reads English column names.)* | **Language of column headers（欄位標題語言）** 請選 **English**。*（本工具目前只認得英文欄位名稱。）* | VERIFIED |
| 5 | Click **Customize** and choose **All properties on records** — or make sure your view includes the columns listed below. | 點 **Customize**，選 **All properties on records（紀錄的所有屬性）**；或者確認你的檢視包含下面列出的欄位。 | VERIFIED |
| 6 | Click **Export**. HubSpot emails you a download link. Large files arrive as a **.zip** — unzip it first and use the **.csv** inside. | 點 **Export**。HubSpot 會用 email 寄下載連結給你。較大的檔案會是 **.zip**，請先解壓縮，再使用裡面的 **.csv**。 | VERIFIED（超過 2 MB 的 CSV 會自動壓縮） |
| 7 | Don't open and re-save the file in Excel before using it here — this can change IDs, dates or Chinese characters. | 使用前請不要先用 Excel 開啟再存檔，這可能改變 ID、日期或中文字。 | 預防性提醒；Excel 的實際影響 UNVERIFIED |
| — | You need **Export** permission in HubSpot. If you don't see Export, ask your HubSpot admin. | 你需要 HubSpot 的 **Export（匯出）** 權限。如果看不到 Export，請洽你的 HubSpot 管理員。 | VERIFIED |

**欄位清單**（用表格呈現，每個欄位對應它支援的檢查）：

| Column (English header) | 用途（zh-TW） | Needed for |
|---|---|---|
| Record ID | 必要：用來辨識每一筆紀錄 | All |
| Marketing contact status | 判斷是不是計費的行銷聯絡人 | A1, A2, A4 |
| Unsubscribed from all email | 是否已退訂所有 email | A1 |
| Email hard bounce reason | 是否硬退信 | A1 |
| Last marketing email open date／Last marketing email click date／Last activity date | 最後互動時間 | A2 |
| Create date | 從未互動者的建立時間 | A2 |
| Email | 判斷重複、無效信箱 | A3, A4 |
| First name, Last name, Company name | 以姓名加公司判斷重複 | A3 |
| Lifecycle stage, Contact owner | 關鍵欄位的填寫率 | A5 |
| Any custom properties | 低使用率的自訂屬性 | A6 |

### 4.4 步驟 2：選檔、狀態，以及欄位檢查

- **拖放區：**
  - EN：「**Drop your contacts .csv here** · or **choose a file**」
  - zh-TW：「**把聯絡人 .csv 拖到這裡** · 或 **選擇檔案**」
  - 「choose a file」改成真正的 `<button>`。
- **狀態列**（`role="status"`）：
  - 分析中：
    - EN「Reading *contacts.csv*…」
    - zh-TW「正在讀取 *contacts.csv*…」
  - 完成：
    - EN「*contacts.csv* · 3,061 contacts · checked in 0.4 s」
    - zh-TW「*contacts.csv* · 3,061 位聯絡人 · 0.4 秒完成」
- **欄位檢查：**
  - 標題：EN「**Column check — 12 of 15 found**」／zh-TW「**欄位檢查：找到 15 個中的 12 個**」
  - 內容：找到的欄位打勾；缺少的打叉，並附上「Adds check: …／可啟用：…」。

### 4.5 摘要區

**涵蓋率橫幅**（只要有任何檢查沒有執行就顯示，放在 KPI 上方）：
- EN：「**4 of 6 checks ran.** We couldn't check *unsubscribed/bounced contacts* and *inactive contacts* because your file is missing some columns. The numbers below do not include them. [Show what to add]」
- zh-TW：「**6 項檢查中執行了 4 項。** 因為檔案缺少部分欄位，無法檢查「*已退訂／硬退信*」和「*長期不活躍*」，下方數字不包含這兩項。[查看需要補哪些欄位]」

**KPI 卡片：**

| 卡片 | EN 標籤 | zh-TW 標籤 | A1 未執行時 |
|---|---|---|---|
| 1 | Marketing contacts you can likely downgrade | 可考慮降級的行銷聯絡人 | 「— not checked／— 未檢查」 |
| 2 | Estimated saving per month, at your price | 依你輸入的單價，每月預估可省 | 「— not checked／— 未檢查」；沒有輸入單價時，顯示「Enter your price to estimate／輸入單價後估算」 |
| 3 | Contact health score | 聯絡人健康分數 | 「Partial — 4/6 checks／部分分數：4/6 項」 |
| 4 | Contacts checked | 已檢查的聯絡人 | 不變 |

**分數說明**（放在分數卡片下方，或用 tooltip 加展開說明）：
- EN：「A rough indicator from 0 to 100, calculated by this tool: it starts at 100 and goes down for each issue, more for high-priority issues and for issues affecting a larger share of contacts. It is not a HubSpot metric and not a benchmark against other companies.」
- zh-TW：「這是本工具計算的粗略指標（0–100）：從 100 分開始，每發現一項問題就扣分；高優先級的問題、影響比例越高的問題，扣得越多。這不是 HubSpot 的官方指標，也不是和其他公司比較的結果。」

**優先級說明**（在 findings 標題旁）：
- EN：「**High** = costs you money or breaks sending now. **Medium** = worth reviewing. **Low** = housekeeping.」
- zh-TW：「**高**＝目前就在花錢，或影響寄送。**中**＝值得檢查。**低**＝例行整理。」

### 4.6 各項檢查的白話說明與「在 HubSpot 怎麼修」

卡片格式如下。代碼放在右上角小字（例如「Check A1」），方便客服對照。

```
[High] Marketing contacts that can't receive email                Check A1
60 of 2,4xx marketing contacts (2.5%)
Why it matters: …
How to fix in HubSpot: 1. … 2. …
Example record IDs (10 of 60): 10013, 10020, …   [Copy IDs]
```

#### A1：無法收信的行銷聯絡人
- **標題：**
  - EN：Marketing contacts that can't receive email
  - zh-TW：收不到信的行銷聯絡人
- **為什麼重要：**
  - EN：These contacts unsubscribed from all email or their address hard-bounced, so your marketing emails can't reach them — but as marketing contacts they still count toward your billed contact tier.
  - zh-TW：這些聯絡人已經退訂所有 email，或信箱已經硬退信，所以行銷信寄不到他們。但只要他們還是「行銷聯絡人」，就仍然計入你的計費方案。
- **怎麼修：**
  - EN：
    1. Easiest: in HubSpot go to your account name > **Account & Billing** > **Marketing Contacts**, click **Clean up contacts**. The unsubscribed and bounced groups are listed there by default. Review, click **Continue**, then **Schedule changes**.
    2. Or in **CRM > Contacts**, select the contacts, click **More** > **Set as non-marketing contacts**, then confirm.
    3. The change takes effect on your next marketing-contact update date. Your contact tier is not lowered automatically; it can change at renewal.
  - zh-TW：
    1. 最簡單的做法：在 HubSpot 點帳號名稱 > **Account & Billing** > **Marketing Contacts**，點 **Clean up contacts**。退訂與退信的群組預設就會列出來。確認後點 **Continue**，再點 **Schedule changes**。
    2. 或者在 **CRM > Contacts** 勾選聯絡人，點 **More** > **Set as non-marketing contacts**，然後確認。
    3. 變更會在下一個「行銷聯絡人更新日」生效。方案級距不會自動調降，要到續約時才可能調整。
  - 狀態：VERIFIED（KB「Set contacts as non-marketing」）。

#### A2：長期沒有互動的行銷聯絡人
- **標題：**
  - EN：Marketing contacts with no engagement in {N} days
  - zh-TW：超過 {N} 天沒有互動的行銷聯絡人
- **為什麼重要：**
  - EN：No email open, click or recorded activity in this period (or, if never engaged, created before it). They may still be valuable — this is a judgement call, not an automatic removal.
  - zh-TW：在這段期間內沒有開信、點擊或活動紀錄；從未互動的聯絡人，則是在這段期間之前就建立的。他們仍然可能有價值，所以這需要你自己判斷，不是自動刪除的名單。
- **怎麼修：**
  - EN：
    1. Decide with your team whether to try a re-engagement email first.
    2. For contacts you decide to drop, set them as non-marketing (same steps as above).
    3. Not counted in the savings estimate.
  - zh-TW：
    1. 先和團隊決定是否要先寄一封喚回信。
    2. 決定不保留的聯絡人，設為非行銷聯絡人（步驟同上）。
    3. 這一項不計入節省金額。
  - 狀態：設為非行銷聯絡人的步驟 VERIFIED。「是否先寄喚回信」屬於建議，不是事實陳述。

#### A3：重複的聯絡人
- **標題：**
  - EN：Duplicate contacts
  - zh-TW：重複的聯絡人
- **數字：**
  - EN：「{G} groups · {M} extra records」
  - zh-TW：「{G} 組 · 多出 {M} 筆」
- **為什麼重要：**
  - EN：The same person appears more than once (same email — including Gmail dot and +tag variants — or same name and company). Duplicates can inflate your marketing contact count and split activity history.
  - zh-TW：同一個人出現不只一次：email 相同（包含 Gmail 的點號與 +tag 變化），或姓名加公司相同。重複會讓行銷聯絡人數量灌水，活動紀錄也會分散在不同筆資料上。
- **怎麼修：**
  - EN：Open the records in each group and merge them in HubSpot, keeping the record with the most history. Check name+company matches by eye — they can be different people.
  - zh-TW：打開每一組的紀錄，在 HubSpot 中合併，保留歷史最完整的那一筆。以「姓名加公司」比對出來的組別，請人工確認，因為可能是不同的人。
  - 狀態：HubSpot 合併功能的確切路徑 **UNVERIFIED**。4G 實測前，文案不要寫按鈕名稱。
- 原本的「keep the oldest record」建議**拿掉**，因為它沒有依據，最舊的紀錄不一定是最完整的。

#### A4：無效或角色型信箱
- **標題：**
  - EN：Invalid or shared-inbox email addresses
  - zh-TW：無效或共用信箱（如 info@）
- **為什麼重要：**
  - EN：Addresses that are not valid email format, or role inboxes such as info@ or sales@. Invalid ones can't receive mail; role inboxes often reach no single person.
  - zh-TW：格式不正確的 email，或 info@、sales@ 這類角色信箱。格式錯誤的收不到信；角色信箱通常沒有特定的負責人在看。
- **怎麼修：**
  - EN：Correct typos where you know the right address. For role inboxes, decide whether they should stay marketing contacts.
  - zh-TW：知道正確地址的，就修正錯字。角色信箱請判斷是否還要保留為行銷聯絡人。
  - 狀態：一般建議，沒有 HubSpot 的操作路徑。
- 注意：格式檢查只是本工具自己的規則，**不代表**真的寄得到或寄不到。文案不能寫成「這些信箱已確認無效」。

#### A5：缺少關鍵欄位
- **標題：**
  - EN：Contacts missing lifecycle stage or owner
  - zh-TW：缺少生命週期階段或負責人的聯絡人
- **補充一行：**
  - EN：「Lifecycle stage filled: 98.9% · Contact owner filled: 100%」
  - zh-TW：「生命週期階段填寫率 98.9% · 負責人填寫率 100%」
- **為什麼重要：**
  - EN：Without these, contacts fall out of reports, lists and assignment rules.
  - zh-TW：缺少這些欄位，聯絡人就會從報表、名單和分派規則中漏掉。
- **怎麼修：**
  - EN：Fill them in bulk (for example by editing the records or re-importing with Record ID), and consider making them required where contacts are created.
  - zh-TW：批次補上這些欄位（例如直接編輯紀錄，或用 Record ID 重新匯入更新），並考慮在建立聯絡人的地方設為必填。
  - 狀態：以 Record ID 匯入更新的具體步驟 **UNVERIFIED**。
- 標題中**不要**出現 `lifecyclestage`、`hubspot_owner_id` 這類內部名稱。

#### A6：很少使用的自訂屬性
- **標題：**
  - EN：Custom properties almost never filled
  - zh-TW：幾乎沒有使用的自訂屬性
- **數字：**
  - EN：「3 of 10 custom properties are filled on under 1% of contacts」
  - zh-TW：「10 個自訂屬性中，有 3 個的填寫率低於 1%」
- **為什麼重要：**
  - EN：Unused fields clutter forms, filters and reports. This only looks at the columns in your export.
  - zh-TW：沒在用的欄位會讓表單、篩選和報表變得雜亂。本項只檢查匯出檔裡有的欄位。
- **怎麼修：**
  - EN：Check with your team that the property isn't used elsewhere (forms, workflows, integrations) before hiding or archiving it.
  - zh-TW：隱藏或封存屬性之前，先和團隊確認它沒有在其他地方使用（表單、workflow、整合）。
  - 狀態：封存屬性的路徑 **UNVERIFIED**。

**範例 ID 的說明**（在每張卡片的 ID 下方）：
- EN：「These are HubSpot Record IDs. To find a contact, search or filter by Record ID in HubSpot.」
- zh-TW：「這些是 HubSpot 的 Record ID（紀錄 ID）。在 HubSpot 中搜尋或篩選 Record ID，就能找到對應的聯絡人。」
- 狀態：在 index 以 Record ID 篩選的確切做法 **UNVERIFIED**，4G 需要實測。

### 4.7 節省金額怎麼算

- **標題：**
  - EN：How the saving estimate works
  - zh-TW：節省金額怎麼算
- **內文：**
  - EN：「Estimate = {removable} contacts ÷ 1,000 × {price} {currency} per month — the price you entered, nothing else. Only contacts that can't receive email (A1) are counted. Before you rely on it: (1) HubSpot applies non-marketing changes on your next marketing-contact update date; (2) your contact tier is not lowered automatically — it can change at renewal; (3) if your plan sells marketing contacts in blocks, a small reduction may not change your bill at all. Check your HubSpot invoice or contract.」
  - zh-TW：「預估金額 ＝ {removable} 位 ÷ 1,000 × 每月 {price} {currency}。只使用你輸入的單價，沒有其他假設，也只計算收不到信（A1）的聯絡人。依賴這個數字之前，請注意三件事：(1) HubSpot 會在下一個行銷聯絡人更新日套用非行銷的變更；(2) 方案級距不會自動調降，要到續約時才可能調整；(3) 如果你的方案是以固定區塊購買行銷聯絡人，少量減少可能完全不會改變帳單。請以你的 HubSpot 帳單或合約為準。」
- **單價欄位標籤：**
  - EN：「What you pay per 1,000 marketing contacts per month (optional)」
  - zh-TW：「你每月每 1,000 位行銷聯絡人支付的金額（選填）」
  - 輔助文字：EN「Find it on your HubSpot invoice or contract.」／zh-TW「可以在 HubSpot 帳單或合約上找到。」
- 第 (1)、(2) 點已有 KB 依據（VERIFIED）。第 (3) 點是有條件的提醒（「if」），不能寫成事實，也不能寫出具體級距。

### 4.8 錯誤與警告訊息

| 代碼 | 觸發條件 | EN | zh-TW |
|---|---|---|---|
| E1 | 拖入 `.zip` | This is a .zip file. HubSpot zips large exports — unzip it first, then choose the .csv file inside. | 這是 .zip 壓縮檔。HubSpot 會把較大的匯出檔壓縮，請先解壓縮，再選擇裡面的 .csv 檔。 |
| E2 | 拖入 `.xlsx`／`.xls` | This is an Excel file. Please export again from HubSpot with File format set to CSV. | 這是 Excel 檔。請回到 HubSpot 重新匯出，並把 File format 設為 CSV。 |
| E3 | 空檔，或不是 CSV | This file looks empty or isn't a CSV. Please choose the .csv file you exported from HubSpot. | 這個檔案看起來是空的，或不是 CSV。請選擇從 HubSpot 匯出的 .csv 檔。 |
| E4 | 找不到 Record ID，但標題含有 CJK 字元 | We couldn't find the "Record ID" column. Your column names seem to be in another language — export again and set **Language of column headers** to **English**. | 找不到「Record ID」欄位。你的欄位名稱看起來不是英文，請重新匯出，並把 **Language of column headers** 設為 **English**。 |
| E5 | 找不到 Record ID（其他情況） | We couldn't find the "Record ID" column. Export again and include Record ID (choosing **All properties on records** includes it). | 找不到「Record ID」欄位。請重新匯出，並包含 Record ID（選擇 **All properties on records** 就會包含）。 |
| E6 | 檔案超過 200 MB | This file is larger than 200 MB, which is too big to check in the browser. Try exporting only the columns listed in Step 1. | 檔案超過 200 MB，無法在瀏覽器中檢查。請試著只匯出步驟 1 列出的欄位。 |
| E7 | 讀檔失敗 | The file couldn't be read. If it's open in another program, close it and try again. | 無法讀取檔案。如果它正在其他程式中開啟，請先關閉再試一次。 |
| L1 | 授權碼格式錯誤 | That doesn't look like a complete license key. Copy the whole key from your purchase email and paste it again. | 這看起來不是完整的授權碼。請從購買確認信中複製完整的授權碼，再貼上一次。 |
| L2 | 簽章不符 | This key isn't valid for this tool. Check you copied it exactly, or contact us at [support]. | 這組授權碼不適用於本工具。請確認複製正確，或聯絡 [support]。 |
| L3 | 授權碼過期 | This key expired on {date}. | 這組授權碼已在 {date} 到期。 |
| L-ok | 驗證成功 | License active — full lists and the fix file are unlocked. | 授權已啟用：完整清單與修正檔已解鎖。 |
| W1 | 有檢查未執行 | 見 §4.5 的涵蓋率橫幅 | 同左 |
| W2 | 有無法解析的日期 | {n} engagement dates couldn't be read. Contacts with unreadable dates may be wrongly counted as inactive in "No engagement" — check a few before acting. | 有 {n} 個互動日期無法判讀。這些聯絡人可能在「沒有互動」一項中被誤判為不活躍，處理前請先抽查幾筆。 |
| W3 | 內容含有大量亂碼 | Some text looks garbled — the file may have been re-saved in another program. Duplicate checks by name may be affected. | 部分文字看起來是亂碼，檔案可能被其他程式另存過，以姓名比對重複的結果可能受到影響。 |
| W4 | 有重複的 Record ID 或缺少 ID 的列 | {n} rows were skipped (missing or repeated Record ID). | 已略過 {n} 列（缺少或重複的 Record ID）。 |

註：E1、E2、E4、W3 需要在 `app.js`／engine 中新增偵測邏輯，交給實作的 agent 處理。

### 4.9 免費／付費面板

- **標題：**
  - EN：Get the full lists
  - zh-TW：取得完整名單
- **免費版說明：**
  - EN：「You're using the free audit: counts for every check and up to 10 example record IDs each.」
  - zh-TW：「你正在使用免費健檢：每項檢查都有數量，並各提供最多 10 個範例紀錄 ID。」
- **付費內容**（條列）：
  - EN：
    - Every affected record ID, grouped by check (duplicates shown in their groups).
    - A fix list (CSV: Record ID + issue) to work through in HubSpot.
    - A printable report you can hand to a client or manager.
  - zh-TW：
    - 每項檢查的所有紀錄 ID（重複的聯絡人按組列出）。
    - 修正清單（CSV：Record ID 加問題代碼），可在 HubSpot 中逐一處理。
    - 可列印、可交給客戶或主管的報告。
- **價格列：**
  - EN：「{price} one-time for one HubSpot account」
  - zh-TW：「單一 HubSpot 帳號，一次付費 {price}」
  - 價格與 landing 頁共用同一個常數。**目前尚未決定價格**，不可以寫「$[49]」這種佔位字串上線。
- **CTA：**
  - EN：「Get a license」
  - zh-TW：「購買授權」
  - 購買平台由人決定（AGENTS.md：金流與帳號建立都需要人工授權）。CTA 連到 landing 頁的購買說明。
- **次要連結：** EN「Already have a key?」／zh-TW「已經有授權碼？」，點開後才顯示授權欄位。
- **鎖定的按鈕說明：**
  - EN：「Fix list (CSV) — included with a license」
  - zh-TW：「修正清單（CSV）：購買授權後提供」
- **JSON 下載：** 改成文字連結。EN「Download raw results (JSON, for developers)」／zh-TW「下載原始結果（JSON，給開發人員）」。
- **退款與保證：** 不寫，除非人已經決定政策。不要寫任何「保證可省 X」之類的文字。
- 開發版字串「Licensing is not configured in this build」只能在 `PUBLIC_KEY_JWK` 為 null 時以 console 輸出，不能出現在 UI 上。

### 4.10 無障礙規格

- 新增 `<p id="status" role="status" class="visually-hidden">`。完成後只朗讀一句：
  - EN：「Audit complete: 6 of 6 checks ran, 4 issues found.」
  - zh-TW：「健檢完成：已執行 6 項檢查中的 6 項，發現 4 項問題。」
- 移除 results 區段上的 `aria-live`。
- 完成後焦點移到 `<h2 id="results-h" tabindex="-1">Results</h2>`。重新計算（價格、天數）時**不要**移動焦點。
- `#error` 保留 `role="alert"`，只用在檔案錯誤。授權訊息用 `aria-live="polite"`，放在授權欄位旁邊。
- 輸入框與拖放區的邊框對比要 ≥ 3:1。保留瀏覽器預設的 focus ring（S6 顯示目前清楚可見），或改成 `outline: 3px solid var(--accent)` 並加上 offset。
- 範例 ID 的「Copy IDs」按鈕，要用 `aria-label` 寫明是哪一項檢查。
- `<html lang>` 要隨語言切換改成 `en`／`zh-Hant-TW`。

### 4.11 代理商報告與列印

- **選填欄位：**
  - EN「Report for (client or account name, optional — stays in this browser)」
  - zh-TW「報告對象（客戶或帳號名稱，選填，只存在這個瀏覽器中）」
- **報告抬頭：**
  - EN「Contact audit for {name} · {as_of date} · {n} contacts · checks run: {k}/6」
  - zh-TW「{name} 聯絡人健檢 · {as_of 日期} · {n} 位聯絡人 · 已執行 {k}/6 項檢查」
- 新增 **Print / Save as PDF** 按鈕，呼叫 `window.print()`。
- **`@media print`：**
  - 隱藏 header 的說明、步驟 1–3、授權面板和按鈕。
  - 卡片不要跨頁斷開（`break-inside: avoid`）。
  - 使用黑白也能分辨的嚴重度標記（文字標籤，不只靠顏色）。
  - 頁尾印出「Not affiliated with HubSpot · results are estimates」。
- 免費版列印時，加一行 EN「Free audit — example IDs only」／zh-TW「免費健檢：僅含範例 ID」。
- 「white-label」功能在 landing 頁標示為 planned；在做出來之前，App 頁**不要**提到。

### 4.12 RWD

- Findings 改成卡片式，不用表格，就能解決 390px 下「What to do」被擠出畫面的問題。
- 斷點：
  - 寬度 ≥ 900px：KPI 4 欄
  - 600–900px：KPI 2 欄
  - 小於 600px：KPI 1 欄
- 拖放區在手機上的文案改成「Choose a file／選擇檔案」，不提拖放。
- 這個工具的實際使用情境以桌機為主，因為需要先從 HubSpot 下載檔案；手機只需要確保能讀、不跑版。

---

## 5. 給 4G（launch readiness）的檢查清單

- [ ] P0-1：A1 未執行時，KPI 顯示「未檢查」，分數標示「部分分數」；涵蓋率橫幅放在 KPI 上方（用 S3 的情境回歸測試）。
- [ ] P0-2：輸入錯誤授權碼時，看得到 L1–L3 的訊息（用 S5 的情境回歸測試）。
- [ ] P0-3：onboarding 第 4 步要求英文標題；E4 的偵測要能運作。如果取得真實的 zh-TW 匯出檔，記錄中文標題後再加入別名。
- [ ] P0-4：步驟 1 的教學上線；E1、E2 的偵測要能運作。
- [ ] 用真實的 HubSpot 試用帳號逐步驗證 §3 中所有 UNVERIFIED 的操作路徑，並更新文案與 `16_SOURCE_LOG.md`。帳號建立需要人工授權。
- [ ] 確認所有文案沒有出現無依據的準確率、節省金額或客戶成果。
- [ ] 用 NVDA 或 VoiceOver 實測一次上傳到結果的完整流程。
