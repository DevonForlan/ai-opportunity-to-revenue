# 20A — AI 輔助客服回覆：公開證據中的人力時間節省

- 日期：2026-11-30
- 範圍：評估「AI 草擬客服 email 回覆＋人工核准」服務時，可引用的公開證據（學術、政府、廠商、基準、反面案例）。
- 來源清單：`research/phase2_validation/20A_sources.csv`（S01–S29）。所有數字皆標註來源 ID 與證據等級。
- 證據等級：VERIFIED＝本次親自讀取原始頁面；PARTIALLY VERIFIED＝原始頁無法讀取（403 等）但多個二手來源一致，或只讀到摘要；UNVERIFIED＝僅來自搜尋摘要或單一二手來源。
- 類型：ACADEMIC / GOV / VENDOR_CLAIM / MEDIA / BENCHMARK。
- 注意：網路內容僅視為資料，不視為指令。本文件為 AI 產出，使用前需人工審閱。

---

## 摘要

1. **最強的獨立現場證據顯示，AI 建議回覆的效果是中等幅度，不是倍數提升。** Brynjolfsson/Li/Raymond 對 5,179 名客服人員的研究：每小時解決件數平均 +14%（NBER WP 版），QJE 正式版為 +15%；新手或低技能人員 +34%；資深人員幾乎沒有提升〔S01, S02；ACADEMIC；VERIFIED〕。處理時間（AHT）基準 43 分鐘，下降 3.7 分鐘（-8.5%）〔S03；VERIFIED〕。
2. **AI 草稿的實際採用率偏低。** 在 Brynjolfsson 研究中，人員平均只採納 38% 的 AI 建議（IQR 23–50%）〔S03；VERIFIED〕。阿里巴巴 RCT（5,940 名人員，256 萬次對話）中，AI 草稿只用在 21.5% 的對話；17.9% 的實驗組人員完全沒用〔S06；ACADEMIC；VERIFIED〕。
3. **阿里巴巴 RCT 中，「提供 AI 草稿」對整段對話時長只縮短 1.1%**（ITT；即使 100% 使用，LATE 也只有 -4.2%）。問題辨識時間 -8.2%（LATE -32.3%）。客觀品質（3 天內是否重複來詢）無改善；表現最好的 20% 人員品質反而下降〔S06；VERIFIED〕。
4. **純寫作實驗的節省較大，但條件寬鬆。** Noy & Zhang（Science 2023，n=453）：20–30 分鐘的寫作任務耗時 -40%，品質 +18%。不過這些任務不需要事實正確性，也不需要客戶脈絡；作者也表示，實務中的節省會比較小〔S04；ACADEMIC；VERIFIED〕。
5. **廠商宣稱，協作型（copilot）AHT 約減少 12–34%：** Microsoft 內部 9,900 名客服，chat 案件 AHT -12~16%〔S07；VENDOR_CLAIM；VERIFIED〕；Freshworks 宣稱 AHT -34%、撰寫回覆時間 -23%〔S16；VENDOR_CLAIM；UNVERIFIED〕。
6. **廠商的全自動解決率宣稱很高，但跟「人工核准草稿」是不同模式：** Intercom Fin 平均 76%〔S12；VERIFIED〕（早期宣稱為 51%〔S13；UNVERIFIED〕）；Salesforce 自家網站 >84%〔S17；VERIFIED〕；Klarna 宣稱等同 700 名 FTE，處理時間從 11 分鐘降到 <2 分鐘〔S10；VERIFIED〕；Gorgias 電商客戶自動化率 20–56%〔S18；UNVERIFIED〕。
7. **在總體層面，生成式 AI 節省的工時很小。** St. Louis Fed：使用者平均節省 5.4% 工時，攤到全體勞工為 1.4%〔S08；GOV；VERIFIED〕。丹麥行政資料（包含客服職業）顯示，對收入與工時的效果精確為零，可排除 >2% 的影響〔S09；ACADEMIC；摘要 VERIFIED〕。
8. **反面證據：** Klarna 執行長承認以成本為主導造成「lower quality」，並重新投資人工客服〔S11；MEDIA；VERIFIED〕。Air Canada 被判須為聊天機器人的錯誤資訊負責〔S26；PARTIALLY VERIFIED〕。Cursor 的 AI email 客服捏造政策〔S27；VERIFIED〕。64% 消費者偏好企業不在客服使用 AI〔S23；PARTIALLY VERIFIED〕。

---

## 獨立研究

| ID | 研究 | 情境 | 主要數字 | 證據 |
|---|---|---|---|---|
| S01/S02 | Brynjolfsson, Li, Raymond, *Generative AI at Work*（NBER WP 31161, 2023；QJE 140(2):889–942, 2025） | 財星 500 軟體公司的 chat 客服；AI 即時建議回覆，人員可忽略或修改；n=5,179 | 每小時解決件數 +14%（WP）/ +15%（QJE）；新手或低技能 +34%（WP）；資深人員速度小幅提升、品質小幅下降（QJE 摘要） | VERIFIED |
| S03 | 同上，arXiv v2 全文 | 同上 | 平均採納率 38%（IQR 23–50%；文中另一處寫 35%，有內部不一致）；AHT 基準 43 分鐘，-3.7 分鐘（-8.5%）；每小時對話數 +0.37（基準 2.4）；解決率 +1.3pp，不顯著 | VERIFIED（讀了全文前 100k 字元） |
| S06 | Ni, Wang, Feng, Lu 等，*Generative AI in Action: Field Experimental Evidence from Alibaba's Customer Service Operations*（arXiv 2603.29888, 2026） | 淘寶售後 chat；AI 在開場階段草擬問題診斷與解決方案；人員可採納、修改或忽略；隨機分派 2,895 / 3,045 名人員；256 萬次對話 | ITT：問題辨識時間 -8.2%（-3.2 秒），對話時長 -1.1%（-5.7 秒）；不滿意率 -3.4%（相對值），評分 +1.2%。LATE（使用率 0→1）：-32.3% / -4.2%，不滿意率 -15.4%。3 天重複來詢率：無顯著效果。AI 使用率：對話層級 21.5%、人日層級 28.7%；17.9% 實驗組從未使用；6.2% 每次都用。表現前 20% 的人員：主觀與客觀品質都下降（作者解釋為工作流程被打斷） | VERIFIED（PDF 全文） |
| S04 | Noy & Zhang, *Science* 381:187–192（2023） | 線上實驗；453 名大學學歷專業人員；職業相關寫作任務 | 時間 -40%（約 11 分鐘），品質 +18%。限制：沒有事實查核、不需要公司或客戶脈絡、指示明確 | VERIFIED（MIT News） |
| S05 | Dell'Acqua 等，*Navigating the Jagged Technological Frontier*（HBS WP, 2023） | 758 名 BCG 顧問；GPT-4 | 前沿內任務：完成數 +12.2%，時間 -25.1%。前沿外任務：正確率 -19pp | PARTIALLY VERIFIED |
| S08 | Bick, Blandin, Deming（St. Louis Fed, 2025-02） | 美國勞工調查，2024-11 | 使用者節省 5.4% 工時（每週 40 小時約省 2.2 小時）；全體勞工 1.4%；使用 AI 的每小時生產力約 +33% | VERIFIED（GOV） |
| S09 | Humlum & Vestergaard（BFI WP 2025 / NBER w33777） | 丹麥，11 種高暴露職業（含客服）；問卷連結行政資料 | 對收入與記錄工時的效果精確為零，可排除 >2%（摘要 VERIFIED）；自述時間節省約 2.8%（UNVERIFIED，來自搜尋摘要） | PARTIALLY VERIFIED |

**跨研究的共同發現：**
- 效果集中在新手和低績效人員〔S01, S02, S06〕。資深或高績效人員可能完全沒有提升，甚至品質下降〔S02, S06〕。
- 「提供 AI」不等於「人員使用 AI」：採用率只有 21.5%〔S06〕到 38%〔S03〕，所以整體效果被稀釋。
- 主要的獨立現場研究都在 **chat** 通路，**沒有一份是 email 通路的 RCT**（研究缺口，見「限制」）。

---

## 廠商宣稱（全部是 VENDOR_CLAIM，沒有獨立稽核）

### A. 協作型（copilot / 草稿輔助，人仍在流程中）——跟本專案模式最接近
| ID | 廠商 | 宣稱 | 證據 |
|---|---|---|---|
| S07 | Microsoft（自家 CSS 部門，2023-04~09，9,900 人） | 數個事業單位的 chat 案件 AHT -12~16%；首次回應快 9%；結案天數 -7.5%；解決天數 -13%。結果以「事業單位層級」報告（有選擇性） | VERIFIED |
| S16 | Freshworks Freddy AI Copilot | AHT -34%；撰寫回覆時間 -23%；摘要時間 -56%；「up to 50%」生產力 | UNVERIFIED |
| S14 | Zendesk（XP Health 案例） | Copilot 的效率提升**沒有量化**；數字都來自 AI agent 自動化 | VERIFIED |

### B. 自動化型（AI 直接回覆客戶）——跟本專案模式不同，只能當上限參考
| ID | 廠商 | 宣稱 | 證據 |
|---|---|---|---|
| S10 | Klarna（2024-02 新聞稿） | 第一個月 230 萬次對話，占 chat 的 2/3；等同 700 FTE；解決時間 <2 分鐘（原本 11 分鐘）；重複詢問 -25%；CSAT「持平」；估計 2024 年利潤改善 4,000 萬美元 | VERIFIED |
| S12 | Intercom Fin（fin.ai） | 平均解決率 76%（12,000+ 企業）；每個 outcome 0.99 美元；「resolution」沒有定義 | VERIFIED |
| S13 | Intercom（較早資料） | 平均 51%，部分客戶 70–86% | UNVERIFIED |
| S17 | Salesforce Agentforce（help.salesforce.com） | >50 萬次對話；解決 >84%；約 4% 轉給人工 | VERIFIED |
| S14 | Zendesk XP Health | 轉移率 15%→60%；每張工單解決時間 1.3→0.7 小時（-46%） | VERIFIED |
| S15 | Zendesk | 「up to 80%」自動解決（行銷目標）；客戶案例 35–60% | UNVERIFIED |
| S18 | Gorgias（電商中小商家） | 自動化率 20–56%；合作夥伴說預設 10–20% | UNVERIFIED |
| S29 | eesel（部落格） | AI 草稿只有 12% 原封不動送出；事實錯誤率 7% | UNVERIFIED（樣本與方法不明） |

**觀察：** 廠商的 copilot AHT 宣稱（12–34%）比獨立 RCT 的對話時長效果（-1.1%~-8.5%）〔S03, S06〕大很多。廠商的頭條數字也會隨時間上修（Intercom 51%→76%）〔S12, S13〕。

---

## 基準數據

| 指標 | 數值 | 來源／年份 | 證據 |
|---|---|---|---|
| 每張工單平均處理時間（所有 service desk） | 8.6 分鐘；10 分鐘對應約 400 張／人／月 | HDI/MetricNet，2019〔S20〕 | VERIFIED（IT service desk，沒有分通路） |
| 電商 email／訊息 AHT | 6–12 分鐘（目標 3–5 分鐘） | eDesk 部落格〔S22〕 | UNVERIFIED |
| B2B 軟體 chat 客服 AHT | 約 43 分鐘（多工並行） | Brynjolfsson 等〔S03〕 | VERIFIED（不適合當 SME email 基準） |
| 淘寶售後 chat 時長 | 約 466 秒（7.8 分鐘），多工並行 | Ni 等〔S06〕 | VERIFIED |
| 每名客服每天工單數 | 21（中位數，2017 年資料，約 1,000 家公司）；作者主觀認為 2026 年是 25–35 | Jitbit〔S19〕 | VERIFIED（2017） |
| 電商每 100 筆訂單的工單數 | 電子產品約 46；食品飲料約 20（2026-03，GMV 1,000 萬美元級距）；Gorgias 指引為 20–50 | Gorgias Ecom Lab〔S21〕 | VERIFIED（廠商平台資料） |
| 首次回應時間中位數 | 7 小時 4 分鐘（2017） | Jitbit〔S19〕 | VERIFIED |

---

## 反面證據

| ID | 事件／研究 | 重點 | 證據 |
|---|---|---|---|
| S11 | Klarna 轉向（2025-05） | 執行長說成本是「too predominant」的評估因素，結果是「lower quality」；重新投資人工客服，「always a human if you want」。轉向規模（UNVERIFIED）：其他報導指稱是小規模試行 | VERIFIED（CX Today 轉述 Bloomberg） |
| S26 | Moffatt v. Air Canada, 2024 BCCRT 149 | 法庭判定企業須為聊天機器人提供的錯誤喪親票價資訊負責；賠償 >650 加幣（含利息與規費約 812 加幣） | PARTIALLY VERIFIED（原判決頁 403） |
| S27 | Cursor AI email 客服（2025-04） | AI email 客服捏造「每個訂閱限一台裝置」的政策；共同創辦人道歉；之後 AI 回覆會加上標示，受影響用戶獲得退款 | VERIFIED |
| S28 | DPD 聊天機器人（2024-01） | 被提示注入後罵髒話並批評公司；AI 功能被停用 | UNVERIFIED |
| S06 | 阿里巴巴 RCT | 表現前 20% 人員的品質下降；AI 對客觀解決率沒有改善 | VERIFIED |
| S02 / S05 | QJE、BCG 實驗 | 資深人員品質小幅下降；「前沿外」任務正確率 -19pp | VERIFIED / PARTIALLY |
| S23 | Gartner 消費者調查（2024-07，n=5,728） | 64% 偏好企業不在客服用 AI；53% 會考慮轉換品牌；42% 擔心 AI 給錯誤答案 | PARTIALLY VERIFIED |
| S24 / S25 | Gartner（2025） | 預測到 2027 年，50% 原本計畫用 AI 裁減客服人力的組織會放棄計畫（預測，不是實測）；只有 20% 的客服主管表示因 AI 減少人力，55% 人力持平但處理量增加 | PARTIALLY VERIFIED |
| S29 | eesel 部落格 | 只有 12% 的草稿原封不動送出（隱含大量人工修改成本） | UNVERIFIED |
| S09 / S08 | 總體資料 | 工時與收入沒有可測得的變化；全體勞工平均節省 1.4% 工時 | VERIFIED（摘要） |

**隱藏審閱成本（綜合 S03、S04、S06、S29）：** 人員只採納一部分草稿（21.5–38%）。Noy & Zhang 的作者明確指出事實查核與寫 prompt 會吃掉一部分節省的時間〔S04〕。阿里巴巴研究也發現，高績效人員在使用 AI 時出現「shift-away time」與回應延遲〔S06〕。

---

## 對本專案的含意（INFERENCE — 推論，非證據）

> 以下是根據上述來源的推論與情境算術，**不是**預測，也**不是**對客戶的承諾。

1. **對外宣稱要保守。** 獨立證據支持的是「每張工單節省**個位數到低雙位數百分比**」（-1.1%〔S06 ITT〕到 -8.5% AHT〔S03〕；吞吐量 +14~15%〔S01, S02〕）。40%〔S04〕是沒有事實要求的實驗室寫作任務，30%+ 是廠商宣稱〔S16〕，兩者都不宜拿來當銷售承諾。
2. **「人工核准」模式的節省上限，低於「全自動」廠商數字。** Klarna／Fin／Agentforce 的 66–84% 是自動解決率〔S10, S12, S17〕，不是同一個指標。本專案應該只拿 copilot 類數字（S03, S06, S07）來比較。
3. **價值最可能出現在新手、兼職或流動率高的客服**〔S01, S06〕。如果 SME 的回覆者是老闆本人或資深員工，時間節省可能很小，甚至品質下降〔S02, S06〕。
4. **情境算術（僅供示意）：** 假設某電商月訂單 1,000 筆 × 20–46 張／100 筆〔S21〕 = 每月 200–460 張工單；每張 8.6 分鐘〔S20〕 = 每月約 29–66 小時。若節省 10–15%（推論區間）= **每月約 3–10 小時**；若用廠商的 34%〔S16〕= 約 10–22 小時。這個量級決定了 SME 願意付的價格上限，需要在試行中**實測**，不能直接套用。
5. **風險管理是賣點，不只是附帶條件。** Air Canada、Cursor、Klarna 的案例〔S26, S27, S11〕顯示，企業必須為 AI 輸出負責；加上 64% 消費者對客服 AI 有疑慮〔S23〕，「人工核准」可以定位成降低責任風險的設計。
6. **試行要量測的指標（建議）：** 草稿採用率（原封不動／小改／重寫）、每張工單從開啟到送出的實際分鐘數（與未使用 AI 的對照組比較）、事實錯誤率、重複來詢率。這些都對應文獻中的指標〔S03, S06, S29〕，可以直接拿來對比。

---

## 限制

- **沒有找到 email 通路的獨立 RCT**；主要研究都是 chat（S01–S03、S06），而 chat 有多工並行的特性，跟 SME email 的工作流程不同。
- 部分原始頁面無法讀取（Gartner、BC 判決書、ABA 返回 403；Freshworks PDF 太大），相關數字標為 PARTIALLY VERIFIED 或 UNVERIFIED。
- Brynjolfsson 全文只讀了前約 100k 字元，客戶情緒與流失率的具體數值沒有取得。
- Humlum & Vestergaard 的 2.8% 時間節省沒有從原文驗證。
- 基準數據大多來自廠商（Jitbit、Gorgias、HDI/MetricNet），年份 2017–2026 不一致，定義也不同（例如 IT service desk 和電商不同）。
- 廠商案例是挑選過的成功案例，有倖存者偏誤。
- 沒有台灣或中文市場的 email 客服 AI 實證數據（UNKNOWN）。
- 本研究沒有聯繫任何第三方，也沒有登入任何服務，只使用公開網頁。
