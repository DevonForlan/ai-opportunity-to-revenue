# 20D 全球市場：「AI 客服自動化（AI 草擬回覆／AI agent 設定＋人工核准）」誰付錢、付多少、走什麼通路、多擁擠

日期：2026-11-30。資料：`20D_pricing_points.csv`（64 列，P01–P64）。
標籤：VERIFIED = 本輪親自讀到頁面；PARTIALLY VERIFIED = 讀到二手頁面（多為利益衝突的廠商部落格）轉述；UNVERIFIED = 只有搜尋摘要。INFERENCE = 我的推論。
延伸自 `02_PRIVATE_BUYER_EVIDENCE.md`（BASELINE：Freelancer.com 完成案中位約 US$100；單人 ≥US$3k 成交 0 筆）與 `04_SOLO_SUCCESS_CASES.md`，不重做。

## 0. 摘要（數字皆附筆數與標籤）

- **資料量**：64 列，其中 59 列有價格。VERIFIED 32／PARTIALLY 25／UNVERIFIED 7。分面：SUPPLY 37、PARTNER 17、DEMAND 8、CASE 2。來源（不同頁面）約 38 個。
- **「實際購買」證據仍然幾乎為零**（VERIFIED）。本輪沒有讀到任何一筆「SMB 付給單人顧問做 AI 客服設定、有金額」的成交。Fiverr、Upwork 的 gig／Project Catalog 頁面全部 403；評論數只能從搜尋摘要取得（UNVERIFIED：Shopify AI chatbot gig 中有 1 個 37 則評論、1 個 40 則評論，多數只有 1 則）。唯一的規模化交易訊號是 Upwork「Zendesk specialist」類別整體有 2,086 則客戶評論（PARTIALLY，類別層級，非 AI 專案）。
- **供給端價格分成三層**（標價，不是成交價）：
  - 平台接案（Fiverr／Contra／Upwork）：US$20–1,700。中間值大約落在 US$250–600。Contra 上有一個**和本專案幾乎同範圍**的 listing（Shopify AI 客服 agent＋商家核准流程＋護欄），起價 **US$250**（VERIFIED，P41）。
  - 小型代理商的公開價目：一次性 US$1,500–3,750，加上每月 US$590–1,000 的 retainer（PARTIALLY，P19–P24；RevPartners US$2,000／US$3,250 為 VERIFIED，P14–15）。
  - 中大型或企業：US$10,500–17,500，甚至到 US$67k–134k（PARTIALLY，P20、P30、P33）。
- **買家每月付給平台的錢，遠高於設定費**：AI 每次解決收 US$0.50–2.00（VERIFIED：Gorgias $0.90–1.00、Intercom Fin $0.99、HubSpot $0.50；Zendesk PAYG $2.00 為 PARTIALLY）。以 1,500 張工單、60% 自動化計，每月約 US$450–1,800（Macha 的算式，PARTIALLY）。設定費只占第一年總成本的一小部分。
- **託管式「done-for-you AI 客服」已經是 SaaS 價格**：Adelante US$900–2,999／月、無設定費（VERIFIED）；Macha US$299–3,999／月（VERIFIED，自家標價）；Botsify DFY US$149／月（VERIFIED）。這些直接和「顧問設定」競爭。
- **分潤（solo 可拿）**（VERIFIED）：
  - Gorgias affiliate：20–40%，期間 2 年。
  - HubSpot Solutions：20%，期間 36 個月，但每月最低消費 US$400。
  - Chatbase Experts：30%，期間 1 年。
  - Freshworks：首年 20–30%。
  - Zendesk affiliate：首年 15%。
  - Intercom、Gorgias agency 方案：%未公開。
- **需求端**：Freelancer.com 上與 AI 客服相關的公開案共 5 件（VERIFIED）。平均出價 US$85–3,492；每件 47–163 個 bid（極度擁擠）。Zendesk 職缺 5 件全是**人工客服代班**（Malay 兼職 US$2–8／時）。實際替代品是便宜的人力，不是顧問。
- **飽和度**：
  - Shopify App Store「support chat」類別有 **901 個 app**（VERIFIED）。
  - Shopify Inbox 的 AI 草擬回覆在 2024-08 起對合格商家**預設開啟**，app 標示 Free（VERIFIED）。這正好是本專案「AI 草擬＋人工核准」的核心功能。
  - Zendesk 合作夥伴 318 家，約 67–70 家有 AI Agents 認證（PARTIALLY）。

## 1. 供給端價格（標價）

| 層級 | 代表（列號） | 價格 | 標籤 |
|---|---|---|---|
| Gig／平台接案 | Fiverr Gorgias 搜尋頁（P40）「From $20」、約 24 個 gig | US$20 起 | UNVERIFIED |
| | Fiverr Shopify AI chatbot gig（P39），約 19 個 URL | US$50–400 | UNVERIFIED |
| | Upwork chatbot 類別（P44）From $80；FAQ bot 分級（P42） | US$80；US$149–919 | UNVERIFIED |
| | Contra Shopify AI 客服 agent（含核准流程，P41） | US$250 起，1 天交付 | VERIFIED |
| | Fiverr Gorgias AI Agent 三級（P35）；Upwork Gorgias AI Agent Setup（P34） | 約 US$245／595／1,295；US$1,700 | PARTIALLY |
| | 時薪：Upwork Zendesk 專家 US$20–110；Freelancer.com US$19–50；PeoplePerHour US$10–92（P36–38） | — | PARTIALLY |
| 小型代理商 | Platform Freaks Gorgias AI 設定（P22） | US$1,500 直接接案／US$1,700 經 Upwork，7–10 天 | PARTIALLY |
| | Ridgeline audit US$980＋US$590／月（P23–24）；Smart Instinct audit US$750、retainer US$1,000+／月（P19、P21） | — | PARTIALLY |
| | RevPartners HubSpot 客服上線 14 天 US$2,000；bundle 30 天 US$3,250（P14–15） | — | VERIFIED |
| | TalentPop AI 轉型設定 US$2,500 一次性，另加 US$80–200／時（P16–17） | — | VERIFIED |
| | Cloudstride Intercom（P28） | EUR 2,500–7,000+ | PARTIALLY |
| 中型 | Smart Instinct 三級（P20） | US$3,750／10,500／17,500 | PARTIALLY |
| | Open Late Collective CX 專案（P25） | US$5k 起 | PARTIALLY |
| | The SaaSy People 日費（P29） | US$1,295 | PARTIALLY |
| 企業 | Alice Labs（P30） | EUR 60k–120k | PARTIALLY |
| | Ada 導入，Vendr 買方資料（P33） | US$15k–100k+ | PARTIALLY |
| | Capventis Zendesk（G-Cloud，P32） | GBP 10–20k | PARTIALLY |
| 託管／按量 | Adelante（P10）US$900–2,999／月；Macha（P12）US$299–3,999／月；Botsify（P11）US$149／月 | — | VERIFIED |
| | omnie（P26）每張自動化工單 US$0.90–1.00＋US$95；Siena（經 Shero，P13）US$750／月＋US$0.90／張 | — | PARTIALLY／VERIFIED |

觀察（NEW EVIDENCE）：
- 有公開價格的代理商很少。Macha 的整理說，Intercom 合作夥伴只有 3 家公布價格；Zendesk 拉美地區 0 家公布（PARTIALLY）。Shero、Faye、custo.tech 等都寫「上 call 報價」。
- 「audit 先行、費用可抵扣 build」在全球也是常見話術：Smart Instinct、Cloudstride、Platform Freaks 都這樣做（PARTIALLY）。這與 04 的發現一致，但同樣沒有看到實際成交。

## 2. 實際購買證據（嚴格）

| 類型 | 結果 |
|---|---|
| 單人顧問 AI 客服設定、有金額的 SMB 成交 | **0 筆**（VERIFIED，與 BASELINE 一致） |
| Gig 評論數（購買的代理指標） | 只有搜尋摘要：37、40 則（各 1 個 gig）；多數 gig 只有 1 則（UNVERIFIED，P39–40）。Fiverr 頁面 403，無法核對 |
| 類別層級 | Upwork Zendesk specialist 類別 2,086 則評論（PARTIALLY，P36）。屬於 helpdesk 管理，不一定與 AI 有關 |
| Solo 自述營收 | dev.to 一人 AI 代理商：只有目標價（AI email responder US$400–1,200），自述尚未拿到第一個 Upwork 客戶（VERIFIED，P45）。IndieHackers 兩篇相關貼文 403，未取得 |
| 平台方客戶數 | Gorgias 自稱 16,000+ 商家（P62）；Shopify Gorgias app 709 則評論（P61）。評論提到由**廠商的客戶經理**協助調整設定，代表廠商 CSM 在做顧問的工作 |

結論：公開資料仍無法證明「有人付錢請單人顧問做這件事」。最強的訊號只是「有人標價」以及「有少數 gig 累積了數十則評論」。

## 3. 合作夥伴／分潤（solo 可得的被動收入）

| 計畫 | 條件 | 標籤 |
|---|---|---|
| Gorgias Affiliate（P46） | 引薦客戶付款的 20%（Gold 22%、Platinum 25%、Diamond 40%），**期間 2 年**；季付，經 PartnerStack | VERIFIED |
| Gorgias Agency Partner（P47） | 「industry leading revenue share」，%未公開；partner marketplace，且 Gorgias 有客戶需要服務時優先派 lead | VERIFIED |
| HubSpot Solutions（P51） | 淨營收 20%，**36 個月**；但須每月最低消費 US$400、須取得 1 張認證，且 24 個月內要升到 gold 等級，否則終止 | VERIFIED |
| Chatbase Experts（P52） | 30%，1 年，僅限新客戶 | VERIFIED |
| Freshworks 個人 affiliate（P50） | 首年 20–30% | VERIFIED |
| Zendesk affiliate（P49） | 首年 15% | VERIFIED |
| Intercom Solution Partner（P53） | 有佣金，%未公開；需簽約、上 intro call | VERIFIED |

INFERENCE（算式示意，非預測）：一個 Gorgias Pro 客戶（US$360／月）若再加 AI 用量約 US$300／月，20% 約為 US$130／月，持續 2 年。分潤金額小，但**不需要客戶另外付顧問費**。它可以作為設定費以外的第二收入，或讓顧問降低設定費。HubSpot 每月 US$400 的最低消費門檻，對 solo 不划算。

## 4. 需求端訊號

- **Freelancer.com（2026-11-30，VERIFIED，P54–59）**：
  - 與 AI 客服相關的開放案 5 件。最高是「Claude AI 第一線客服 chatbot」，平均出價 US$3,492、79 bids。其餘平均出價 US$18／時（163 bids）、US$85（110 bids）、US$985（47 bids）。
  - 「gorgias」職缺頁 50 件中，Gorgias 設定案為 0 件。
  - 「zendesk」頁 5 件全是人工客服代班，其中一件時薪 US$2–8。
  - 注意：平均出價 ≠ 預算 ≠ 成交價。
- **Shopify Community（VERIFIED，兩串，2026-05 至 11 月）**：
  - 商家的痛點：漏訊息、VA 生病或週末無人、重複打相同答案、AI 自信地答錯退款／補寄政策。
  - **兩串都沒有任何商家說出付了多少錢**。回覆者多為廠商。
  - 有一位自揭身分的 AI 客服廠商員工建議：**涉及金錢的動作要有人工核准**，並先用自家工單試跑。這方向與本專案的「人工核准」定位一致，但這段話出自廠商，不代表買家需求。
- **Reddit**：搜尋工具無法回傳 reddit.com 結果，old.reddit 也無法抓取 → **UNKNOWN**（限制）。
- **付款者輪廓（INFERENCE，依標價對象推測）**：
  - 付錢的一方是已經在用 Gorgias、Zendesk、Intercom、HubSpot 的電商或 SaaS。他們每月本來就付 US$300–900 的平台費，再加上 AI 用量費。
  - 代理商標價都以「已有 helpdesk、要導入或優化 AI」為範圍，沒有人賣「從零開始的獨立 AI 草擬工具」。

## 5. 飽和度與自助化威脅

1. **平台原生、按結果計價、免設定費**（VERIFIED）：Intercom 明寫「No setup, integration, or platform fees」；Gorgias 沒有設定費，官方文件是純 self-serve 步驟，建議第一週人工檢查 10 張工單；Tidio 的 custom agent 由 Tidio 自己幫客戶設定；HubSpot 提供 28 天免費試用。→ 「設定」這件事本身正被平台吸收。
2. **AI 草擬＋人工核准已經免費**（VERIFIED）：Shopify Inbox suggested replies 自 2024-08-13 起對合格商家預設開啟。最小的商家不需要付費。
3. **託管 AI 客服以月費取代顧問**（VERIFIED）：Adelante、Macha、Botsify、omnie 都是「我們幫你設定好，按量或月費收費、無設定費」。
4. **供給擁擠**：
   - Shopify 支援／聊天類 901 個 app（VERIFIED）。
   - Fiverr「Gorgias setup」約 24 個 gig（UNVERIFIED）。
   - Zendesk 318 家合作夥伴（PARTIALLY）。
   - Freelancer.com 一件 AI 客服案有 47–163 個 bid（VERIFIED）。
5. **價格壓縮**：同一範圍（Shopify AI 客服＋核准流程）在 Contra 起價 US$250（VERIFIED），在 Fiverr 為 US$50–400（UNVERIFIED）。代理商的 US$1,500–3,750 只出現在已有品牌、案例或合作夥伴身分的業者（PARTIALLY）。
6. **自助化沒有完全消滅顧問需求的跡象**（INFERENCE，證據弱）：
   - Gorgias 公開招募服務夥伴，並把 lead 派給夥伴。
   - Upwork Zendesk 類別有 2,000+ 則評論。
   - 代理商普遍把「上線後持續調校」當成 retainer 在賣（Ridgeline US$590／月、Smart Instinct US$1,000／月）。
   - 但這些都是標價，沒有成交量。

## 6. 對本專案的含意（INFERENCE）

1. **全球市場也不是「設定費」生意**。可觀察到的價格錨點有三個：平台接案 US$250–1,700、小代理商 US$1,500–3,750、retainer US$590–1,000／月。後兩者都靠夥伴身分或案例背書；一個沒有評論的新 solo，在 Fiverr、Contra 上會被壓到 US$250 附近。這與 02 的 BASELINE（中位約 US$100、單人 ≥3k 成交 0 筆）方向一致。
2. **差異化不能只是「AI 草擬＋人工核准」**。這個功能已被 Shopify Inbox 免費提供，各平台也預設有 handover。可防守的部分是：
   - 用客戶自己的工單做評估：自動化率與錯誤率的量測，也就是 Pilot A／B 的能力；
   - 涉及金錢動作的護欄設計；
   - 上線後的持續調校。
   這三項正是代理商拿來收 retainer 的範圍。
3. **通路優先序（待人類授權後才能執行）**：
   - (a) 申請 Gorgias agency partner 或 affiliate（20–40%，2 年），借平台派 lead，並在設定費之外收分潤；
   - (b) Upwork、Contra 的固定價 listing（市場錨點 US$250–1,700）用來取得第一批評論；
   - (c) Intercom、Zendesk 夥伴門檻較高（需認證或簽約），第二階段再考慮。
   以上都涉及建立帳號或聯絡第三方，**依 AGENTS.md 第 3 條必須先取得人類授權**。
4. **定價假說（未驗證）**：
   - 入門：固定價 audit／試跑 US$500–1,000（市場 audit 錨點 US$750–980）；
   - 設定：US$1,500 上下；
   - 調校 retainer：US$500–1,000／月；
   - 加上平台分潤。
   以上全部是**標價錨點，不是成交證據**。

## 7. 限制

- Fiverr、Upwork 的 gig、Project Catalog 與職缺頁全部 403。IndieHackers 403。Reddit 無法取得。因此「實際購買」這一欄幾乎只能依賴搜尋摘要（UNVERIFIED）或二手整理。
- 25 列 PARTIALLY 中，有 24 列來自 Macha（getmacha.com），即 P07–P08、P19–P38、P63–P64；只有 P06 不是（來自 Zendesk 官方頁的搜尋摘要）。Macha 本身販售競爭方案，雖已自行揭露，仍有利益衝突；它的讀取日期為 2026-10-14／10-29，價格可能已變動。其中 Smart Instinct、Platform Freaks、Cloudstride 的原站本輪**沒有**直接讀到。
- Freelancer.com 顯示的是平均出價，不是預算或成交價；開放中的案件也可能不會成交。
- 匯率換算（EUR、GBP、INR）為近似值。Gorgias 頁面上有兩組互相矛盾的價格（P01 已註記）。
- 平台價格與分潤條款變動頻繁（例如 HubSpot 2026-04 調價、Zendesk 2026-05 改制），使用前需重新確認。
- 本輪未聯絡任何人、未登入、未建立帳號、未提交任何表單。
