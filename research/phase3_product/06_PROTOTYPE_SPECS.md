# 06 — 前兩名的 Prototype 規格

- 日期：2026-11-30。依據：`05_DIRECTION_SCORING.md`。兩個 prototype 都**只在本機以合成資料執行**；不註冊任何第三方帳號，不連線真實 API。

---

## P1（D4）：CRM 帳號健檢 — `pilot/phase3/crm_audit`

**一句話：** 讀取 HubSpot 帳號的匯出資料，找出造成多付費、寄送風險與資料髒亂的問題，產出排好優先順序的修正清單。

**目標客戶：** 使用 HubSpot Marketing Hub 的中小企業行銷或營運人員，以及代管 HubSpot 的代理商（每個客戶帳號跑一次）。
**對照產品：** Portal Audit 單次 US$139（A29），Dedupely 每月 US$32 起（A33）。

### 輸入
- 結構仿照 HubSpot CRM v3 公開文件的 JSON：`contacts`（`id`、`properties{...}`）、`properties`（`name`、`hubspotDefined`）、`workflows`、`lists`。
- 使用的欄位：`email`、`firstname`、`lastname`、`company`、`phone`、`lifecyclestage`、`hubspot_owner_id`、`hs_marketable_status`、`hs_email_optout`、`hs_email_hard_bounce_reason_enum`、`hs_email_last_open_date`、`hs_email_last_click_date`、`notes_last_updated`、`createdate`。
- **UNKNOWN：** 上述欄位名稱是依公開文件建模，**沒有用真實帳號驗證過**。workflow 的報名人數與錯誤數能否透過 API 取得也是 UNKNOWN，prototype 先以匯出欄位處理。

### 檢查項目
| ID | 檢查 | 嚴重度 | 產出 |
|---|---|---|---|
| A1 | 行銷聯絡人中，已退訂（`hs_email_optout`）或硬退信 | high | **可改為非行銷聯絡人的名單，加上預估節省金額** |
| A2 | 行銷聯絡人中，N 天（預設 365）沒有開信、點擊或互動 | medium | 同上（建議人工確認） |
| A3 | 重複聯絡人：email 正規化後相同；或姓名加公司相同 | high | 重複群組（只列 ID） |
| A4 | email 格式無效，或是角色信箱（info@、sales@）卻被設為行銷聯絡人 | medium | 名單 |
| A5 | 關鍵欄位缺漏：生命週期階段、負責人 | medium | 填寫率與名單 |
| A6 | 自訂屬性的填寫率 < 1%，屬於雜亂欄位 | low | 屬性清單 |
| A7 | 啟用中的 workflow 在 90 天內沒有任何報名，或錯誤率 > 5% | medium | workflow 清單 |
| A8 | 空的靜態名單，或 180 天內沒更新的名單 | low | 名單清單 |

### 輸出
- JSON 與 HTML 報告，內容包括：總分（0–100）、各檢查的影響筆數、優先順序、建議動作、預估節省。
- **預估節省：** 計算方式是「可移除的行銷聯絡人數 ÷ 1,000 × 使用者輸入的單價」。**不內建 HubSpot 的價格**，因為價格會變，而且沒有經過驗證。
- 修正用的 CSV：**只包含聯絡人 ID 與問題代碼**，可以直接匯回 HubSpot 進行批次處理。

### 資料安全
- 報告與 CSV **不包含 email、姓名、電話**，只有 ID 與統計數據。
- 全程在本機執行，不外送任何資料。

### 驗收標準
- 用合成帳號植入已知問題，**每一項檢查的 precision 與 recall 都 ≥ 0.95**。
- 5 萬筆聯絡人 < 10 秒。
- 遇到壞資料（缺欄位、日期格式錯誤、非 UTF-8）不當機，並在報告中記錄。
- 報告中沒有任何個資：用 evalcore 的 `no_pii` 檢查驗證。

---

## P2（D3）：AI 工作流回歸測試 — `pilot/phase3/evalcore` ＋ `evalgate`

**一句話：** 每次修改 prompt、模型、知識庫或 n8n 流程之後，自動重跑一組固定案例，找出「以前會、現在壞掉」的地方，並在 CI 中擋下有問題的修改。

**目標客戶：** 做 AI 應用的小團隊、n8n／Make 代理商，以及自建 AI 客服 bot 的公司（這也承接 D2 的利基）。
**對照產品：** Braintrust 每月 US$249（Q04）、LangSmith（Q05）、Promptfoo（開源，Q01）、n8n Evaluations（Q33）。
**差異化（假設，需要驗證）：**
1. **零設定的快照測試：** 先錄下目前的輸出，自動產生檢查，不必先寫測試。
2. **內建 AI 客服的安全檢查：** 個資、禁止承諾、知識庫依據、注入回顯。
3. **純本機執行：** 只用 Python 標準函式庫，不需要帳號或雲端。
4. **可以直接評分匯出的對話紀錄（CSV）：** 非工程師也能使用。

### 功能
| ID | 功能 | 狀態 |
|---|---|---|
| E1 | 宣告式檢查（13 種）、python／cmd／http 三種測試目標、離線評分 | evalcore 已完成 |
| E2 | 重複執行以偵測不穩定的案例；基準比對與 gate 的結束代碼 | evalcore 已完成 |
| E3 | `snapshot`：對目標執行一次，依輸出自動產生檢查（類別欄位 → equals，文字 → 關鍵詞 contains，加上安全檢查） | **待做** |
| E4 | JUnit XML 輸出，CI 可以直接顯示 | **待做** |
| E5 | GitHub Action（composite）：在 PR 上執行並留下報告 | **待做** |
| E6 | 延遲與成本預算檢查（輸出含 `usage.tokens` 時計算） | **待做** |
| E7 | 範例：用 Pilot B 客服流程做自我測試；本機 HTTP 模擬的 n8n webhook；非確定性的模擬 LLM | **待做** |

### 驗收標準
- 用 Pilot B 的 72 個案例做自我測試：結果與 `eval/run_eval.py` 一致。
- 在模擬 LLM 中植入回歸，**gate 能 100% 擋下**；不穩定的案例能被標示出來。
- 測試目標當機、逾時、輸出不是 JSON 時，都不會讓工具崩潰。
- 1,000 個案例（本機函式目標）< 5 秒。
- 結果檔中，預設不會出現原始的個資。
