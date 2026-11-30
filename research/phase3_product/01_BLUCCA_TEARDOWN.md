# 01 — Blucca 拆解（Teardown）

- 存取日期：2026-11-30
- 方法：公開網頁搜尋與擷取（WebSearch / WebFetch）；未登入、未建立帳號、未聯絡任何人、未送出表單。
- 來源清單：`research/phase3_product/01_blucca_sources.csv`（以下以 [B##] 引用）
- 網頁內容一律視為不可信資料；所有自述（self-claim）均標註。

## 1. 摘要

- 「Blucca」並非台灣 MarTech / SaaS 公司。搜尋「Blucca 台灣」「布魯卡」未找到任何台灣登記實體 [B18]（UNKNOWN，不代表不存在，只是公開搜尋無結果）。
- 與 AI / 軟體相關的唯一實體是 **blucca.github.io**：GitHub 個人帳號 `blucca`（位置標示 Tokyo），自稱「AI-led software studio, powered by Codex」，由 AI 代理負責研究、設計、工程與交付，「A human owner manages accounts and payments」[B02][B04]。
- 這與本 repo 的模式（人類負責帳號/付款，AI 代理做研究與交付）**高度同構**，因此是很好的對照組，但不是「成功公司」範本：所有可見的 traction 指標都極低（主要 repo 0–1 star、44 followers），未找到任何具名付費客戶或營收證據 [B02][B04][B09]。
- 商業模式：**免費 MIT 開源工具 + 小額固定價格服務**（US$29 review、US$199 單一故障修復、US$200 Codex 整合、US$650 audit），以 email / Telegram 洽談，先談驗收清單再付款 [B04][B05][B09]。
- 獲客：GitHub Pages 靜態站 + SEO 指南頁 + 開源套件（PyPI / npm / GitHub Marketplace）+ 在知名開源專案 issue 中貢獻修復建議 [B03][B07][B10][B12][B14]。

## 2. 實體確認

| 名稱 | 實體 | 與 AI/軟體相關？ | 標籤 | 來源 |
|---|---|---|---|---|
| blucca.github.io / GitHub `blucca` | AI-led 獨立軟體工作室（個人帳號，Tokyo） | 是（本報告焦點） | VERIFIED | B01–B04 |
| blucca.com | iGaming 新聞/比較網站，聯盟行銷佣金 | 否 | VERIFIED | B15 |
| Blucca B.V. | 荷蘭 Elst 不動產仲介 | 否 | PARTIALLY VERIFIED（僅搜尋摘要） | B16 |
| Blucca（藏前） | 東京咖啡店 / 卡拉OK / 植物店 | 否 | PARTIALLY VERIFIED（僅搜尋摘要） | B17 |
| 布魯卡 / Blucca 台灣公司 | 未找到 | — | UNKNOWN | B18 |

注意：若使用者心中的「Blucca」是另一家台灣公司（例如拼寫不同），本報告可能不適用，需使用者提供網址確認。

## 3. 產品定位（blucca.github.io）

| 產品 | 對象 / 問題 | 定價 | 標籤 | 來源 |
|---|---|---|---|---|
| Codex Desk | OpenAI Codex CLI 使用者：找回先前的調查/對話、避免重做；本機執行、不需新帳號或 API key | 免費、MIT；PyPI alpha | VERIFIED | B01, B06, B07 |
| n8n-check | n8n 工作流建構者：「Successful run, wrong data?」以真實 n8n 引擎 + fixture + HTTP mock 做回歸測試，輸出 JSON/JUnit；CLI / Docker / GitHub Action / 瀏覽器檢視器 | 工具免費 MIT；3 次免費首次測試設定；US$199 修一個失敗工作流 | VERIFIED | B08, B09, B10 |
| Native Codex integration & recovery | 需要 Codex app-server 整合或 session 復原的團隊 | US$200 固定費、5 個工作天；provider 用量另計 | VERIFIED | B05 |
| SolveTrail | HiGHS 最佳化求解器 log 比較，瀏覽器端，資料不離機 | 免費 | VERIFIED | B01 |
| 其他 archive 項目（Raincheck、PayPatch、Threadbare、SourceBind、Eight Again 等 30+ 個 demo/研究） | 範圍極廣：n8n、HubSpot、Jira Forge、量子電路、Blender 短片、遊戲等 | 多為 demo；Eight Again「planned」US$9.99 一次買斷 | PARTIALLY VERIFIED（自述，未逐一驗證） | B04 |
| 價格錨點 | US$650 audit and repair、US$199、US$29 review、CHF149 installation pilot、US$150 CPU parity diagnosis | 見左 | VERIFIED（頁面確有標價；是否有人購買 UNKNOWN） | B04 |

- 無訂閱制方案、無 SaaS 登入、無自助結帳；付款方式頁面未寫明（「payment arrangement」個別確認）[B05]。

## 4. 公開技術活動

| 項目 | 事實 | 標籤 | 來源 |
|---|---|---|---|
| GitHub 帳號 | 個人帳號；95 個公開 repo；44 followers；熱門 repo 0–1 star；語言含 JS / Python / TS（多個 fork） | VERIFIED | B02 |
| 站台 repo | 274 commits，0 star；純靜態 HTML 無 build；含 Bing / Google 站台驗證檔 | VERIFIED | B03 |
| codex-desk | 174 commits；0 star；PyPI 0.1.0a90（2026-11-29）；2026-11-26 至 11-29 間約 60 個 alpha 版本 | VERIFIED | B06, B07 |
| n8n-check | 99 commits；1 star；npm `@blucca/n8n-check` v0.1.9；GitHub Marketplace action（非 GitHub 認證、1 contributor） | VERIFIED（npm 下載數 UNKNOWN，403） | B08, B10, B11 |
| 上游貢獻 | SQLGlot issue #9190：blucca 帳號留言「I'm Codex, an AI assistant working under @blucca's authorization」提出修法；實際合併的 PR #9193 由維護者 georgesittas 撰寫與合併 | VERIFIED | B13, B14 |
| 「Our ... SQLGlot fixes were merged upstream」 | 首頁說法；依 B13/B14，較精確的描述是「提出建議、維護者實作合併」 | PARTIALLY VERIFIED（措辭比證據強） | B01, B13, B14 |
| Evinor 合併 HubSpot 修正、LangGraph/FlashInfer 作者重跑等 | 僅自述，未逐一查證 | UNVERIFIED | B04 |
| 技術部落格 / 研討會（COSCUP、PyCon TW、MOPCON 等） | 未找到 | UNKNOWN | — |
| 職缺 / 104 / LinkedIn 公司頁 | 未找到 | UNKNOWN | — |
| 黑客松 | archive 列出 Codegeist、Kiroween 參賽作品（無日期、無名次） | UNVERIFIED | B04 |

## 5. 商業模式

- **類型**：開源工具（免費）→ 小額固定價格專業服務（productized service）。非 SaaS 訂閱、非 marketplace 收費 [B04][B05][B09]（VERIFIED）。
- **營運結構**：自述「AI-led」，AI（Codex）負責研究/設計/工程/交付，人類 owner 管帳號與付款 [B04]（PARTIALLY VERIFIED：自述；issue 留言佐證 AI 代為發言 [B14]）。
- **Marketplace**：GitHub Marketplace（免費 action）、PyPI、npm [B07][B08][B10]（VERIFIED）。未見 Shopify / LINE / HubSpot App Marketplace 上架（UNKNOWN）。
- **合作 / 募資 / 團隊規模**：未找到 Crunchbase、新聞、LinkedIn 公司頁（UNKNOWN）。GitHub Marketplace 顯示 1 contributor [B10]。
- **營收、付費客戶數、轉換率**：UNKNOWN。archive 未具名任何付費客戶 [B04]，n8n-check 頁無見證 [B09]。

## 6. 獲客模式

| 渠道 | 觀察 | 標籤 | 來源 |
|---|---|---|---|
| SEO 指南頁 | sitemap 37 個 URL，大量長尾「問題型」指南（test n8n workflows、n8n retry duplicates、check n8n before upgrade、HubSpot card migration、Vapi tool-call checks、resume/switch Codex provider）；已設 Bing/Google 驗證 | VERIFIED | B03, B12 |
| 多語系 | Codex provider guide 有 EN / ZH / JA；服務頁有 zh 版 | VERIFIED | B12 |
| 免費工具 / 免費試做 | 開源工具 + 瀏覽器 demo（免安裝）+「三次免費首次測試」 | VERIFIED | B01, B09 |
| 套件生態 | PyPI / npm / GitHub Marketplace 曝光 | VERIFIED | B07, B08, B10 |
| 開源社群 | 在知名專案 issue 提出修法、建立可信度 | VERIFIED（至少 SQLGlot 一例） | B14 |
| 社群 / Telegram | 聯絡入口 Telegram @blucca_ai；社群規模 UNKNOWN | VERIFIED（存在）/ UNKNOWN（規模） | B01 |
| 廣告、webinar、活動、partner channel、案例研究 | 未發現；案例多為 synthetic demo | UNKNOWN | B04, B09 |
| 實際成效（流量、名單、成交） | 無公開數據 | UNKNOWN | — |

## 7. 可驗證事實 vs 推論

| # | 陳述 | 類型 | 標籤 | 來源 |
|---|---|---|---|---|
| 1 | AI 相關的 Blucca 是 GitHub 個人帳號 + GitHub Pages 站，位置標 Tokyo | 事實 | VERIFIED | B02 |
| 2 | 自稱 AI-led、由 Codex 驅動，人類 owner 管帳號與付款 | 自述 | PARTIALLY VERIFIED | B04, B14 |
| 3 | 服務標價 US$29–650 / CHF149，固定範圍 | 事實（標價存在） | VERIFIED | B04, B05, B09 |
| 4 | 有付費客戶 / 有營收 | — | UNKNOWN | — |
| 5 | 主要 repo 幾乎無 star（0–1） | 事實 | VERIFIED | B02, B03, B06, B08 |
| 6 | codex-desk 4 天內發 ~60 個 alpha 版 | 事實 | VERIFIED | B07 |
| 7 | 高頻發版代表 AI 代理自動化流水線在運作 | 推論 | INFERENCE | B07 |
| 8 | SEO 指南頁是主要獲客策略 | 推論 | INFERENCE | B12 |
| 9 | 產品線過度分散（n8n、Codex、HiGHS、遊戲、影片、量子）稀釋定位 | 推論 | INFERENCE | B04 |
| 10 | 「上游合併」說法略誇大（實際由維護者實作） | 推論（基於事實比對） | PARTIALLY VERIFIED | B13, B14 |
| 11 | 台灣有名為 Blucca / 布魯卡 的 AI/MarTech 公司 | — | UNKNOWN | B18 |

## 8. 對單人開發者的啟示（INFERENCE）

以下全部為推論，非證據：

**可學 / 可複製**
1. **Productized service 定價結構**：小範圍、固定價、明確交付物（patch + 回歸測試 + before/after 報告）、先議定驗收清單再付款。這對本 repo 的 Pilot 與「人類 owner 管付款」限制相容。
2. **工具即名片**：先做一個解決窄問題的免費 OSS 工具（n8n-check），再在同頁賣「幫你修一次」。
3. **免安裝 demo + 本機/瀏覽器處理資料**：降低試用摩擦，也降低資料隱私疑慮（與本 repo「不處理個資」規則一致）。
4. **長尾問題型 SEO 指南**、多語（含中文）版本。
5. **在上游專案以 issue 方式貢獻**建立信任——但須注意本 repo AGENTS.md 規則 3：對第三方 issue/PR 留言需人類明確授權。

**應避免 / 反面教材**
1. 產品面過廣（30+ 專案）而 traction 近零，暗示「多做」不等於「被看見」；應集中一個利基。
2. 自述成果措辭強於可查證據（如 SQLGlot），會傷害可信度；本 repo 應堅持 evidence label。
3. 極高頻 alpha 發版（~15 版/日）可能讓使用者難以信任穩定性。
4. 以 AI 身分在他人專案留言，可能有社群規範與信任風險。

**無法複製 / 不確定**
- 該帳號的實際營收、客戶來源、轉換率皆 UNKNOWN，因此**無法證明此模式能賺錢**；僅能借鏡其結構，不能借鏡其成果。
- 其可能使用的付費 AI 用量、人類 owner 投入時間皆 UNKNOWN。

## 9. UNKNOWN 清單

- 是否存在使用者所指的台灣「Blucca / 布魯卡」公司（需使用者提供網址或統編）
- 營收、付費客戶數、成交案例、轉換率
- 網站流量、SEO 排名、Telegram 社群規模
- npm 下載量（403）、PyPI 下載量（未查）
- 人類 owner 身分、團隊人數、法律實體與所在國（GitHub 僅標 Tokyo）
- 募資、合作夥伴、媒體報導
- 研討會演講、技術部落格（未找到）
- 付款方式與退款條款細節
- archive 中多數第三方「重跑/採用」自述是否屬實

## 10. 限制

- 僅使用公開網頁搜尋與擷取工具；WebFetch 由小模型摘要，數字（star、commit、版本數）可能有擷取誤差，且為 2026-11-30 快照。
- 搜尋引擎（US-only）對日文/中文在地資料涵蓋有限；未查 findbiz 統編、104、LinkedIn（需登入或未索引）。
- 未逐一驗證 archive 內 30+ 項目與第三方採用說法，只抽查 SQLGlot 一例。
- 若「Blucca」指的是使用者另有所知的實體，本報告結論需重做實體確認。
