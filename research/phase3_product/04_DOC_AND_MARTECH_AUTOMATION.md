# 04 — AI 文件自動化（D）與 AI MarTech 自動化（M）評估

- 日期：2026-11-30（桌上研究，未聯絡任何第三方、未建立帳號、未登入）
- 來源：`research/phase3_product/04_sources.csv`（ID 以 P4-Dxx / P4-Mxx 標示）
- 證據標籤：VERIFIED / PARTIALLY VERIFIED / UNVERIFIED / UNKNOWN；推論一律標 **INFERENCE**
- 匯率換算（如有）以 1 USD ≈ 32 TWD 粗估，屬 INFERENCE
- 本文所有價格為公開標價或發案預算，**不是成交價，也不是收入預測**

---

## 摘要

| 面向 | D：文件擷取／生成 | M：AI 行銷文案＋人工核可 |
|---|---|---|
| 全球競品價格帶 | 從 Parseur $49/100 頁到 Rossum $18,000/年，價格區間寬；原始雲端 API 成本極低（Textract AnalyzeExpense $0.01/頁，VERIFIED） | 文案／排程 SaaS $5–$99/月；Shopify 評論回覆 App $5–$60/月；GBP 回覆工具 $9–$149/月 |
| 付費需求證據 | 全球：Fiverr／Upwork 有大量一次性需求但預算低（$50–$200 為主，PARTIALLY VERIFIED）。台灣：本次**未找到**有預算的 D 類發案（PRO360「OCR」0 件；Tasker 搜尋頁抓不到）→ UNKNOWN | 台灣：D009（2 萬）、D012（5 千）、D019（1–5 萬）、D011（5 千）、D016（2–4 萬），皆屬一次性外包且提案人數多（44–80 人） |
| 平台替代風險 | 中到高：LLM 加 n8n／Apps Script 範本已免費公開；Excel 與 Sheets 外掛也做得到；台灣消費端發票多已在雲端載具 | **高**：Shopify Magic 免費、SHOPLINE 內建 AI 描述、Google 測試 AI 回評論、LINE OA AI 對話幫手與 AI 代理平台陸續推出 |
| 台灣在地缺口 | **有具體技術缺口**：統一發票格式、民國年、統編檢查碼、電子發票證明聯 QR 可直接解碼、401 申報格式；國際 IDP 對繁中與台灣格式的支援**未證實** | 缺口較弱：繁中文案 LLM 已能寫；差異主要在 LINE OA 推播與 FB 社團流程，平台正在補上 |
| 單人可行性（INFERENCE） | 較佳，但要把產品**做窄**：「台灣進項憑證（紙本＋電子發票）→ 401 申報前的對帳表／記帳匯入檔」，賣給記帳士事務所或小公司會計 | 較差：同質化、平台內建免費、需求方偏好一次性低價外包；只有「垂直產業＋審核流程＋LINE」的利基勉強成立 |

**一句話（INFERENCE）**：兩個方向比較，D 的在地差異化證據明顯較強，但台灣「願意付費」的證據仍然 **UNKNOWN**，下一步要用不違反 AGENTS.md 的方式補需求證據。M 有付費需求的個案證據，但都是一次性、低預算、高競爭，而且平台正在免費內建同樣功能，不建議當成可重複銷售的主力產品。

---

## D — AI 文件自動化

### D1. 競品價格表

| 產品 | 計價（公開） | 證據 | 備註 |
|---|---|---|---|
| Parseur | Free 20 頁/月；Micro $49/100 頁；Starter $129/1,000；Premium $269/3,000；Pro $499/10,000 | VERIFIED (P4-D01) | 入門每頁約 $0.49，1 萬頁級約 $0.05（INFERENCE，由價目表計算） |
| Docparser | Starter $39/100 credits；Professional $74/250；Business $159/1,000（1 credit = ≤5 頁文件） | PARTIALLY VERIFIED (D02) | |
| Nanonets | 按 block 計：$0.02／$0.10／$0.30；Starter $100/月；註冊送 $50 | VERIFIED (D06) | 官方稱一般發票流程每張 <$2 |
| Docsumo | 第三方：$299/月 5,000 頁 | UNVERIFIED (D07) | |
| Mindee | Starter 44/月（年繳 529）；Pro 116/月；1 頁 = 1 credit | PARTIALLY VERIFIED (D08) | 頁內數字前後不一致，幣別未標明 |
| Veryfi | 免費 ≤100 份/月；Starter 最低 $500/月；發票 $0.16/份、收據 $0.08/份、對帳單 $0.25/份 | PARTIALLY VERIFIED (D09) | 按文件計費，不按頁 |
| Rossum | Starter 起 $18,000/年 | PARTIALLY VERIFIED (D10) | 企業客群 |
| Klippa | 未公開 | VERIFIED（確認未公開，D11） | 自家比較頁稱支援「拉丁語系」，繁中支援存疑 |
| Google Document AI | Invoice parser $0.10/count（1 count ≤10 頁）；OCR $1.50/1,000 頁；Form Parser $30/1,000 頁 | PARTIALLY VERIFIED (D03) | 另一區域頁列 $0.05/份，兩者衝突未解 |
| Azure Document Intelligence | 免費 500 頁/月；付費單價**未取得** | UNVERIFIED／價格 UNKNOWN (D04) | invoice 模型支援 27 種語言，是否支援 zh-Hant-TW 未確認 (D28) |
| AWS Textract | AnalyzeExpense $0.01/頁；DetectText $0.0015；Tables $0.015；Forms $0.05（US West 首 100 萬頁） | VERIFIED (D05) | 單張發票原始成本約 NT$0.3（INFERENCE） |

**台灣在地相關業者（價格多半未公開）**
- 麻布記帳 Moneybook：個人理財 App。免費版可匯入發票記帳，付費進階版提供每日自動同步與 CSV 匯出，價格未取得（PARTIALLY VERIFIED, D23）。屬消費端，不是 B2B。
- LINE 發票管家：免費，提供消費分析、可掃描傳統發票（PARTIALLY VERIFIED, D24）。
- 本土雲端會計（藍途、財報雲、EZ ERP、TanJee 等）：出現在一篇廠商部落格的比較文中；是否支援拍照辨識、月費多少，**UNKNOWN**（D25）。
- MaiAgent：在文件中示範用 LLM 擷取三聯式／二聯式／電子／收銀機發票與統編欄位（D26）→ 在地 LLM 擷取已有人做，技術門檻不高。
- 金財通、關網等電子發票加值中心：本次**未查到**公開價格或 OCR 產品資訊 → UNKNOWN。

**財政部電子發票整合服務平台 API（D18、D19）**
- 需向財政部財政資訊中心申請 AppID／APIKey，且必須取得使用者同意（PARTIALLY VERIFIED，依 112 年規範）。
- **關鍵限制**：買受人為營業人或機關團體時，API 只回傳「字軌號碼與發票日期」（PARTIALLY VERIFIED）。因此 B2B 進項發票的明細**無法**透過這支 API 取得，營業人須自行從平台網頁查詢下載，或處理紙本與 PDF。
- 是否收費：**UNKNOWN**，本次讀到的文件都未載明。
- 電子發票證明聯印有兩個 QR Code，內含 10 碼字軌、7 碼民國年日期、4 碼隨機碼、銷售額、總計、買賣方統編、加密驗證資訊、品名數量單價（VERIFIED，規格 Ver1.9，D19）→ 電子發票證明聯**直接解碼即可，不需要 OCR**，準確度可接近確定性（INFERENCE）。

### D2. 付費需求證據

- **全球自由接案（供給方）**：Fiverr 的「發票／PDF → Excel」gig 起價多在 $50–$100，少數 gig 有 189 則、810 則評論（PARTIALLY VERIFIED，數字取自搜尋摘要，D12）。這代表一次性擷取服務有穩定買家，但單價低，且很多是人工打字。
- **全球自由接案（需求方）**：Upwork 發票 OCR／擷取職缺，固定價 $200，時薪 $8–$125 不等（PARTIALLY VERIFIED, D13）。
- **整合生態**：Zapier 有多個官方模板（Parseur／Docparser／PDF.co + Gmail → Sheets），n8n 也有 Gmail PDF → Gemini → Sheets 的免費模板（VERIFIED 存在，D14／D15）。模板安裝數未顯示，需求量 **UNKNOWN**。
- **SaaS 存活即需求（INFERENCE）**：Parseur、Docparser 長期公開自助價目表，表示存在願意按月付費的中小買家。不過營收數字本次未取得，UNKNOWN。
- **台灣**：PRO360 以「OCR」查詢需求單為 0 件（VERIFIED, D27）。Tasker 搜尋頁抓取失敗。20C 檔中與文件相關的只有 D006／D007／D015（AI 客服搭配開發票、對帳，每案 NT$20,000），但它們以客服為主體 → 台灣 D 類**獨立付費需求 UNKNOWN**。
- 市場規模錨點：2022 年全國約 81.1 億張電子發票，零售業占 62.7%（PARTIALLY VERIFIED, D21）；2026 年 8 月雲端載具使用率 >68%（PARTIALLY VERIFIED, D22）。

### D3. 競爭與平台替代

- **LLM 直接替代（INFERENCE，高）**：ChatGPT、Gemini、Claude 可直接讀取發票圖片並輸出表格；n8n 與 Apps Script 範本免費（D15）。對「偶爾處理幾張」的使用者來說，付費產品的價值接近零。
- **辦公軟體內建**：Excel「插入來自圖片的資料」（PARTIALLY VERIFIED, D17）；Google Workspace Marketplace 已有多款發票擷取外掛（D16）。
- **消費端已被平台吃掉**：雲端載具使用率超過 68%，LINE 發票管家、麻布記帳都能自動匯入（D22–D24）→ **不建議做 B2C 記帳 OCR**（INFERENCE）。
- **仍有價值的地方（INFERENCE）**：高頻、批次處理、需要稽核軌跡，並且要匯入特定系統（記帳士的帳務軟體、401 申報、ERP）。這些情況要的是「穩定 schema、驗證規則、例外佇列、人工覆核介面」，不是單次 OCR。
- 全球 IDP 市場已有大量競爭者（上表約 10 家以上）→ **不建議做通用 IDP 與它們正面競爭**（INFERENCE）。

### D4. 台灣在地缺口（證據）

| 缺口 | 證據 | 標籤 |
|---|---|---|
| 統一發票格式（三聯式、二聯式、收銀機、電子發票證明聯）各有不同欄位 | MaiAgent 文件列出 4 種類型 (D26)；財政部 QR 規格 (D19) | VERIFIED（格式存在） |
| 民國年日期（7 碼：3 碼年＋月＋日） | 財政部 QR 規格 (D19) | VERIFIED |
| 統編檢查碼邏輯曾修正 | 財資中心說明，經 hackmd 轉引 (D20) | PARTIALLY VERIFIED |
| B2B 進項明細無法經官方 API 取得 | 財政部 API 規範 (D18) | PARTIALLY VERIFIED |
| 國際 IDP 對繁中與台灣格式支援不明 | Klippa 只支援拉丁語系 (D11)；Veryfi 只寫「Chinese」(D09)；Azure zh-Hant-TW 未確認 (D28) | PARTIALLY VERIFIED／UNKNOWN |
| 國際會計軟體對台灣稅務（營業稅申報、電子發票）支援有限 | 本土廠商部落格的說法 (D25) | PARTIALLY VERIFIED（有利益衝突） |
| 401 申報媒體檔、進項憑證格式 | 本次未取得官方規格 | UNKNOWN |

### D5. 開發與維護成本、資料安全（INFERENCE，除非另註）

- **MVP 工作量**：上傳（PDF、圖片、LINE）→ 電子發票 QR 解碼（確定性）→ 紙本發票交給 LLM 或 Textract 擷取 → 統編檢查碼與金額稅額驗算 → 人工覆核佇列 → 匯出 CSV／Excel（指定記帳軟體格式）。估計單人約 3–6 週可做到可試用的雛形，屬 INFERENCE，未經驗證。
- **變動成本**：雲端 OCR 每頁約 $0.0015–$0.05（VERIFIED, D05）。LLM 視覺擷取的成本本次未查證 → UNKNOWN。
- **維護負擔**：格式變更（財政部規格版本更新）、各家記帳軟體匯入格式差異、例外處理（模糊、手寫、折角）。真正花時間的是例外與客服，不是擷取本身。
- **資料安全（高風險）**：
  - 發票、對帳單屬財務資料。對帳單與個人報帳收據可能含個人資料，適用個資法。
  - 公司政策（WebComm Claude 使用政策）禁止把客戶財務資料與個資輸入 Claude；若此產品要以 LLM 處理真實客戶文件，必須另外取得 IT 部門與法遵的許可。**開發與測試只能使用合成或去識別化的樣本。**
  - 產品面需要：資料落地區域、保存期限與刪除機制、加密、存取紀錄、LLM 供應商不得用於訓練的條款、委託處理契約。B2B 客戶（記帳士）一定會問這些。
  - 電子發票 API 規範要求取得使用者同意 (D18)。

### D6. 單人切入點（INFERENCE）

1. **「台灣進項憑證 → 記帳匯入檔」窄產品**：客群是記帳士事務所或 5–50 人公司的會計。電子發票 QR 用確定性解碼，紙本發票才交給 LLM；統編與稅額自動驗算；輸出符合常見記帳軟體的匯入格式。差異化來自在地格式與驗證規則，而不是 OCR 準確率。
2. **定價錨點**：國際自助 SaaS 每月 $39–$129 起（Parseur、Docparser，VERIFIED／PARTIALLY VERIFIED）。台灣願付價格 **UNKNOWN**。
3. **避免**：通用 IDP、B2C 記帳 OCR、銀行對帳單（資料敏感度最高，且格式因銀行而異）。
4. **需求驗證缺口**：要先找到「記帳士或會計每月處理多少張紙本進項、目前怎麼做」的證據。這需要訪談，而訪談屬於聯絡第三方，必須先取得人類授權（AGENTS.md 第 3 條）。

---

## M — AI MarTech 自動化（含發文前人工核可）

### M1. 競品價格表

| 產品 | 計價（公開） | 證據 |
|---|---|---|
| Jasper | Pro $59/seat/月（年繳）／$69 月繳 | PARTIALLY VERIFIED (M01) |
| Copy.ai | Chat 約 $24–29/月，含 5 seats | UNVERIFIED (M02) |
| Predis.ai | Core $19/月；Rise $40/月 | PARTIALLY VERIFIED (M03) |
| Ocoya | Bronze $15/月起 | PARTIALLY VERIFIED (M04) |
| Buffer | 約 $5–6/channel/月；免費 3 channels | PARTIALLY VERIFIED (M05) |
| Hootsuite（含 OwlyWriter） | Standard $99/user/月；OwlyWriter 屬於哪個方案未證實 | PARTIALLY VERIFIED (M06) |
| Later | Starter 約 $25/月（5 帳號） | UNVERIFIED (M07) |
| Shopify：AI-ChatGPT Product Description（StoreYa） | Free；NT$495／NT$990／NT$3,301 每月 | VERIFIED，4.8 星、374 則評論 (M08) |
| Shopify：AI Product Description-ChatGPT | 有免費方案 | PARTIALLY VERIFIED，4.9 星、526 則評論 (M09) |
| Shopify：Judge.me AI 回覆類（Yotli／Reply Pulse／Review Hero／Sentimo） | $5 一次性到 $59.99/月 | PARTIALLY VERIFIED，多數 0 則評論 (M12) |
| Localith（GBP AI 回覆） | $9/月含 2 個地點；每加 1 個地點 $6.60 | PARTIALLY VERIFIED (M13) |
| MyReply | Pro $149/月，1 個地點、50 則評論，可設 auto 或 approval 模式 | PARTIALLY VERIFIED (M14) |
| Semrush Local | $30–$60/地點/月，含 AI 回覆 | PARTIALLY VERIFIED (M15) |
| 台灣工具 | SHOPLINE 內建 AI 商品描述 (M20)；其他台灣專用 AI 文案 SaaS 本次**未找到**有公開價格者 | PARTIALLY VERIFIED／UNKNOWN |

### M2. 付費需求證據

- **台灣發案（沿用 20C 並延伸，皆為發案預算，不是成交價）**：
  - D009 醫療業 AI 行銷店長（AI 草稿＋人工確認後發布）：NT$20,000，44 人提案 (M22)
  - D012 AI 生成 FB 文案配圖，經同意後發文：NT$5,000，80 人提案 (M23)
  - D019 不動產物件照 → AI 文案 → 人工審核 → 發 FB 社團：NT$10,000–50,000，需含維護 (M24)
  - D011 IG／FB／LINE／TikTok AI 自動回覆串接：NT$5,000，67 人提案 (M25)
  - D016 燈飾零售 LINE OA＋AI 小編＋RAG：NT$20,000–40,000 (M26)
  - 共同點：**「AI 草稿＋人工核可」的流程有人願意付錢**，但都是一次性外包，提案競爭者 44–80 人，預算中位數約 NT$2 萬上下（INFERENCE，樣本 n=5）。
- **Shopify 商品描述 App**：至少 2 款有數百則評論（374、526），且有付費方案 (M08／M09) → 全球自助訂閱需求存在（VERIFIED 存在），但營收 UNKNOWN。
- **評論回覆 App**：Shopify 上多款 0 評論，且 TextifyAi、Review Genie 已下架 (M10／M12) → 需求未被證實，存活率低（INFERENCE）。
- **Fiverr**：AI 社群自動發文 gig 多在 $50–$100、評論數 0–15 (M21) → 供給氾濫。

### M3. 競爭與平台替代（高風險）

- **Shopify Magic**：商品描述功能免費含在方案內（VERIFIED, M11）。語言清單列有簡體中文，繁中未列（PARTIALLY VERIFIED）。
- **SHOPLINE**：已內建 AI 描述生成器（PARTIALLY VERIFIED, M20）→ 台灣電商的主要平台已自帶此功能。
- **Google Business Profile**：在美國、巴西、印度測試 AI 擬稿回覆評論（PARTIALLY VERIFIED, M16）；台灣是否上線 UNKNOWN。第三方若要用 API 自動回覆，須申請 Basic Access（約 14 天審核），開發者回報另需 allowlist（VERIFIED／UNVERIFIED, M17）→ 第三方整合有門檻且不穩定。
- **LINE**：AI 對話幫手預計 2026 Q1 推出（分眾+，餐飲／零售／美業），AI 代理平台預計 2027 Q1 推出（VERIFIED，報導，M18／M19）。報導未提行銷文案生成，但 LINE 2023 年曾提過 AI 文案（未查證）。
- **Meta Business Suite 的 AI 文案或廣告文字**：本次搜尋無結果 → UNKNOWN（一般認知是已有，但本文不採用未查證的說法）。
- **ChatGPT 直接替代（INFERENCE，極高）**：生成一則貼文的邊際價值趨近於零。客戶願意付費的是「排程、核可流程、多帳號發布、品牌語氣一致、法規禁語（例如醫療廣告）」，而這些 Buffer、Hootsuite、Ocoya 已用 $5–$99/月提供。

### M4. 台灣在地缺口

- 繁中文案：主流 LLM 已能產出（INFERENCE），缺口小。Shopify Magic 繁中未列 (M11)，但 SHOPLINE 已補上 (M20)。
- **LINE OA 推播與 FB 社團發文**：國際排程工具對 LINE OA 的支援本次**未查證** → UNKNOWN。FB 社團的 API 發文能力在 Meta 政策下受限，本次未查證 → UNKNOWN。D019 的需求正好落在這裡。
- **產業法規禁語**：醫療（D009）與不動產（D019）的廣告用語有法規限制（INFERENCE，未取得法規原文）→ 可能形成「垂直合規審稿」利基。

### M5. 開發與維護成本、資料安全（INFERENCE）

- **開發**：LLM 草稿 → 核可 UI（LINE 或 Web）→ 發布 API（Meta Graph、LINE Messaging、GBP）。技術上比 D 單純。
- **維護（高）**：Meta、Google、LINE 的 API 權限、審核、速率限制與政策經常變動，GBP 還有 allowlist 問題 (M17)。每個平台都需要通過 App 審查，屬持續負擔。
- **資料安全**：處理的資料多為行銷內容，敏感度低於 D。但若要自動回覆評論或私訊，就會接觸消費者個資，適用個資法；需取得粉專與商家帳號授權的 OAuth token，token 外洩會直接衝擊客戶品牌。

### M6. 單人切入點（INFERENCE）

- **不建議**：通用 AI 文案或社群排程 SaaS，以及 Shopify 商品描述或評論回覆 App，因為平台內建免費、同質 App 已上百款且汰換率高。
- **勉強成立**：垂直產業（醫療診所、不動產仲介）的「素材 → AI 草稿 → 合規檢查 → LINE 核可 → 發布」流程模板，以「建置費＋月維護」販售。不過證據顯示這類需求是一次性外包、提案競爭激烈，**不符合「低人工交付、可重複銷售」的目標**。
- 若要做 M，較可行的做法是把它當成 D 或客服專案的附加模組，而不是主力產品。

---

## 限制

1. 多數全球價格取自搜尋摘要或第三方彙整（PARTIALLY VERIFIED）；Azure 價格、Docsumo、Copy.ai、Later 未經官方頁核實。
2. Tasker 搜尋頁抓取失敗（Header overflow），PRO360 只查了「OCR」一個關鍵字 → 台灣 D 類需求的「找不到」不等於「不存在」。
3. Fiverr 與 Upwork 的評論數與預算來自搜尋摘要，未逐頁開啟驗證；兩者在 20D 階段曾回應 403。
4. 未取得任何營收、成交量、轉換率數據；所有「需求」都是標價、發案預算或評論數，無法換算成收入。
5. 未測試任何 OCR 或 LLM 對台灣發票的實際準確率（依政策不得上傳真實發票）；國際 IDP 的繁中支援程度 UNKNOWN。
6. 財政部電子發票 API 是否收費、401 媒體檔規格、加值中心價格：UNKNOWN。
7. Meta Business Suite 的 AI 功能、LINE OA 是否支援國際排程工具：UNKNOWN。
8. 所有「單人切入點」皆為 INFERENCE，需經人類審閱；後續若要訪談記帳士或商家，需依 AGENTS.md 第 3 條取得人類授權。
