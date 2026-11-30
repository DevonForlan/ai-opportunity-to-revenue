# 20E 替代變現模式：客服信件分流＋草稿＋人工核准能力

> 存取日期：2026-11-30。來源見 `20E_sources.csv`（E01–E39）。標籤：VERIFIED／PARTIALLY VERIFIED／UNVERIFIED／SELF_REPORTED。
> 所有「對本專案的含意」皆為 **INFERENCE**。不含任何對使用者的收入保證。私人個人姓名已省略。

## 摘要

- **公開、可驗證的收入證據最強的不是「賣範本」，而是「訂閱制的託管服務」與「平台市集上的小型付費 App」。** 最具體的一筆：一家為 Shopify/DTC 品牌提供「託管 AI 客服代理」的小公司，TrustMRR 以 Stripe API 驗證 MRR US$17,303、累計 US$259,972、63 個訂閱、起價 US$900/月（E16，VERIFIED）。公開資料顯示其創辦人先在 Zendesk 市集做小 App（E15，SELF_REPORTED US$3,500 MRR），後轉託管服務（兩者關聯為 PARTIALLY VERIFIED）。
- **反例同樣多且同樣可驗證**：同類 AI 客服微型 SaaS 在 TrustMRR 上累計收入 US$19、US$250、US$1,306（0 活躍訂閱），另一家 MRR US$2,219、6 訂閱且正在求售（E17–E20）。這是存活者偏差的直接證據。
- **範本銷售（A）幾乎沒有可驗證的收入**；n8n 付費範本須自行收款交付（E01），社群回報「付費版 0 銷售」（E02），宣稱月入 US$18k 的「範本」實為客戶導入費（E04）。Gumroad Notion 範本中位估計終身收入 < US$520（E06，且作者自承偏高）。
- **平台原生 AI 正在把「AI 草稿」商品化**：Shopify Inbox 免費且預設開啟 AI 建議回覆（E12）；Commslayer 免費方案含 300 則 AI 草稿/月（E11）；Intercom Fin US$0.99/結案、可接在 Zendesk 上（E22）；台灣 91APP 已內建 AI 客服助手（E38）。
- **聯盟/轉介（D）條款透明且 VERIFIED**（Gorgias 20–40%×2 年；n8n 30%×12 月；Make 35%×12 月；Freshworks 20–30%），但收入取決於受眾與轉介量，無公開的個人實收數據。
- **INFERENCE 排序（兼職單人）**：① 平台市集小 App／內嵌工具（B，先做 1 個窄功能）≈ ② 小規模託管/月費服務（F/G 型「AI 客服營運」）> ③ 聯盟作為附加收入（D）> ④ 教學（E，台灣中文市場可行但需受眾）> ⑤ 獨立微型 SaaS（C）> ⑥ 範本銷售（A，僅作獲客誘餌）。信心：中低。

---

## A. 範本／工作流在市集販售（n8n、Make、Zapier、Gumroad、GPT/Notion 類）

**證據**
- n8n 官方：付費範本僅限「已驗證創作者」（需 3 個範本被核准）；**付款與交付由賣家自行處理**，未交付可被停權（E01，VERIFIED）。n8n 並不替賣家收款，等於沒有站內交易市場。
- n8n 社群 2026-11 討論：唯一具體數據是某人在 Gumroad 上的付費套件「0 銷售」；回覆者普遍認為「範本＋設定服務」比單賣範本好賣（E02，SELF_REPORTED）。
- Latenode 社群：宣稱「每範本 US$50–500/月」、「最好的範本賣約 15 份×US$75」（E03，UNVERIFIED，僅摘要）。
- Skool 社群貼文宣稱「10 個範本月入 US$18k」，但可見項目寫的是「US$4,800/月（4 位客戶）」——**實為客戶導入／月費，不是範本銷售**（E04，SELF_REPORTED）。
- Gumroad 手續費：直銷 10%＋US$0.50；Discover 市集 30%（E05，VERIFIED）。
- Notion 範本（Gumroad）：中位估計終身收入 < US$520（n=365），前 10% > US$7,560；資料來源自稱模型化且偏高（E06，PARTIALLY VERIFIED）。
- TrustMRR 上 n8n 相關工具：Taskwand 累計 US$3,100（MRR US$75）、n8n Builder 累計 US$759、0 訂閱（E07–E08，PARTIALLY VERIFIED）。

**收入數字與標籤**：無任何 VERIFIED 的「客服類 n8n 範本」銷售收入。可見數字多為 SELF_REPORTED 或模型估計。
**首筆收入所需時間**：上架數天可完成；首筆銷售時間 UNKNOWN（證據顯示可能為零）。
**每週工時需求**：製作 5–15 小時/範本（INFERENCE）；持續行銷才是主要成本（需受眾）。
**單人兼職適配度**：工時上適配；**收入證據最弱**。客服範本需連接客戶的信箱/訂單資料，買家通常買的是「結果」而非檔案（E02）。
**主要風險**：零銷售；被免費範本取代（n8n 範本庫大量免費）；支援請求吃掉時間；把客戶資料流程交給不懂的買家造成誤送風險。

## B. 平台市集 App（Shopify App Store、Zendesk Marketplace、Freshworks、HubSpot）

**證據**
- Shopify：首 US$1M 終身營收 0% 抽成，之後 15%；一次性 US$19 註冊；2.9% 處理費（E09，VERIFIED）。
- Shopify「Helpdesk」類別 **249 個 App**（2026-11-30 頁面顯示），前段幾乎全是 AI 客服、多數有免費方案；評論數：Chatty 1,890、Tidio 1,365、Gorgias 709、Commslayer 252，許多新 App 評論 0–10（E10，VERIFIED）。
- Commslayer 免費方案含 300 則 AI 草稿/月，付費約 US$39–299/月（E11，VERIFIED）——「AI 草稿」本身已成為免費基本功能。
- Shopify Inbox（免費）預設開啟 Shopify Magic AI 建議回覆（僅英文）（E12，PARTIALLY VERIFIED）。
- Zendesk Marketplace：約 1,800–1,900 個 App/整合，公開 App 可免費或付費（E13，PARTIALLY VERIFIED；抽成比例未查到）。
- **Swifteq**：Zendesk App 組合，創辦人自述 €20k MRR／300+ 客戶 → 後續 €26k–€44k MRR；**起初是上班時的副業**；Zendesk 原生功能重疊預期損失約 €2k MRR（E14，SELF_REPORTED；日期未逐一確認）。
- **Thank You GPT**（Zendesk App）：US$3,500 MRR、約 40 付費客戶、80 免費；市集頁約 200 訪/月、5–10 安裝/月；首版數週、US$700 成本開發（E15，SELF_REPORTED，2025-01）。

**收入數字與標籤**：Shopify 抽成規則 VERIFIED；個別 App 收入僅 SELF_REPORTED（Swifteq、Thank You GPT）。
**首筆收入所需時間**：Zendesk 案例 3–4 週上架（SELF_REPORTED）；首筆付費時間未揭露 → UNKNOWN。Shopify 需過 App 審核（時間 UNKNOWN）。
**每週工時需求**：開發期每週 10+ 小時（INFERENCE）；上線後支援、平台 API/政策更新為長期固定成本。
**單人兼職適配度**：**中高**——市集提供被動獲客（不需外聯，正好避開本專案最大瓶頸「接觸買家」）；Swifteq 為副業起家的先例（SELF_REPORTED）。但 Shopify 的 AI 客服類別已極度擁擠且平台原生免費。
**主要風險**：平台原生功能取代（已發生，E14）；Shopify 類別 249 家、頭部有千則評論；客戶資料（訂單、信件）處理與隱私責任；平台審核/API 變更；Zendesk 抽成不明。**較窄的利基（非「AI 回覆」本身）較安全**：例如 Swifteq 做的是工單/巨集/知識庫的小功能，而非與平台核心 AI 正面競爭（INFERENCE）。

## C. 獨立微型 SaaS（AI 客服回覆）

**證據（TrustMRR 以金流 API 驗證）**
- **ADELANTE LTD**（Shopify/DTC 託管 AI 客服代理）：MRR **US$17,303**、累計 **US$259,972**、63 訂閱、起價 US$900/月、2023-11 成立（E16，VERIFIED，2026-11-29 更新）。注意：它定位為「managed」——含人工設定與經營，介於 SaaS 與服務之間。
- **Ticketdesk AI**：MRR US$2,219、累計 US$23,500、6 訂閱、2025-07 成立、**創辦人求售**（E17，VERIFIED）。
- **Helploom**：累計 US$1,306、0 活躍訂閱（E18，VERIFIED）。
- **Docuyond**：累計約 US$19（E19）；**Paperchat**：累計約 US$250（E20）（PARTIALLY VERIFIED）。
- IndieHackers 宣稱 US$10k+ MRR 的 AI 郵件助理等（E21，SELF_REPORTED）。
- 價格錨點：Intercom Fin US$0.99/結案、最低 US$49/月，可接 Zendesk/Freshdesk（E22，VERIFIED）；Zendesk、Gorgias 每結案約 US$0.9–2.0（E23，UNVERIFIED，來自競品比較文）。

**收入數字與標籤**：上述 TrustMRR 數字 VERIFIED（以平台的金流 API 驗證為準，非稽核財報）；**明顯的長尾分布：1 家 > US$17k MRR、1 家約 US$2k、多家趨近 0**。TrustMRR 為自願上架樣本，真實失敗率更高（INFERENCE）。
**首筆收入所需時間**：Ticketdesk 自 2025-07 起約 16 個月累計 US$23.5k（VERIFIED 推算平均約 US$1.5k/月）；個別首筆時間 UNKNOWN。
**每週工時需求**：高（產品、計費、多租戶、資安、支援、行銷）；兼職困難（INFERENCE）。
**單人兼職適配度**：**低**——需自行獲客（本專案最弱一環），且直接與 Fin、Gorgias、平台內建 AI 競爭。
**主要風險**：平台原生商品化、獲客成本、客戶資料責任（且公司政策限制 LLM 使用客戶資料，見 18）、流失（Ticketdesk 6 訂閱、Helploom 0 訂閱）。

## D. 支援平台的聯盟／轉介／夥伴計畫

| 計畫 | 佣金 | 期限 | 標籤 |
|---|---|---|---|
| Gorgias affiliate | 20%（<5 客戶）→22%→25%→40%（>100 客戶） | 2 年 | VERIFIED（E24） |
| n8n affiliate | 30%（Cloud Starter/Pro） | 12 個月；€100 起付 | VERIFIED（E25） |
| Make affiliate | 35% | 自註冊起 12 個月；需 US$100 且 3 位付費用戶 | VERIFIED（E26） |
| HubSpot affiliate | 30% recurring | 最多 12 個月；180 天 cookie | PARTIALLY VERIFIED（E27） |
| Freshworks affiliate | 20%→30% 首年營收 | 最多 12 個月 | VERIFIED（E28） |
| Zendesk affiliate | 15% 首年 | 1 年 | PARTIALLY VERIFIED（E29） |

- 算術示例（來自 Gorgias 官方頁）：1 位 US$550/月方案客戶 × 20% × 2 年 = US$2,640（E24）。**這是條款算術，不是任何人的實收證據。**
- 未找到任何個人在這些計畫的 VERIFIED 實收數字。

**首筆收入所需時間**：取決於首位被轉介者付費；Gorgias 季付、Make 需 3 位付費用戶才可提領。
**每週工時需求**：低（若已有內容/客戶流量）；若無受眾則需持續寫內容。
**單人兼職適配度**：作為**附加收入**高（顧問或 App 導入時順帶），作為主收入低。
**主要風險**：利益衝突須揭露；台灣客戶使用 Gorgias/Zendesk 比例 UNKNOWN；需建立帳號與收款（屬 AGENTS.md 需人類授權事項）。

## E. 教學／內容（課程、工作坊）

**證據**
- Hahow「AIGC 工作流」課：售價 NT$9,500、**2,140 人購買**、募資達標 7,133%，媒體估總額逾 NT$1,000 萬（E30，PARTIALLY VERIFIED，2023；主題為 AIGC 職場應用，**非客服自動化**；為毛額）。
- Hahow 分潤：老師自有連結 90%、平台自然流量 50%（扣共同成本後），第三方通路/廣告 22% 費用（E31，VERIFIED，2024 版）。
- Udemy 分潤：自然銷售 37%、老師優惠碼/連結 97%、訂閱池約 15%（E32，PARTIALLY VERIFIED）。
- Udemy 相關課學員數：「Chatbot Development Course」14,689；「Customer Service Mastery with AI」1,162；「AI in Customer Service」8（E33，UNVERIFIED；Udemy 學員數含免費/深度折扣，不可乘以定價）。
- 未找到 Hahow/PressPlay 上「AI 客服自動化」主題課的人數資料（UNKNOWN）。

**收入數字與標籤**：台灣有「AI 工具」大課高銷量的 PARTIALLY VERIFIED 先例；**客服自動化專題課無證據**。Udemy 長尾明顯（8 人 vs 1.4 萬人）。
**首筆收入所需時間**：Hahow 募資型需提案、拍攝、募資期（通常數月，INFERENCE）；Udemy 上架快但自然流量分潤僅 37%。
**每週工時需求**：製作期高（數十小時錄製/剪輯，INFERENCE），後續維護中。
**單人兼職適配度**：中——可非同步、不需接觸單一買家；但需受眾或平台選題，且主題可能太窄（「客服信件」比「AI 工作流」市場小）。
**主要風險**：雇主競業/兼職限制（U1 未解）；AI 工具迭代快使內容過時；成功案例的存活者偏差；平台抽成 50–63%。

## F. 維運月費／「fractional AI engineer」

**證據**
- GoFractional：Lead AI Engineer p25–p75 約 US$114–180/時；以每週 13 小時計約 US$5.9k–9.3k/月（E34，PARTIALLY VERIFIED，美國市場、平台觀察值）。
- A.Team：美國資深 AI 承包 US$130–200/時；月費約比時薪等值低 5–15%（E35，UNVERIFIED）。
- Upwork：第三方分析稱經驗者 US$50–75/時、專家 US$75–200/時；但職缺預算低至 US$5–20/時（E36，UNVERIFIED）。
- E04 的可見項目（「US$4,800/月，4 客戶」）若屬實，實為每客戶約 US$1,200/月的維運模式（SELF_REPORTED）。
- 與 Phase 2 既有證據一致：Freelancer 中位約 US$100、單人 US$3k 以上成交 0 筆（見 18）。

**首筆收入所需時間**：取決於首位客戶（本專案最大瓶頸）。
**每週工時需求**：fractional 角色常見 10–15 小時/週（E34 假設 13 小時）——**對全職上班者可能過高**；小規模「每月調校＋報表」可能 2–4 小時/客戶（INFERENCE，未量測）。
**單人兼職適配度**：中——收入可預測，但需同步回應（客服系統出錯需即時處理），與正職時間衝突。
**主要風險**：雇主利益衝突；回應時間 SLA；美國費率不適用台灣（台灣中小企業付費水準 UNKNOWN）；獲客仍需外聯。

## G. 其他（白牌/代理商、託管服務、台灣平台）

- **託管 AI 客服服務（managed service）**：E16 是本研究中最強的單點 VERIFIED 證據——以「月費＋用量」賣給電商品牌，起價 US$900/月。這是 C 與 F 的混合：用自家工具降低每客戶人工，但賣的是結果。
- **白牌給代理商**：供應商稱代理商授權約 US$97–497/月、或每結案 US$0.20–1.25（E37，UNVERIFIED，供應商撰文）；**未找到任何代理商的實收數字**。且本專案若當「白牌供應商」，等於與 Chatbase、Voiceflow 等競爭。
- **台灣電商平台**：91APP 已內建 AI 客服助手（FAQ 自動回覆、意圖分流），未見第三方 App 市集（E38）；SHOPLINE 2026-01 重建 App Store，已有 AI 客服 App 上架，開發者條款/抽成未查到（E39）。→ 台灣平台內建 AI 會壓縮第三方空間；SHOPLINE 市集可能是在地版「B」，但證據不足（UNKNOWN）。

---

## 比較表

| 模式 | 最強收入證據（標籤） | 首筆收入時間 | 每週工時 | 兼職適配 | 是否繞過「需外聯找買家」 | 主要風險 |
|---|---|---|---|---|---|---|
| A 範本 | 無 VERIFIED；中位 < US$520 終身（Notion，估計） | 上架快；銷售 UNKNOWN | 低–中 | 中 | 部分（仍需受眾） | 零銷售；買家要的是設定服務 |
| B 平台 App | Swifteq €20k+ MRR、Thank You GPT US$3.5k MRR（SELF_REPORTED）；Shopify 0% 抽成（VERIFIED） | 數週上架；付費 UNKNOWN | 中（開發期高） | 中高 | **是（市集被動獲客）** | 平台原生取代；Shopify 類別擁擠 |
| C 獨立 SaaS | 1 家 US$17k MRR、1 家 US$2k、多家 ≈0（VERIFIED） | 長 | 高 | 低 | 否 | 獲客、流失、商品化 |
| D 聯盟 | 條款 VERIFIED；實收 0 筆證據 | 取決轉介 | 低 | 作附加高 | 否 | 量太小、需揭露 |
| E 教學 | Hahow AIGC 2,140 人×NT$9,500（PARTIALLY VERIFIED，非客服題） | 數月 | 製作期高 | 中 | 部分（平台流量） | 主題太窄、雇主限制、過時 |
| F 維運月費 | 費率基準 UNVERIFIED/PARTIALLY；台灣 UNKNOWN | 取決首客 | 2–15（UNKNOWN） | 中 | 否 | 同步回應與正職衝突 |
| G 託管服務/白牌 | ADELANTE US$17.3k MRR（VERIFIED）；白牌實收無 | 取決首客 | 中 | 中 | 否（除非經市集） | 資料責任；與工具商競爭 |

## 對本專案的含意（INFERENCE）

排序理由以三個條件為準：(1) 公開收入證據強度、(2) 是否繞過本專案已確認的最大瓶頸「接觸買家」（18 的 Blocker #4）、(3) 兼職可行性與雇主/資料限制。

1. **B（平台市集小 App，窄功能）——首選實驗。** 唯一能「被動獲客」且有副業起家先例的模式（SELF_REPORTED）。但**不要做「AI 回覆草稿」本身**（Shopify 免費內建、Commslayer 免費 300 則、Fin 可外掛）；應從現有原型中抽出平台沒做好的窄功能，例如：「回覆前的風險閘門／升級判斷」（本原型 HELDOUT 已量化危險錯誤 2/10，見 18）、多意圖偵測、PII 遮蔽、承諾/退款用語稽核。Zendesk 市集的競爭密度與抽成仍 UNKNOWN，需人工查核。
2. **G/F 的混合：小規模託管服務（月費＋人工核准）——次選。** E16 是最強 VERIFIED 證據，模式正是「工具＋人工核准＋月費」，與本原型最吻合；但仍需找客戶，因此不能解決瓶頸，只能提高每位客戶的終身價值。可與 B 疊加：App 帶來的安裝者是託管服務的潛在客戶（E15→E16 的路徑，PARTIALLY VERIFIED）。
3. **D（聯盟）——零成本附加。** 若未來導入時客戶本來就要買 Gorgias/n8n/Make，揭露後收取轉介佣金；不應作為主要模式。
4. **E（教學）——有台灣先例但題目要放大。** 「AI 客服信件自動化」單題市場證據為 0；若做，應以「AI 工作流/自動化」大題、以本原型為案例。需先解 U1（雇主限制）。
5. **C（獨立 SaaS）——不建議。** VERIFIED 的長尾分布顯示多數接近 0，且兼職者難以負擔獲客與支援。
6. **A（範本）——只當獲客誘餌。** 可把去識別化的簡化版放出作為作品集/引流，但不期待直接收入。

**與 HOLD 判定的關係**：以上任何模式都**不改變** 18 的 U1（雇主兼職/NDA、稅務、收款）與 U4（客戶資料與 LLM）前置條件；B 與 G 甚至會讓資料責任更早出現（App 會碰到商家的客戶信件與訂單）。建議下一步仍是 U1/U4，之後若選 B，先做「市集競品與抽成」的桌面查核（Zendesk、SHOPLINE、Freshworks），再決定 1 個窄功能。

## 限制

- **存活者偏差**：TrustMRR、IndieHackers、Skool 均為自願揭露；VERIFIED 僅代表平台以金流 API 驗證，非稽核財報，且只涵蓋願意上架者。
- 多個頁面（IndieHackers、Udemy）回傳 403，相關數字取自搜尋摘要（已標為 SELF_REPORTED/UNVERIFIED）；WebFetch 以小模型摘要網頁，條款與數字仍需人工對照原頁。
- Swifteq 的 MRR 里程碑日期未逐一確認；E15 與 E16 為同一創辦人的連結僅來自 podcast 標題（PARTIALLY VERIFIED）。
- 未取得 Zendesk Marketplace、Freshworks Marketplace、HubSpot App Marketplace、SHOPLINE App Store 的開發者抽成比例。
- 費率基準（F）以美國市場為主；台灣中小企業的付費水準與 AI 客服採用率為 UNKNOWN。
- 台灣「AI 客服自動化」專題課程的銷售數據未找到（UNKNOWN）。
- 未建立任何帳號、未聯繫任何人、未購買任何東西；所有內容需人工審閱後才可使用（依公司政策）。
