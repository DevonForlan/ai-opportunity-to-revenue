# Phase 4F — 商業模式證據：CRM Contact Audit（暫定名稱）

- 存取日期：2026-11-30。標籤同 `02_COMPETITIVE_DIFFERENTIATION.md`；**INFERENCE** 為判斷。
- **本文件不含收入預測、成交機率或任何「可以賺多少」的說法。**
- 方法限制：
  - IndieHackers 文章頁、G2、Fiverr、Upwork 回 403。
  - TrustMRR 沒有找到 HubSpot 資料清理或稽核類的頁面。
  - 沒有登入、購買或聯絡任何人。

## 1. 證據分層：標價／安裝數 ≠ 估計營收 ≠ 已驗證營收

### 1.1 已驗證營收（例如 Stripe 驗證、公開財報、創辦人揭露）
**本類別一筆都沒有找到（UNKNOWN）。** 以下是我查過的地方：
- TrustMRR 搜尋：沒有 HubSpot 清理或稽核 App。唯一相關的「stuff matters inc」頁面，是 HubSpot 佈景主題商，而且頁面資料互相矛盾。
- IndieHackers：沒有 Dedupely、Koalify、Insycle 的訪談。
- Latka：Dedupely 和 Insycle 都明寫「has not published its revenue」。

### 1.2 第三方估計（不是已驗證營收）
| 對象 | 數字 | 性質 | 標籤 |
|---|---|---|---|
| Dedupely | 2025-09 營收 US$990K；9 人（LinkedIn）；2015 年成立，自籌資金 | Latka **估計**；頁面寫明公司未公布營收 | PARTIALLY VERIFIED（https://getlatka.com/companies/dedupe.ly） |
| Insycle | 2024-06 營收 US$435K（估計）；2020-08 營收 US$98.2K（無來源）；13 人（2025-04）；Pre-seed 募資 US$5 萬 | Latka **估計**；Datanyze 寫 US$1.7M、Prospeo 寫 US$941K，彼此差距大 | PARTIALLY VERIFIED（https://getlatka.com/companies/insycle） |
| HubSpot 市集整體 | 2024-02 估計 1,316 個付費產品、每月約 US$90.8M；Data Management 類 84 個產品、每月約 US$9.6M | 作者以「安裝數 × 假設的方案分布」**推估**，並明說是估計；作者在推銷自己的工具 | PARTIALLY VERIFIED（https://hubspot-marketplace-report-2024.vercel.app） |
| 「修 CSV」副業 | 每月 US$1,500–1,800 | podcast 來賓自述，只看到搜尋摘要 | UNVERIFIED |

**INFERENCE：** Dedupely 和 Insycle 的估計值顯示，「持續去重」這個類別**能**養活小型團隊。但兩家都成立超過 7 年，賣的是訂閱制的持續服務，和我們一次性 CSV 健檢的模式不同。

### 1.3 標價與安裝數（付費意願的弱代理指標）
| 模式 | 例子 | 標籤 |
|---|---|---|
| 一次性軟體報告 | Portal-iQ US$139（300+ 安裝）；wrk US$50／每 1,000 位（40+ 安裝） | VERIFIED／PARTIALLY |
| 按筆數訂閱（去重） | Dedupely US$32/月起（4K）；Koalify 免費 <1 萬筆，之後按 1 萬筆計價（5K）；Insycle US$100–200/月（7K） | VERIFIED |
| 代理商訂閱 | JetStack US$1,000/月（100+ 安裝） | VERIFIED |
| 人工固定價格稽核 | Orange US$975–5,975；Vantage Point US$3,500；Capstan US$3,500–5,000；kai US$1,500 | VERIFIED（前兩家）／PARTIALLY |
| 免費引子 | Avidly 免費行銷聯絡人稽核；Meticulosity 每家代理商免費一次；CRM Grader 免費 | VERIFIED／PARTIALLY |
| 按量付費／API | NeverBounce 每封 US$0.01；ZeroBounce 2,000 個額度 US$39；Apify 去重每 1,000 位 US$1 | PARTIALLY |

### 1.4 反面證據：同一種交付方式或同一個價值主張，卻沒有吸引力
| 產品 | 模式 | 訊號 | 標籤 |
|---|---|---|---|
| CSV Cleanroom | 離線瀏覽器、一次性 US$12、主打隱私 | 7 次瀏覽、0 回覆 | VERIFIED |
| HubSpot Contacts Cleaner | 為省 HubSpot 費用清理聯絡人，每月 US$49 | Product Hunt 6 個 upvote | VERIFIED |
| CRM Grader by Coffee | 免費 HubSpot 資料健檢 | <10 安裝、0 則評論 | VERIFIED |
| Prune（Klaviyo） | 為省錢清理名單 | 已下架（Phase 3 02） | VERIFIED |

**INFERENCE：** 「省錢加清理」的價值主張本身**不足以**吸引使用者。存活下來的產品都有以下其中一項：
- 長期的市集曝光，例如 Dedupely 從 2015 年開始；
- 持續性的痛點，也就是重複會一直回來；
- 代理商通路，例如 Portal-iQ 本身就是 HubSpot 合作代理商。

## 2. 模式比較

| 模式 | 參考對象 | 對本產品（單一 HTML、離線）的可行性 | 付費證據 | 主要風險 | 判斷（INFERENCE） |
|---|---|---|---|---|---|
| 一次性健檢（單一 portal） | Portal-iQ US$139、wrk US$50/千筆 | 高；目前已有 | 中（一次性 App 可以存活） | 沒有回購；需要大量新客戶 | **主力模式**，維持 |
| 免費增值（免費版顯示筆數，付費解鎖清單） | Koalify 免費 <1 萬筆；CRM Grader 免費 | 高；目前已有 | 免費層本身不等於收入；CRM Grader <10 安裝 | 免費版太好用，就不會有人付費 | 維持；免費層要確實回答「能省多少」 |
| 付費完整報告（給代理商的白牌報告） | Meticulosity、JetStack 白牌；代理商服務 US$975 以上 | 中；需要 D2 | 中（供給面證據） | 代理商要的可能是 OAuth 加 workflow 稽核，我們做不到 | **加做 D2**，在代理商方案中測試 |
| 訂閱（單一公司） | Dedupely、Insycle | 低：離線工具很難提供持續價值 | 高，但那是持續**去重** | 和最強的競品正面競爭 | **不做** |
| 定期監控 | JetStack、Insycle 排程 | 很低（需要 API 與伺服器） | 中 | 違反 MVP 的零伺服器架構 | **不做**（第二階段的 OAuth 版本才考慮） |
| 多 portal 代理商方案 | JetStack US$1,000/月 | 中：授權碼可改成「N 個 portal」額度 | 低到中 | 離線狀態無法驗證 portal 數量 | 改成 **10 portal 包**，比每月不限量更合適 |
| 搬遷驗證（前後比較） | 搬遷檢查清單（部落格） | 中；需要 D4 | **低**：沒有找到付費證據 | 需求不明 | 作為 D4 的一個使用情境，不單獨定價 |
| 代為清理的服務 | 代理商稽核 US$975–5,975 | 技術上可行，但牽涉客戶個資與時間 | 中（有標價、沒有成交證據） | **違反公司政策與 AGENTS.md**：要處理他人個資、要對外接案 | **暫不建議**；若要做，須使用者另外授權並取得法律意見 |
| API／批次 | Apify 每千筆 US$1、NeverBounce | 低：需要伺服器 | 低到中 | 和「資料不離開電腦」的承諾衝突 | **不做** |

## 3. 定價假設表（全部是可以被推翻的假設）

| # | 假設 | 價格 | 依據 | 怎樣算成立 | 怎樣算推翻 |
|---|---|---|---|---|---|
| H1 | 單一公司願意為「完整清單＋修正 CSV＋依級距計算節省」付一次性費用 | US$49（起始），30 天後改為 US$99（沿用 09 的依序調價） | Portal-iQ US$139 一次性（VERIFIED）；wrk US$50/千筆 | 30 天內 landing 訪客 ≥300 且 ≥1 筆付款；或免費版使用者 ≥2% 點擊「購買」 | 訪客 ≥300、0 付款，而且 ≥3 位受訪或留言者說「HubSpot 內建的 Clean up contacts 就夠了」 |
| H2 | 提高價格不會明顯降低轉換率，因為節省金額遠高於售價 | US$99 那一期 | Avidly 範例：Pro 每多 5,000 位約 €225/月（代理商自述，PARTIALLY） | US$99 期的付款數 ≥ US$49 期的一半 | US$99 期 0 付款，而 US$49 期 ≥2 筆 |
| H3 | 代理商願意為白牌報告付費（D2） | 10 portal 包 US$199（一次性，12 個月內有效） | Meticulosity、JetStack 白牌；Portal-iQ 評論提到交給客戶（VERIFIED） | 90 天內 ≥1 家代理商購買；或 ≥3 家詢問白牌 | 前 10 筆付款中 0 筆是代理商包；代理商回饋「沒有 workflow 稽核就沒用」 |
| H4 | 有人會回購做前後比較（D4） | 單一 portal 授權，期限由 30 天延長為 12 個月，價格不變；或加購 US$29 | 社群反映重複會回來（VERIFIED） | 付費客戶中 ≥20% 在 90 天內上傳第二份檔案（**離線狀態無法量測**，只能用問卷或 email 回覆） | 沒有任何回購或回覆，就取消 D4 的延伸開發 |
| H5 | 每月 US$29 不限 portal 的代理商訂閱（原 09 方案） | US$29/月 | Dedupely US$32/月（VERIFIED，但那是持續去重） | 只有在 D4 完成、且 H3 成立之後才測試 | **目前缺乏前提**：離線工具沒有持續價值，授權碼也無法驗證「每月」 → 建議先移除 |
| H6 | 隱私（不連網）能提高轉換率 | — | 競品都需要 OAuth（VERIFIED）；但 CSV Cleanroom 0 回覆（VERIFIED） | 付款者或受訪者主動提到「不用給權限」是購買原因（≥2 人） | 0 人提到 → 從主要訴求中移除 |

## 4. 驗證與停止規則（補充 `research/phase3_product/09_GO_TO_MARKET.md` §9，不取代）

1. **上線前的必要條件（沿用 09）：** 用一份真實的 HubSpot 匯出檔驗證欄位格式。D3 的匯入流程也要在同一份檔案上實測；沒有驗證過就不能出現在產品說明中。
2. **第 30 天：** landing 訪客 <300，判定為流量問題，不改價格也不加功能。
3. **第 60 天：** 訪客 ≥300 且 0 筆付款，**停止或轉向**（同 09）。轉向的候選方向：
   - (a) 只賣給代理商的白牌報告（H3）；
   - (b) 停止產品化，只把它當作作品集。
4. **第 90 天：** 付費客戶 <3，停止開發新功能，包括 D4 之後的所有項目。
5. **新增的停止規則：** 在 D1、D2、D3、D5 完成之前，**不開發** D4 以外的任何差異化功能。理由：反面證據（§1.4）顯示瓶頸更可能在流量，而不在功能。
6. **證據更新規則：** 只有出現以下兩種新證據，才調整本文件的判斷：
   - 實際付款，或使用者的原話（要去識別化）；
   - 可以開啟的公開頁面。
   搜尋摘要只能標 PARTIALLY VERIFIED。

## 5. 定價建議（INFERENCE，信心：低）

- **免費：** 不變，顯示分數、各項筆數、10 個範例 ID。另外加上 **D1 的級距試算結果**，讓免費版直接回答「最早何時、能省多少」。
- **單一 portal 完整報告：** 一次性 **US$49 起，第二期測 US$99**。依據：
  - Portal-iQ 的 US$139 一次性價格是上限錨點。
  - 我們沒有 OAuth、沒有 workflow 稽核、沒有品牌，所以**不應該**一開始就訂得比它高。
- **代理商：** 用 **10 portal 包 US$199**，取代原本每月 US$29 不限量的方案，並附白牌可列印報告（D2）。
  - 原因：離線授權無法驗證「每月」與「不限量」。
  - 一次性的包裝比較符合目前的交付方式。
- **不建議：** 單一公司的月訂閱、API、代為清理的服務。
- 所有價格在 landing page 上都標示為「測試中」（沿用 09）。**任何收款都需要使用者授權**：金流帳號與稅務仍待 U1 決定。

## 主要來源（全部存取於 2026-11-30）

- https://getlatka.com/companies/dedupe.ly
- https://getlatka.com/companies/insycle
- https://hubspot-marketplace-report-2024.vercel.app
- https://www.insycle.com/pricing/
- https://ecosystem.hubspot.com/marketplace/listing/koalify-io
- https://ecosystem.hubspot.com/marketplace/listing/portal-audit-system
- https://ecosystem.hubspot.com/marketplace/listing/dedupely
- https://ecosystem.hubspot.com/marketplace/listing/crmgrader-by-coffee
- https://www.orangemarketing.com/pricing-hubspot-portal-audit
- https://vantagepoint.io/packages/hubspot-portal-audit
- https://www.avidlyagency.com/blog/hubspot-marketing-contacts-pricing-cost-reduction
- https://www.producthunt.com/products/hubspot-contacts-cleaner/launches
- https://www.producthunt.com/p/self-promotion/launching-today-csv-cleanup-without-uploading-your-data
- https://knowledge.hubspot.com/account/understand-marketing-contacts-billing
- 其餘見 `competitors.csv`
