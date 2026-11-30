# 02 — MarTech 產品拆解：找出單人可產品化的小功能

- 存取日期：2026-11-30。來源編號 S01–S59 見 `02_martech_sources.csv`；App 資料 A01–A46 見 `02_martech_apps.csv`。
- 標籤：VERIFIED（我用 WebFetch 讀到該頁並核對數字）／PARTIALLY VERIFIED（只看到搜尋摘要、廠商自述、或來源互相矛盾）／UNVERIFIED／UNKNOWN。
- 所有「排序、推薦、風險判斷」都是 **INFERENCE**。本文件不含收入預測或成功機率。
- 方法限制：沒有登入任何平台、沒有聯絡任何人；Reddit 原文沒抓到（搜尋只回廠商/評論站），所以「抱怨主題」主要來自 G2/Capterra/Shopify 評論與社群論壇。
- **一個方法上的重要警告**：搜尋引擎摘要的評論數至少錯了兩次（LINE Commerce Connect 摘要寫 3,400 則、實際 0 則；Lumo 摘要寫 140 則、實際 0 則，S14/S15）。因此 CSV 中只有實際讀過頁面的才標 VERIFIED。

## 摘要

1. **平台正在把「AI 文案＋人工核准」「流程稽核」「部署前 QA」直接做進產品。** Klaviyo Composer 可跑整套 flow 稽核且「沒有人核准就不上線」（S34、S35）；Customer.io 的 agent 能排程跑「deliverability 報告、segment 稽核」（S46）；Braze 2026 推出 Agentic Standards（QA 檢查，beta，S47）；HubSpot 有 Content/Social agent（S41）；Shopify Email 的 AI 文案對付費商家免費（S19）；Postscript 內建 Brand Center 與合規護欄（S03）。→ 與 21 號文件 F2 一致：**通用 AI 功能被平台吸收的速度很快。**
2. **2026 年新上架的小型 Klaviyo／LINE 外掛幾乎全部 0 則評論。** 我實際讀過的 9 個 2025–2026 上架 App（CodeCatch、Flow Fill、ShopiDeck、Mordi、Lumo、LINE Commerce Connect、JustFlow、Crescendo Lab CRM x LINE、egg email）之中，8 個是 0 則評論，egg email 5 則；另有 Prune（Klaviyo 名單清理）已下架（S05–S10、S14–S17）。**「有人做」不等於「有人付錢」**。
3. **找得到持續付費跡象的小型 App 集中在 HubSpot 市集的「資料清理／帳戶稽核」**：Dedupely 4K 安裝、227 則評論、US$32/月起（S24）；Portal Audit System 300+ 安裝、US$139 一次性（S22）；Insycle Dedup 600+ 安裝（S25）；Seventh Sense 的免費 Deliverability Audit 500+ 安裝（S21）。這些都是上架較久的 App。安裝數是區間值，**不等於付費數**（UNKNOWN）。
4. **台灣 MarTech（Appier、漸強、Omnichat、91APP、SHOPLINE）幾乎全部報價制、不公開價格**，第三方市集（SHOPLINE 擴充功能商店、LINE OA 外掛市集）的開發者條款與 App 收入資料 **UNKNOWN**。SHOPLINE 上 Appier 的 BotBonnie 也只寫「請洽業務」（S32）。單人開發者在台灣生態系「上架就有人買」的證據 **找不到**。
5. **最一致的痛點是「依聯絡人數計費」**：Klaviyo 依 active profiles（S37、S38）、HubSpot 依 marketing contacts（S39）、Mailchimp 依聯絡人（S43）。對應的工具（壓低計費聯絡人）已有人做，但目前看到的都是 0 評論或已下架（S07、S08）。
6. **INFERENCE 結論**：如果要做 App，比較有證據支持的方向是**「稽核／檢查類」而非「生成類」**，且優先考慮 HubSpot 市集（已有付費稽核 App 存活）而不是擠滿新進者的 Shopify Klaviyo 外掛區。信心：低到中。

---

## 1. 逐一產品拆解

| 產品 | 核心模組 | AI 功能 | 公開價格 | 目標客戶 | 生態系 | 缺口／常見抱怨 | 標籤 |
|---|---|---|---|---|---|---|---|
| **Appier**（AIQUA、AiDeal、BotBonnie、AIXON、AIRIS、AIBID、AdCreative.ai） | 個人化雲／資料雲／廣告雲 | 2025-09 宣布 8 個 AI agents（S48） | 不公開（報價制） | 中大型品牌、App 業者 | SHOPLINE 上架 BotBonnie（S32）；無公開第三方市集 | 找不到使用者評論資料；ROI 數字為廠商自述 | PARTIALLY VERIFIED |
| **漸強實驗室**（MAAC、CAAC） | LINE 分眾行銷自動化、點擊貼標、對話平台 | MAAC AI Insight、AImon agents（S49） | 報價制，依活躍聯絡人與功能（S50）；Shopify App US$200/月、0 評論（S17） | 台灣/泰/日中大型品牌 | LINE 認證夥伴（自述）；Shopify App | 價格不透明；Shopify 版無評論 | PARTIALLY VERIFIED |
| **Omnichat** | 多渠道對話收件匣、LINE 圖文選單模組、會員卡、購物車再行銷 | AI 客服／分眾（廠商部落格） | 不公開（S51） | 台灣零售品牌（自述 5,000+） | 與 SHOPLINE 整合 | 價格不公開；成效數字為自家案例 | PARTIALLY VERIFIED |
| **SHOPLINE 行銷工具** | 開店平台＋會員、擴充功能商店（~200 款，S33） | 第三方 AI 行銷擴充 | 擴充功能多為「請洽業務」（S32） | 台灣/港中小品牌 | 擴充功能商店（一鍵訂閱，自述滲透率 >70%） | 第三方 App 評論/安裝數不公開 → 無法判斷 App 收入 | PARTIALLY VERIFIED |
| **91APP OMO** | 虛實融合會員、門市導購、與 SAP Emarsys 串接 | AgentOne 企業 AI agent 平台（2026-07，S52）；與 LINE 購物「賺點助手」按成交計費（S53） | 不公開 | 台灣中大型零售 | 封閉，合作夥伴制 | 91APP 自己的研究：2026 H1 新會員 -14.5%（S52）→ 拉新難 | PARTIALLY VERIFIED |
| **HubSpot Marketing Hub** | Email、表單、landing page、workflows、報表、CRM | Breeze：Content/Social/Prospecting agent，credits 計費；Prospecting US$1/lead（S41） | Starter 約 US$9–20/席；Pro US$800/月；Ent US$3,600/月（來源互相矛盾，S40） | SMB 到中型 B2B | **App Marketplace**（需 ≥3 個活躍安裝、人工審核，S30） | 學習曲線、聯絡人一多就貴、需把聯絡人改成非行銷、去重在別的 hub（S39） | PARTIALLY VERIFIED |
| **Klaviyo** | Email/SMS、flows、segments、CDP、reviews | Composer 行銷 agent（人工核准）、Customer Agent、AI 文案、STO、預測分析、reputation repair（S02、S35） | 免費 250 profiles；Email 約 US$20/月起，依 active profiles 調整（S02） | Shopify DTC 品牌 | Integrations Directory（需 app review）＋ Shopify App Store；2026 宣布「headless」開放給外部 agents | **計費依 active profiles 是首要抱怨**（39%，競品統計，S37）；手動 suppress 耗時（S38） | VERIFIED（Shopify 頁）/ PARTIALLY |
| **Mailchimp** | Email、自動化、landing page | Intuit Assist（Standard/Premium） | Essentials US$13、Standard US$20、Premium US$350（S42） | 小商家 | 大型整合目錄 | 漲價、免費方案縮水、客服、算非活躍聯絡人（S43） | PARTIALLY VERIFIED |
| **Braze** | 跨渠道 journeys、Canvas | BrazeAI Decisioning Studio（Go 版 2026-10 GA）、Agentic Standards QA（beta）（S47） | 不公開 | 大型 App/消費品牌 | Partner 生態（Alloys） | 學習曲線、缺功能（G2 主題，S45） | PARTIALLY VERIFIED |
| **Customer.io** | 行為觸發訊息、journeys | 內建 agent（建 segment、寫信、排程稽核）、LLM Actions、MCP/CLI（S46） | Essentials US$100/月；Premium US$1,000/月（S44） | SaaS/產品型公司 | 整合目錄 | 學習曲線、缺功能（S45） | PARTIALLY VERIFIED |
| **Attentive** | SMS/Email/Push/RCS | AI STO、smart A/B、AI 生成（S04） | 報價制 | 中大型 DTC | Shopify App（112 評論） | 價格不透明 | VERIFIED（Shopify 頁） |
| **Postscript** | SMS/RCS（email 分階段推出） | AI Shopper agent、Infinity Testing、Brand Center（品牌一致）、合規護欄（S03） | Starter US$49 最低消費＋US$0.009/則 | Shopify DTC | Shopify App（1,207 評論） | 合規已內建 → 第三方合規檢查空間小 | VERIFIED |

**拆解後的模式（INFERENCE）**：每家都在 2025–2026 把「AI 生成＋核准」「稽核」「最佳化」做成內建 agent。剩下的縫隙在：(a) 跨平台的東西（平台不會幫你檢查別家的資料）、(b) 平台利益衝突的東西（例如幫客戶**減少**計費聯絡人）、(c) 很窄、平台不值得做的檢查（例如 flow 內寫死的折扣碼過期）、(d) 在地化（繁中、台灣 LINE 生態）。

---

## 2. 市集生態與第三方 App 經濟

### 2.1 市集規則（對開發者）

| 市集 | 抽成／費用 | 上架門檻 | 能否看到別人的收入 | 標籤 |
|---|---|---|---|---|
| Shopify App Store | 終身前 US$100 萬營收 0%，之後 15%；註冊費 US$19（S31） | 審核 | 只看得到評論數、上架日期；看不到安裝數 | PARTIALLY VERIFIED（官方文件摘要） |
| HubSpot App Marketplace | 抽成 UNKNOWN（未找到） | ≥3 個外部活躍安裝；人工審核約 10 個工作天（S30） | 顯示安裝數區間（10+、300+、4K） | PARTIALLY VERIFIED |
| Klaviyo Integrations Directory | UNKNOWN；價格由夥伴自訂 | 須通過 app review（developers.klaviyo.com「build your integration」，僅搜尋摘要） | 無評論/安裝數 | PARTIALLY VERIFIED |
| SHOPLINE 擴充功能商店 | UNKNOWN | 合作夥伴制 | 多數不顯示價格、評論、安裝數（S32） | PARTIALLY VERIFIED |
| LINE OA 外掛市集（台灣）／LINE Biz-Solutions Technology Partner | UNKNOWN（只找到日本 2026 名單 71 家，不適用台灣） | 認證夥伴制 | UNKNOWN | UNKNOWN |

### 2.2 實際觀察到的 App（46 筆，詳見 CSV；重點摘錄）

**A. 有長期付費跡象的（上架較久、評論/安裝較多）**
- Dedupely（HubSpot 去重）：US$32/月起，4K 安裝，227 評論（VERIFIED, S24）。
- Dedup by Insycle：US$1/每千筆/月，600+ 安裝（VERIFIED, S25）。
- Portal Audit System（HubSpot 帳戶稽核報告）：US$139 一次性，300+ 安裝，9 評論；由 HubSpot 代理商做的（VERIFIED, S22）。
- Deliverability Audit（Seventh Sense）：免費、500+ 安裝（作為母產品導流）（VERIFIED, S21）。
- CRM PLUS on LINE（日本，Shopify↔LINE OA）：2020 年上架，39 評論，免費/約 US$10/30/200（VERIFIED, S13）。
- Sense UTM Analytics：2022 上架，18 評論，約 US$4–20/月（VERIFIED, S11）；Origin 34 評論（S12）。

**B. 2025–2026 新進者（多數 0 評論）**
- Klaviyo 外掛：CodeCatch（折扣碼過期檢查，約 US$12/月）、Flow Fill（flow 缺口稽核＋品牌語氣文案，約 US$19/月）、ShopiDeck（可解釋的 suppress 降帳單，約 US$9–49/月）、Prune（已下架）（S05–S08）。
- AI 文案（含人工核准）：Mordi（約 US$10/月，「每封信你核准」）、egg email（約 US$200/月，5 評論）、Mailwell、Cursive（S09、S10、S19）。
- LINE × Shopify：LINE Commerce Connect、Lumo、JustFlow（支援繁中）、Crescendo Lab CRM x LINE——全部 0 評論（S14–S17）。
- HubSpot 稽核：JetStack AI（US$1,000/月 Ultimate，100+ 安裝，2 評論）、Audit Fox（10+）、Platform Audit Pro（90+）（S23、S27）。

**C. 經濟面判讀（INFERENCE）**
- Shopify 的 email 類別有 377 個 App（S01），頭部是平台本身（Shopify Flow 15,937 評論、Shopify Messaging、Klaviyo）。窄功能 App 的定價集中在 **US$3–50/月**；要達到有意義的月收入需要大量付費安裝，而新進者多半連評論都還沒有。
- HubSpot 稽核/清理 App 單價較高（一次性 US$50–139，或月費 US$32–1,000），客戶是 B2B 營運人員與代理商，**付費意願的證據比 Shopify AI 文案 App 強**。
- 評論數只是付費的弱代理指標：免費 App 也會有評論，付費率 UNKNOWN。

### 2.3 需求面（服務案件，不是產品需求）

- 台灣：Tasker「AI Agent 生成 FB 文案與配圖並經同意後自動發文」預算 NT$5,000、約 80 人提案；PRO360「物件照→AI 文案→人工審核→自動發 FB 社團」NT$1–5 萬；LINE OA 建置（圖文選單、自動回應）每月 <NT$1 萬（皆為 repo 既有資料，S56，VERIFIED）。
- 國外：Upwork 上有 Klaviyo 技術專員（用 Claude 產線框圖與文案）、Shopify Flow × Klaviyo 設定等職缺（S57，PARTIALLY VERIFIED，僅搜尋摘要）。
- **判讀**：需求以「一次性建置服務」為主，預算低、競標者多（與 20C/21 一致）；**沒有找到**買家公開說「想買一個 X 檢查工具」的證據。LINE 圖文選單 A/B 測試工具：**沒有找到任何在售產品，也沒有找到需求證據**（UNKNOWN）。

---

## 3. 候選功能表（24 項）

欄位說明：付費證據＝有人在賣且有評論/安裝；競爭數＝本次找到的同類 App 數（下限，非全數）；平台取代風險 H/M/L＋理由；開發量 S/M/L；維護＝API 變動、資料責任等；通路＝主要上架處。全部判斷為 **INFERENCE**。

| # | 功能 | 付費證據（App、價格、評論/安裝） | 競爭數 | 取代風險 | 開發量 | 維護 | 通路 |
|---|---|---|---|---|---|---|---|
| 1 | HubSpot 帳戶／workflow 稽核報告（衝突、循環、孤兒 workflow、欄位完整度） | Portal Audit US$139 一次性 300+；JetStack US$1,000/月 100+；Platform Audit Pro 90+ | ≥5 | **M**：Breeze 可回答問題，但目前稽核 App 仍存活；平台未見內建 workflow 稽核 | M | M（HubSpot API 版本） | HubSpot Marketplace |
| 2 | CRM 去重／資料清理 | Dedupely 4K/227 評論 US$32/月；Insycle 600+；wrk US$50 一次性 | ≥7 | **M**：HubSpot 有原生去重（較高階 hub） | M | M（合併不可逆→資料責任高） | HubSpot Marketplace |
| 3 | Klaviyo flow 部署前/定期 QA（死連結、UTM 缺漏、過期折扣碼、merge tag、空 segment） | CodeCatch 約 US$12/月（0 評論）；Litmus 需 Plus 方案 | ≥2 | **M**：Klaviyo Composer 可稽核結構，但不檢查 Shopify 折扣碼／外部連結狀態；Braze 有 Agentic Standards（S47） | S–M | M（Klaviyo API） | Shopify App Store／Klaviyo Directory |
| 4 | 計費聯絡人最佳化（Klaviyo active profiles／HubSpot marketing contacts／Mailchimp），附解釋與人工確認 | ShopiDeck 約 US$9–49/月（0 評論）；Prune 已下架 | ≥2 | **M–H**：Klaviyo 已有「Suppress inactive profiles」按鈕（S36）；平台有利益衝突，不會主動做好 | S | L–M | Shopify／HubSpot |
| 5 | 寄件信譽／inbox placement 監控 | Seventh Sense 免費 500+；GlockApps 約 US$85/月；SendForensics 80+ | ≥4 | **M**：Klaviyo 有 reputation repair AI；Customer.io agent 可排程 deliverability 報告 | L（需 seed 信箱網） | H | HubSpot／獨立 SaaS |
| 6 | Shopify↔LINE OA 連接器（繁中、台灣） | CRM PLUS on LINE 39 評論（日本）；JustFlow 支援繁中 0 評論 | ≥5 | **M**：LINE 2027 Q1 內建 AI 客服代理（21 號 F2）；台灣 Shopify 商家數 UNKNOWN | M–L | H（LINE API、訊息計費變動） | Shopify App Store |
| 7 | UTM 產生器／命名規範管理 | Sense 18 評論 US$4–20；Origin 34；多個 0 評論 US$3–25 | ≥8 | **M**：GA4/Shopify 報表；價格被壓低 | S | L | Shopify／HubSpot |
| 8 | 多平台資料同步（HubSpot↔Klaviyo 等） | KAV Labs 20+/300+；Lumo 同步 Klaviyo/HubSpot 名單 | ≥2 | **M**：原生整合存在 | M | H（雙邊 API） | HubSpot／Klaviyo |
| 9 | AI 行銷文案＋品牌語氣＋人工核准 | Mordi、egg（5 評論）、Flow Fill、Cursive 多數 0 評論 | ≥8 | **H**：Klaviyo Composer、Shopify Email、HubSpot Content agent、Postscript Brand Center 均內建 | S | M（LLM 成本） | Shopify |
| 10 | Flow 缺口稽核（缺哪些標準 flow） | Flow Fill 免費層 | ≥1 | **H**：Klaviyo prompt library 已有現成 flow 稽核 prompt（S34） | S | L | Shopify |
| 11 | Email 名單驗證（無效/拋棄式信箱） | EmailVerify、EmailListVerify 0–3 評論 | ≥4 | **M**：ZeroBounce 等大廠 | S（需第三方驗證 API） | M | Shopify |
| 12 | 機器人/假註冊偵測 | ShopiDeck | ≥1 | **M** | M | M | Shopify |
| 13 | SMS 合規檢查（靜默時段、STOP 文字） | 無獨立 App 找到；Postscript/Yotpo 內建 | 0 獨立 | **H**：主流 SMS 平台已內建（S03、S59） | S | H（法規） | — |
| 14 | 主旨行測試／預測 | Cursive 含 AI subject A/B | ≥1 | **H**：各 ESP 內建 A/B 與 AI 主旨 | S | L | Shopify |
| 15 | Email 渲染/跨客戶端預覽 | Litmus（付費方案）、SendForensics | ≥2 | **L–M** 平台；但 Litmus/Email on Acid 已壟斷 | L | H | — |
| 16 | 行銷資料「跨平台營收對帳」（ESP 歸因 vs Shopify 實際） | Flow Fill 以 UTM 自算營收；Origin | ≥2 | **M** | M | M | Shopify |
| 17 | LINE 圖文選單 A/B 測試 | **未找到任何在售產品** | 0 | **M**：Omnichat 有多選單模組；LINE 原生只能一款（S51 自述） | M | H（LINE API） | 無現成市集（UNKNOWN） |
| 18 | LINE 推播前 QA（連結、分眾人數、訊息額度試算） | 未找到 | 0 | **M** | S | M | UNKNOWN |
| 19 | LINE 訊息費用試算／省訊息工具 | 未找到 App；Omnichat 部落格有試算內容 | 0 | **M** | S | M（LINE 費率改動） | 內容行銷／獨立網頁 |
| 20 | HubSpot 行銷 email QA（品牌規範、連結、個人化 token fallback） | SendForensics 部分涵蓋 | ≥1 | **M** | S–M | M | HubSpot |
| 21 | 行銷素材/文案的品牌規範檢查器（非生成，只檢查） | 未找到獨立 App；Postscript Brand Center 內建 | ≥1 | **M–H** | S | M | Shopify／HubSpot |
| 22 | Segment 稽核（重疊、過期條件、空 segment） | Customer.io agent 可排程 segment 稽核（原生） | 原生 | **H**（Customer.io）／**M**（Klaviyo） | S | M | Klaviyo |
| 23 | 稽核結果白牌報告（給代理商） | JetStack 白牌報告 | ≥1 | **L–M** | M | M | HubSpot／代理商 |
| 24 | 多帳戶（代理商）健康檢查儀表板 | JetStack 多 portal；Fluxchek（Klaviyo，GetApp） | ≥2 | **L–M**：平台不做跨客戶視角 | M | M | HubSpot／Klaviyo 代理商社群 |

---

## 4. 前五名候選（INFERENCE，信心低到中）

選擇標準：有人付費的證據 ＞ 平台不太可能內建 ＞ 符合使用者強項（資料工程、eval/測試） ＞ 交付可完全自動。

1. **HubSpot workflow／帳戶稽核（自動化報告，一次性或低月費）**
   - 證據：Portal Audit US$139 一次性、300+ 安裝；JetStack US$1,000/月、100+ 安裝（VERIFIED）。
   - 理由：B2B 付費意願較強；「找出 workflow 衝突/循環/重複報名」本質上是**規則＋測試**問題，貼合 eval/testing 強項；可做免費掃描→付費完整報告。
   - 風險：Breeze 擴張；已有 ≥5 家；HubSpot 抽成 UNKNOWN。

2. **Klaviyo／ESP 的「部署前與定期 QA」（連結、UTM、折扣碼、merge tag fallback、空 segment）**
   - 證據：CodeCatch 只做折扣碼一項（0 評論）；Litmus 收高價方案；各家廠商 checklist 一致指出死連結、錯 segment、錯優惠是最貴的錯誤（PARTIALLY VERIFIED）。
   - 理由：需要**同時讀 Klaviyo 與 Shopify**，跨平台使 Klaviyo 不易完全取代；檢查是確定性的，交付零人工。
   - 風險：付費證據弱；Braze 已做 QA agent，Klaviyo 可能跟進。

3. **CRM 去重與資料清理（HubSpot）**
   - 證據：最強（Dedupely 4K 安裝、227 評論、US$32/月起）。
   - 理由：證明此類需求會長期付費。
   - 風險：已擁擠（≥7 家）；合併不可逆，資料責任高；必須做出明確差異（例如繁中/中日文姓名比對——**是否有需求 UNKNOWN**）。

4. **計費聯絡人最佳化（Klaviyo active profiles／HubSpot marketing contacts），附「為什麼這個人該被 suppress」的解釋與人工確認**
   - 證據：痛點強（Klaviyo 定價抱怨、HubSpot 評論提到要手動改成非行銷聯絡人）；但付費證據弱（ShopiDeck 0 評論、Prune 已下架）。
   - 理由：平台有利益衝突，不會把這件事做得很積極；價值可用「每月省下多少」直接衡量。
   - 風險：**已有失敗案例（Prune 下架）**，表示獲客可能比做產品難；Klaviyo 已有原生「Suppress inactive」。

5. **Shopify↔LINE 官方帳號連接器（繁中、針對台灣/港的 Shopify 商家）**
   - 證據：日本 CRM PLUS on LINE 存活 6 年、39 評論；但 2026 新進者 4 家全為 0 評論。
   - 理由：唯一有「在地優勢」的方向；可做到 LINE 推播 QA、訊息費用試算這種平台沒做的小功能。
   - 風險：台灣電商主流在 SHOPLINE/91APP/Cyberbiz，這些平台市集**不公開價格與安裝數**；台灣 Shopify 商家數 UNKNOWN；LINE API 與計費常改。

**明確不建議（INFERENCE）**：AI 文案＋品牌語氣＋人工核准（#9）、主旨行測試（#14）、SMS 合規檢查（#13）、flow 缺口稽核（#10）——平台已經內建或正在內建，且新進者普遍 0 評論。

**建議的下一步（不在本次範圍，需使用者決定）**：只用公開資料再做一輪——(a) 讀 Portal Audit／JetStack／Dedupely 的評論全文，看買家實際在意什麼；(b) 查 HubSpot 市集開發者抽成與 Klaviyo 外掛的收費機制；(c) 若考慮 #5，先查台灣 Shopify 商家規模。

---

## 5. 限制

- **評論數與安裝數不等於付費數或收入**；HubSpot 安裝數是區間值；Shopify 不公開安裝數。所有 App 收入皆 UNKNOWN。
- Shopify 價格是以 1 TWD = 0.0303 USD 換算後顯示的 TWD 估計值（S01），文中的 US$ 為我再換回的約數。
- 搜尋摘要至少兩次錯報評論數；CSV 中標 PARTIALLY VERIFIED 的列可能有錯。
- 台灣廠商（Appier、漸強、Omnichat、91APP、SHOPLINE）價格全部不公開，資料多為廠商新聞稿／部落格，偏向宣傳。
- Reddit（r/klaviyo、r/hubspot、r/emailmarketing、r/shopify）原文未取得；抱怨主題來自 G2、Capterra、Shopify 評論與社群論壇，部分為競品（Omnisend、ActiveCampaign）撰寫，有利益衝突。
- LINE 台灣外掛市集與 Technology Partner 的開發者條款 UNKNOWN；Tasker 等台灣需求資料沿用 repo 既有 20C，未重新抓取。
- 本次 App 樣本偏向我搜得到的關鍵字（UTM、稽核、去重、LINE、AI email），**不是**市集的隨機或完整抽樣，存在選擇偏差。
- 未建立帳號、未登入、未聯絡任何廠商或賣家。
