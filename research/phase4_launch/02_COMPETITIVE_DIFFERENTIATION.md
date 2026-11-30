# Phase 4D — 競品分析與差異化：CRM Contact Audit（暫定名稱）

- 存取日期：所有網址均為 **2026-11-30**。逐筆資料見 `competitors.csv`（C01–C26）。
- 標籤定義（沿用 Phase 3 02）：**VERIFIED**＝我用 WebFetch 讀到該頁並核對；**PARTIALLY VERIFIED**＝只有搜尋摘要、第三方整理或來源互相矛盾；**UNVERIFIED**＝未查到出處；**UNKNOWN**＝查不到。
- 標示 **INFERENCE** 的段落是我的判斷，不是事實。
- 本文延伸 `research/phase3_product/02_MARTECH_TEARDOWN.md`，不重做其中已 VERIFIED 的部分（Dedupely、Insycle Dedup、Portal Audit、JetStack 的 2026-11-30 數字）。這次新增 Insycle 主產品、Koalify、HubSpot 原生工具的方案限制、Salesforce 端工具、Email 驗證、代理商稽核服務、和本產品同一種交付方式（離線、一次性收費）的對照案例。
- 方法限制：
  - G2、Fiverr、Upwork、IndieHackers 文章頁、HubSpot 社群部分討論串回 **403**。
  - Reddit 原文仍然拿不到（`site:reddit.com` 搜尋沒有回傳 Reddit 結果）。
  - 所以抱怨證據主要來自 HubSpot Marketplace 評論、HubSpot Community、G2 的搜尋摘要。
  - 沒有登入、沒有建帳號、沒有填表、沒有聯絡任何人。

## 摘要

1. **付費證據最強的是「持續性去重」，不是「一次性健檢」。**
   - 這三個 App 都按月、按筆數收費：
     - Koalify：5K 安裝、128 則評論（VERIFIED）
     - Insycle：7K 安裝、68 則評論，US$100–200/月（VERIFIED）
     - Dedupely：4K 安裝、227 則評論（VERIFIED）
   - 一次性健檢 App 的證據較弱：Portal-iQ 是 300+ 安裝、9 則評論。
2. **HubSpot 原生工具已經涵蓋我們 A1 的「動作」。**
   - Clean up contacts 預設就列出「已退訂」與「已退信」兩組（VERIFIED）。
   - Data Quality Command Center 有重複、格式問題、未使用屬性（VERIFIED）。
   - 但進階功能鎖在 Data Hub Professional／Enterprise（VERIFIED）：重複警示、異常警示、自動化規則。
   - **INFERENCE：** 我們的價值不在「發現退訂者」，而在：
     - 把多個問題整合成一份**可交付的報告**；
     - 算出**可以降幾個計費級距**；
     - 給低階方案的使用者用。
3. **競品幾乎都要 OAuth 存取整個帳號**（Insycle、Koalify、Dedupely、Portal-iQ、CRM Grader、NeverBounce 的「Access type: Shared」、讀取 Contacts／Companies／Deals 等，VERIFIED）。
   - 但我**沒有找到**買家抱怨「OAuth 權限太大」的直接證據（UNKNOWN）。
   - 隱私是差異點，但**沒有證據顯示它是購買理由**。
4. **和我們交付方式相同的產品，都沒有吸引力的證據：**
   - CSV Cleanroom（離線瀏覽器 CSV 清理，US$12 一次性）：7 次瀏覽、0 回覆（VERIFIED）。
   - HubSpot Contacts Cleaner（主打省錢，US$49/月）：Product Hunt 6 個 upvote（VERIFIED）。
   - CRM Grader（免費健檢）：安裝數 <10（VERIFIED）。
   - Phase 3 02 已記錄 Prune 下架。
   - **這是本產品最重要的反面證據。**
5. **代理商的人工稽核服務有公開標價**，例如：
   - Orange Marketing：US$975–5,975（VERIFIED）
   - Vantage Point：US$3,500（VERIFIED）
   - 但都是**標價**，不是成交證據。這些服務多半作為後續導入專案的**引子**，例如 Vantage Point 會把費用折抵後續的 Launch 套餐。

---

## A. 競品逐一拆解

### A.1 HubSpot Marketplace App

| 產品 | 功能 | 價格與模式 | 安裝／評論 | 資料存取 | 主要抱怨（≤25 字引文） | 標籤 |
|---|---|---|---|---|---|---|
| **Koalify**（C03） | 自動找出並合併重複；不限合併次數 | 免費（<1 萬筆）；Pro 每 1 萬筆計價（頁面未顯示金額）；Enterprise 超過 100 萬筆封頂 | 5K 安裝；128 則評論，4.9 分 | OAuth，Shared；Contacts、Companies、Deals、Tickets、Custom objects | "Cost is the biggest con here for larger enterprise accounts."（3/5 分評論）。該評論者自述每月約 €900–1,100，後來停用 | VERIFIED |
| **Insycle**（C02） | 批次清理、去重、格式化、指派關聯 | Starter US$100、Growth US$150、Pro US$200／月（年繳）；Enterprise 報價；導入服務 US$1,000；試用 14 天、限 500 筆 | HubSpot 上 7K 安裝、68 個評分 4.7；G2 約 187–192 則（摘要） | OAuth，同上 | G2 摘要的主題統計：「expensive, especially for larger HubSpot accounts」（8 則）、「not user-friendly interface」（13 則）；listing 上的評論提到："It takes time and effort to set up templates and automations" | 價格與安裝數 VERIFIED；G2 主題 PARTIALLY VERIFIED |
| **Dedupely**（C01） | 去重、排程自動去重、30 天內可復原 | Starter US$32/月（3 萬筆）；其他級距未標價（listing 價格更新於 2026-11-11） | 4K 安裝；227 則評論，4.9 分（5 星 91%） | OAuth | listing 上看不到負評全文；G2 回 403 → **UNKNOWN** | VERIFIED |
| **Portal Audit System（Portal-iQ）**（C04） | 59 頁帳戶稽核報告，含 41 項建議；5 天交付；不使用 AI | Starter 一次性 US$139（最多 3,000 個物件）；Pro／Ent 未標價 | 300+ 安裝；9 則評論，5.0 分 | OAuth，讀取 contacts／deals／workflows／emails 等；自述不儲存個資 | 沒有負評。評論者寫道："automates a lot of the quantitative audit points that I like to provide to clients."（代理商用途） | VERIFIED |
| **CRM Grader by Coffee**（C06） | 資料品質評分：重複、缺欄位 | 免費 | <10 安裝，0 則評論 | OAuth | — | VERIFIED |
| **HubSpot Contacts Cleaner**（C07，Product Hunt） | 自動移除無效、過時的聯絡人以降低成本 | 前 700 位免費；每月 US$49，上限 1,000 位聯絡人 | 6 upvote、6 followers（2024-11-25 上架） | API／OAuth | 沒有吸引力的證據 | VERIFIED |
| **Automated Contacts Cleanup（wrk）**（C08） | 清理聯絡人 | 一次性 US$50／每 1,000 位 | 40+ 安裝 | OAuth | UNKNOWN | PARTIALLY VERIFIED |
| **JetStack AI**（C05） | 稽核 portal 與 workflow、白牌報告 | Ultimate 每月 US$1,000 | 100+ 安裝，2 則評論 | OAuth | UNKNOWN | VERIFIED（Phase 3 02） |
| **NeverBounce**（C20） | 驗證 email，並把結果寫回 HubSpot | 每封 US$0.01，用多少付多少 | UNKNOWN | OAuth，資料同步到廠商 | 評論摘要：與 HubSpot 對「有效 email」的判定不一致；客服差 | PARTIALLY VERIFIED |

### A.2 HubSpot 原生工具（最大的替代品）

| 工具 | 能做什麼 | 方案限制 | 標籤 |
|---|---|---|---|
| **Clean up contacts**（帳務 → 行銷聯絡人） | 依名單（segment）成員資格或進階篩選，批次設為非行銷聯絡人；**預設列出已退訂、已退信**；排程變更 | 需要 Marketing Hub Starter、Pro 或 Ent。變更在**下一個更新日**才生效。設成非行銷後，**這位聯絡人會一直維持非行銷**，直到有人手動改回 | VERIFIED（KB 更新於 2026-09-07，https://knowledge.hubspot.com/records/set-contacts-as-non-marketing） |
| **計費規則** | 超出級距**即使只多 1 位**就自動升級；**合約期中不會降級**，只有續約時才會降；在 75%、90%、98% 時會通知；可以設定行銷聯絡人上限 | — | VERIFIED（KB 更新於 2026-11-19，https://knowledge.hubspot.com/account/understand-marketing-contacts-billing） |
| **Data Quality Command Center／Manage duplicates** | 重複、格式問題、屬性洞察（含未使用的屬性）、資料補全 | Starter 以上的 hub 都可使用。以下功能**只有 Data Hub Pro／Ent**：重複警示、異常警示、屬性詳細檢視、格式自動化規則 | VERIFIED（KB 更新於 2026-07-20，https://knowledge.hubspot.com/reports/data-quality-command-center） |
| **每週資料品質摘要** | 每週一寄出：未使用、沒有資料、有重複的屬性 | — | PARTIALLY VERIFIED（僅搜尋摘要） |
| **Breeze 偵測重複** | KB 提到「duplicates detected by Breeze」 | UNKNOWN | PARTIALLY VERIFIED；找不到名為「Data Agent」的獨立文件 → UNKNOWN |
| **Data Hub（原 Operations Hub）價格** | 批次去重 | 搜尋摘要互相矛盾：Starter 約每席 US$10–20、Pro 約 US$800/月、Ent 約 US$2,000/月；官方價格頁 404 | PARTIALLY VERIFIED |

**INFERENCE：** 我們的 A1（退訂、硬退信）和 Clean up contacts 的預設分組重疊。A6（未使用的自訂欄位）和 Property Insights 重疊。差異只剩以下四點：
- A2（不活躍）、A3（重複）、A4（無效或角色信箱）、A5（缺少欄位）**整合在同一份報告**。
- **以 1,000 位為單位的級距試算**。
- 不需要 Data Hub Pro。
- 可以交給第三方（客戶或主管）的**報告**。

### A.3 Salesforce、Zoho、Pipedrive 與通用工具（定價錨點，不是直接競品）

| 產品 | 價格與模式 | 存取方式 | 標籤 |
|---|---|---|---|
| Cloudingo（C12） | 每個 org 每年：Standard US$2,500、Pro US$6,000、Ent US$10,000 以上。其他網站列的 US$996–1,096 看起來已過時 | 連接 Salesforce 的 App | PARTIALLY VERIFIED |
| DemandTools（C13） | 官方只寫「洽詢報價」；第三方寫每席每年約 US$132，或每個 org 每年約 US$3,000 起，說法互相矛盾 | 桌面程式＋API | PARTIALLY VERIFIED |
| DupeBlocker（C14） | 搜尋沒有結果 | — | UNKNOWN |
| Plauti Duplicate Check（C15） | 有免費層，付費須洽詢；G2 4.5 分、113 則評論；G2 的 AI 摘要說小型組織覺得價格太高 | Salesforce 套件 | PARTIALLY VERIFIED |
| Zoho：Identify Duplicates Premium（C16） | 價格 UNKNOWN；另一款 DeDupe for Zoho CRM 已停用 | Zoho 擴充功能 | PARTIALLY VERIFIED |
| Pipedrive | 內建偵測重複；Dedupely 也有 Pipedrive 版 | — | PARTIALLY VERIFIED |
| Apify CRM Deduplication Tool（C17） | 每處理 1,000 位聯絡人 US$1，不用訂閱 | 透過 API 或 CSV | PARTIALLY VERIFIED |
| OpenRefine（C18） | 免費開源；只能對單一欄位做 clustering，不能把整筆紀錄當重複比對後匯出 | 本機 | PARTIALLY VERIFIED |
| ZeroBounce（C19） | 2,000 個額度 US$39（約每千筆 US$19.5）；ZeroBounce ONE 每月 US$99，含 1 萬個額度 | **名單要上傳到廠商** | PARTIALLY VERIFIED（價格點各來源不一） |
| **CSV Cleanroom**（C21） | 免費試用 25 列；一次性 US$12；在瀏覽器內執行、不上傳、不收集使用資料 | 本機 | **VERIFIED**：7 次瀏覽、0 回覆 |

### A.4 代理商的稽核服務（人工、固定價格）

| 服務 | 價格 | 模式 | 標籤 |
|---|---|---|---|
| Orange Marketing（C22） | 套餐 US$975、1,975、2,975；依規模分級 US$3,975、5,975 | 固定價格，交付儀表板＋報告 | VERIFIED（標價） |
| Vantage Point（C23） | US$3,500，兩週，含 3 次訪談；**60 天內簽約，可折抵 Launch 套餐** | 作為後續導入的引子 | VERIFIED（標價） |
| Meticulosity（C24） | 每家代理商免費稽核一次；之後**白牌**、按件計費（價格未公開） | 給代理商轉售 | PARTIALLY VERIFIED |
| Avidly（C25） | 「免費」的行銷聯絡人稽核（行動呼籲） | 獲客用的引子 | VERIFIED |
| Capstan Works、kai（C26） | US$3,500–5,000；US$1,500 | 固定價格 | PARTIALLY VERIFIED（摘要） |

**INFERENCE：** 人工稽核的價格是一次性軟體的 7 到 40 倍以上，但這些服務賣的是「顧問＋後續導入」。對我們來說，代理商比較可能是**工具的買家**（把成本壓低、做出報告交給客戶），而不是被取代的對象。證據包括：Portal-iQ 評論者把報告「provide to clients」，Meticulosity 和 JetStack 都提供白牌報告。

---

## B. 未被滿足的需求（重複出現的抱怨）

| # | 需求或抱怨 | 證據 | 證據強度 |
|---|---|---|---|
| N1 | **行銷聯絡人計費讓人意外，而且只升不降** | KB：多 1 位就升級、期中不降級（VERIFIED）。社群討論串標題「Being invoiced for a full contract period for accidentally going over marketing contact allowance」（只看到標題，內文 403）。Avidly 稱之為「Marketing Contact Trap」，舉例帳單從 €880 漲到 €3,200（代理商自述，有利益衝突） | **中**：規則已查證；抱怨的實例只有 1 則標題加上代理商文章 |
| N2 | **持續去重太貴，或被迫升級方案** | 2024-02-22 社群：「So I have signed on for SalesHub for 2 seats and to manage my duplicate contacts, I need to purchase an Operatiions Hub?」（VERIFIED）。Koalify 3/5 評論抱怨成本（VERIFIED）。Insycle G2 主題「expensive」（PARTIALLY）。Ops Hub「a total cash grab」（AWS／G2 摘要，PARTIALLY） | **中到高**：但這是**持續去重**的需求，我們的 A3 不做合併 |
| N3 | **重複清掉又回來** | 2026-05-12：「Less than a month later, we're back up to 2,000.」「we cannot dedicate hours to contact cleanup each day.」（VERIFIED）。2026-03-18：「deduping is treating the symptom, not the cause.」（VERIFIED）。HubSpot Ideas 從 2016 年起就有「More efficient way to find and merge duplicate contacts」，2026-06-12 標為 Delivered（VERIFIED） | **中**：顯示需要**找出重複的來源**和**定期複查**，不只是一次清理 |
| N4 | **代理商需要可以交給客戶的報告** | Portal-iQ 評論提到「provide to clients」（VERIFIED）；Meticulosity 白牌報告「交給客戶當作自己的成果」（PARTIALLY）；JetStack 白牌（VERIFIED）；代理商稽核服務標價 US$975 以上（VERIFIED） | **中**：供給面證據多，買家直接說出需求的只有 1 則 |
| N5 | **搬遷前後需要驗證** | 搬遷檢查清單：「audit baseline is also your post-migration QA target」、「import success ... confirm the file loaded, not that the data landed correctly」（Supered、Webdew、HackerNoon，僅搜尋摘要） | **低到中**：都是廠商或部落格的最佳實務，**沒有**買家說願意為此付費 |
| N6 | **OAuth 需要管理員權限，或要過資安審查** | HubSpot 上架規則要求「scope 最小化」與資安問卷（PARTIALLY）；競品都是 Shared access（VERIFIED） | **低**：**沒有找到**買家抱怨權限太大或卡在 IT 審核。UNKNOWN |
| N7 | **一次性清理用訂閱太貴** | 沒有找到直接的引文。只能間接推論：Insycle 沒有月繳以外的一次性選項；wrk、Portal-iQ 有一次性選項並存活 | **低**：INFERENCE |
| N8 | **email 驗證結果和 HubSpot 判定不一致** | NeverBounce 評論摘要（PARTIALLY） | **低** |
| N9 | **合併前要先備份；擔心選錯主紀錄而遺失歷史** | 社群建議「export a backup first」（PARTIALLY，搜尋摘要） | **低到中**：對我們「只讀、不寫回」的模式有利 |

---

## C. 差異化候選功能

開發量以單一 HTML 檔、無外部依賴為準：S＝≤1 天，M＝2–5 天，L＝超過 1 週或需要伺服器或第三方套件。全部的建議都是 **INFERENCE**。原則是：**不因為競品有某個功能就照抄**，必須有需求證據。

| # | 候選功能 | 需求證據 | 開發量 | 建議 |
|---|---|---|---|---|
| D1 | **依級距計算節省**：輸入目前級距或方案、更新日與續約日，算出「再移除 N 位就能降到下一個 1,000 人級距」、「最早在 X 日的更新日生效，降級要等續約」 | N1（KB VERIFIED：多 1 位就升級、只在續約時降級）；Avidly 也用級距算 ROI（代理商自述）。官方價格頁沒有列出加購單價（VERIFIED），**所以單價仍由使用者輸入** | S | **現在做**。直接把產品和「錢」連起來，HubSpot 原生 Clean up contacts 沒有這種試算 |
| D2 | **可交給客戶的報告**：可列印成 PDF 的 HTML、可填代理商名稱與 logo 文字、方法說明、「未評估」區塊，不含個資 | N4（Portal-iQ 評論、Meticulosity／JetStack 白牌、代理商服務標價） | S–M（用列印 CSS 加 `window.print()`，不需要 PDF 函式庫） | **現在做**，放在付費層。這是代理商方案的主要價值 |
| D3 | **HubSpot 動作包**：輸出可以直接匯入建立靜態名單的 ID 檔，搭配圖文步驟「匯入 → 名單 → Clean up contacts 依名單成員篩選 → 排程」 | Clean up contacts 可以依名單成員資格篩選（VERIFIED）。匯入時以 Record ID 更新既有聯絡人（VERIFIED，set-contacts-as-marketing KB）。**「匯入時建立名單」這個選項我沒有查證 → UNVERIFIED**，需要用真實帳號確認 | S | **現在做**，但要先用真實帳號驗證匯入流程。可以減少「拿到清單不知道怎麼做」的落差 |
| D4 | **比較兩份匯出檔**：清理前後、搬遷前後、上季與本季；顯示各項問題筆數的變化、新增的重複、消失的 ID | N3（重複會回來，VERIFIED）、N5（搬遷基準，PARTIALLY）。這也是**重複使用的理由**，可以支撐代理商月費 | M | **現在做（v0.2）**。沒有它，代理商月費就沒有依據 |
| D5 | **重複的來源分析**：依 `Original source`、建立日期、`Record source` 等欄位，統計重複從哪裡來 | N3：「deduping is treating the symptom, not the cause」；社群建議找出表單、整合、手動輸入哪個是源頭（VERIFIED） | S（欄位存在時才做；不存在就標示「未評估」） | **現在做**。成本低，而且直接回應抱怨 |
| D6 | **隱私證明**：說明頁加上離線驗證步驟（拔網路線測試、CSP、公開原始碼、建置檔雜湊值） | 競品都要 Shared OAuth（VERIFIED）；**但沒有買家抱怨的證據**（N6 低）；CSV Cleanroom 主打隱私卻 0 回覆（VERIFIED） | S（大部分已經完成） | **保留，但不要當主要訴求**。放在 FAQ 或信任區，主標題改講「省多少錢」 |
| D7 | 繁中雙語介面 | 沒有找到台灣 HubSpot 使用者的需求證據（UNKNOWN）；Phase 3 09 的繁中文章只是大綱 | M | **暫緩**。先用 1 篇繁中 SEO 文章測試流量 |
| D8 | 支援 Excel（xlsx）輸入 | HubSpot 匯出是否預設 xlsx：本次未查證（UNVERIFIED）；單一檔案要解 zip 加 XML，又不能引用外部函式庫 | M–L | **暫緩**。在頁面上教使用者選 CSV 格式 |
| D9 | 模糊比對重複並自動合併 | 這是 Koalify、Dedupely、Insycle 的核心，有付費證據，但**是持續性需求**；合併無法復原，資料責任高 | L | **不做**。不要和最強的競品正面競爭 |
| D10 | 以 SMTP 或第三方服務驗證 email | NeverBounce、ZeroBounce 已存在；需要連網，**會破壞隱私承諾** | L | **不做** |
| D11 | 定期監控或排程 | 需要 API 和伺服器；JetStack、Insycle 已經在做 | L | **不做**；用 D4 讓使用者手動重跑來替代 |
| D12 | 多帳號（代理商）總覽：一次拖入多份 CSV，產出排名表 | N4；JetStack 有多 portal 功能（VERIFIED） | M | **D2、D4 之後再做**，等代理商實際購買後再評估 |

**現在建議做的 5 項**，依投入產出排序（INFERENCE）：D1（S）→ D5（S）→ D3（S，需先驗證）→ D2（S–M）→ D4（M）。

---

## D. 對產品定位的影響（INFERENCE）

1. **主要訴求應從「隱私」改成「下個級距能省多少、何時生效」。** 隱私改成信任要素。
2. **目標客群的順序應考慮對調：** 代理商（D2 加 D4）可能比單一中小企業更願意付費，因為：
   - 他們本來就收 US$975 以上的稽核費；
   - 證據顯示他們需要「交給客戶的報告」。
   - 但代理商的付費意願仍然**沒有直接證據**。
3. **不要宣稱能取代 Koalify、Dedupely、Insycle。** 定位成「清理前的一次性診斷，加上清理後的驗收」，和持續去重工具互補。
4. **最大風險：** 同一種交付方式的產品（CSV Cleanroom、HubSpot Contacts Cleaner、CRM Grader）都沒有吸引力。**流量和信任**比功能更可能是瓶頸。

## 主要來源（全部存取於 2026-11-30）

- HubSpot Marketplace：
  - Koalify：https://ecosystem.hubspot.com/marketplace/listing/koalify-io
  - Insycle：https://ecosystem.hubspot.com/marketplace/listing/insycle
  - Dedupely：https://ecosystem.hubspot.com/marketplace/listing/dedupely
  - Portal Audit：https://ecosystem.hubspot.com/marketplace/listing/portal-audit-system
  - CRM Grader：https://ecosystem.hubspot.com/marketplace/listing/crmgrader-by-coffee
- Insycle 價格頁：https://www.insycle.com/pricing/
- HubSpot KB：
  - 行銷聯絡人計費：https://knowledge.hubspot.com/account/understand-marketing-contacts-billing
  - 設為非行銷：https://knowledge.hubspot.com/records/set-contacts-as-non-marketing
  - Data Quality Command Center：https://knowledge.hubspot.com/reports/data-quality-command-center
  - 設為行銷（匯入）：https://knowledge.hubspot.com/records/set-contacts-as-marketing
- HubSpot 方案價格頁：https://www.hubspot.com/pricing/marketing
- HubSpot Community：
  - https://community.hubspot.com/t/duplicates/100836
  - https://community.hubspot.com/t/manage-duplicates-function-keeps-finding-new-duplicates/149291
  - https://community.hubspot.com/t/ideas-tools-to-clean-up-hubspot/119107
  - https://community.hubspot.com/t/more-efficient-way-to-find-and-merge-duplicate-contacts/485
- 代理商服務：
  - Orange Marketing：https://www.orangemarketing.com/pricing-hubspot-portal-audit
  - Vantage Point：https://vantagepoint.io/packages/hubspot-portal-audit
  - Avidly：https://www.avidlyagency.com/blog/hubspot-marketing-contacts-pricing-cost-reduction
- Product Hunt：
  - HubSpot Contacts Cleaner：https://www.producthunt.com/products/hubspot-contacts-cleaner/launches
  - CSV Cleanroom：https://www.producthunt.com/p/self-promotion/launching-today-csv-cleanup-without-uploading-your-data
- 其他：見 `competitors.csv` 的 source_url 欄。
