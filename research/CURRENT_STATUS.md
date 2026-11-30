# CURRENT_STATUS

- **Project**: ai-opportunity-to-revenue
- **Current Phase**: Phase 4 — Product Validation & Launch Readiness（完成；判定 CONDITIONAL GO；見 research/phase4_launch/10）。Phase 2 判定為 HOLD，Phase 3 選定產品並完成 MVP
- **Current Status**: 文件 01–17 已產出並已 push 至 private repo DevonForlan/ai-opportunity-to-revenue；雲端 ChatOps 架構已建立（待設定 Secret 後實測）
- **Last Updated**: 2026-11-30（Phase 4）

## Completed
01–17 全部文件、research/data/*.csv、research/_sources/*；Source Log 已合併（16）。

## In Progress
無。

## Pending
- 人工複核（尤其 04/05 樣本、06 稅務）
- 補查：官方成本價（09 多為 UNKNOWN）、Upwork/Fiverr 內容與 ToS、Contra/Toptal/Arc/Lemon.io 樣本、build-DNA 正確 repo、PCC 標案 API 實測

## Key Findings
- OSS bounty：28 個詳查 0 個可行；最高 Fit 48/100；Algora 實質萎縮（正式關閉 UNKNOWN）
- Freelancer 樣本多為低價（$4–50/hr）；Upwork 403
- 有公開付費證據的方向：標準化 DB 審計（Percona 起價 $11,400；AVP $490，VERIFIED；個人可成交價 UNKNOWN）
- radar 可部分 reuse（MIT），TIP 無程式/價格為推測，idea-hunt 只取 workflow，Shipwright 只參考
- Taiwan：Polar、Contra 官方列台灣；Stripe 自開帳號 UNVERIFIED

## Important Risks
雇主兼職/NDA（未知）、台灣稅務類別、組織政策禁止客戶資料入 AI、平台 ToS 自動化（UNVERIFIED）、樣本小。

## Blockers
- 需使用者在 GitHub UI 設定 `CLAUDE_CODE_OAUTH_TOKEN` secret 與「Allow Actions to create PRs」（見 docs/CHATOPS_SETUP.md）；端到端尚未驗證

## Unknowns
成本實價、P_accept/P_pay、個人顧問可成交價、Upwork/Fiverr 市場、build-DNA（候選：Sudiddii/build-DNA，未確認）。

## Open Questions
2. build-DNA 的正確 owner/repo？
3. 雇主兼職規定？

## Current Recommendation
**CONDITIONAL GO**：Hybrid 半自動系統，P1 = Productized MongoDB/Data 健檢服務（人主導）；Avoid = OSS bounty、Micro-SaaS、Dev tool、Newsletter。見 17。

## Next Actions
1. 使用者複核並回答 Open Questions
2. 完成 Day-0 前置（雇主政策、稅務、收款）
3. 通過後依 15 啟動 7 天 MVP

## Cloud Architecture（2026-11-14）
改為 anthropics/claude-code-action + `CLAUDE_CODE_OAUTH_TOKEN`（取代 gh-aw，PR 待 merge）；Control Issue #2 ChatOps；work job 無 push 權，guard 步驟 push `agent/*` 分支並開 draft PR。詳見 docs/CHATOPS_SETUP.md。

## Phase 1A（2026-11-16）
結論 CONDITIONAL GO → Pilot 驗證（非 build）。Demand 371 列、供給 73 列、Freelance 86 列。MongoDB 專屬購買證據 = 0；台灣公部門有資料庫健檢/升級採購（非 MongoDB）。詳見 research/phase1_productization/00 與 16。

## Phase 1B（AI Application，2026-11-16）
方向調整：第一主線 AI Application/Automation，MongoDB 降為次要。結論 CONDITIONAL GO → 測試獲客＋小型 pilot（非 build）。需求 295／供給 96／Freelance 137。Top 5：AI Assessment、Support Automation、Workflow Automation、RAG Assistant、Eval/Guardrail。私人買家購買證據=0（purchase 126 全為公部門）；AI+DB 差異化無買家證據。詳見 research/phase1b_ai_application/00 與 16。PR #5（Phase 1A）尚未 merge。

## Phase 2（2026-11-17）
判定 **HOLD**（非 GO、非 NO-GO）。審計推翻部分 Phase 1B 結論（20 筆 workflow purchase 為 RPA；internal-assistant 33→4；assessment 7→4）。私人買家嚴格證據天花板：真正私人且有金額=2。Pilot A/B（合成）完成：supportdesk PoC 21 測試通過，HELDOUT 0.80→0.833，危險方向錯誤 2/10；LLM 路徑未測。人工時間未量測，不計算 automation ratio。未滿足 Gate：#5 人工工時、#10 雇主/稅務/法律；需要使用者做 U1（雇主/稅務/收款）、U2（計時人機協作 run）、U4（客戶資料與 LLM 政策），之後才有 U3 獲客測試。未建立 product/ 規格。詳見 research/phase2_validation/00 與 18。PR 堆疊：#5（1A）→ #7（1B）→ Phase 2 PR；皆未 merge。

## 解鎖工具包（2026-11-29）
仍為 **HOLD**。新增 `research/phase2_validation/19_UNLOCK_KIT.md`：U2 改為指令 `supportdesk.cli timed-review`，自動計時，並交替分成手寫基準組與工具輔助組，所以基準不必另外量；U1 列出要問雇主與會計師的問題清單；U4 列出資料處理選項，建議 A（程式在客戶環境執行，LLM 由客戶帳號選用）。supportdesk 測試 21→26，全過。下一步由使用者執行 U2，並同時送出 U1 問題。

## 公開資料彙整（2026-11-30）
U2 計時測試取消，只記錄了 1 筆，不採用。改由 5 份公開資料研究回答（20A–20E 加上 21 的彙整）：
- **AI 草稿省時有限：** 阿里巴巴隨機對照實驗顯示對話時間只減少 1.1%；Brynjolfsson 等人的研究為 +14–15%，主要是新手受益。
- **基本功能被平台內建：** Shopify Inbox 免費；LINE 預計 2027 年第一季推出 AI 客服代理。
- **台灣建置行情：** Tasker 買家預算中位數 NT$2 萬，每件 44–96 人提案。
- **國外：** 單賣建置沒有經證實的個人成交；持續代管有經 Stripe 驗證的案例（ADELANTE，每月 US$900 起，63 個客戶）。

**建議（已被 Phase 3 取代）：** 不開發產品。服務縮小為「修好表現不佳的 AI 客服＋用客戶自己的信件做評估與把關」，在 U1 完成後，由使用者在 Tasker 對既有案件做市集實測，停止條件是 10 份提案或 30 天。判定仍為 **HOLD**。

## Phase 3（2026-11-30）：產品選擇與 MVP
依使用者指示，進入可重複銷售的產品方向，並以事先提交的評分規則比較五個方向（`research/phase3_product/00`、`05`）：
- **D4 MarTech（CRM 帳號健檢）73 分**：在 59,049 種權重組合中有 99.7% 排第 1。
- D3 AI 工作流回歸測試 64 分；D5 台灣電子發票 63 分；D2 AI 客服品質評估 55 分（Intercom 已內建 Fin Evals，已查證）；D1 AI 客服自動化 40 分。

**MVP：** `product/crm-audit`，在瀏覽器內執行的 HubSpot 聯絡人健檢 v0.1：
- 單一 HTML 檔，不連網；有免費／付費分級與離線授權碼。
- JS 測試 13/13 通過，與 Python 參考實作的 ID 完全一致；真實 Edge 無頭模式測試通過。

**其他產出：**
- evalcore（32 個測試）預定開源。
- Pilot 的 3 個 CRM 完成度 bug 已修正（29 個測試）。

**判定：** MVP 已可在本機使用。上線需要使用者完成以下事項：
1. 用一份真實的匯出檔驗證，這是最大的未知。
2. 決定產品名稱與商標。
3. 選定收款平台並取得會計師回覆。
4. 選定主機與網域，並決定是否建立公開 repo。

獲客計畫與停止條件見 `09_GO_TO_MARKET.md`；總結見 `10_PHASE3_FINAL_REPORT.md`。

## Phase 4（2026-11-30）：產品驗證與上市準備
判定：**CONDITIONAL GO**（工程面已可預覽、待發布；正式開賣前需要真人完成真實匯出檔驗證、名稱、收款、hosting、法務審閱）。詳見 `research/phase4_launch/10_LAUNCH_READINESS_REPORT.md`。

**產品 v0.2：**
- 平台：HubSpot（含繁中、日等標題，PARTIALLY VERIFIED）、Mailchimp、Generic CSV。
- 檔案：可讀 zip，支援多種編碼與分隔字元。
- 檢查與報告：依級距計算節省金額、前後比較、EN／繁中介面、列印報告。
- 授權 v2：訂單編號、撤銷清單、浮水印。

**測試：**
- Node：400 個（399 通過、1 個 release gate 在預覽版跳過）。
- E2E：Chrome、Edge、Firefox、WebKit 共 8/8 通過。
- **盲測 held-out 第一次執行：103/111（獨立驗收數字）。**
- 容量：50 萬列 7–18 秒；產品上限 100 MB。

**營運：** CI、release 腳本（已用丟棄式金鑰演練）、OPERATIONS、LICENSING_AND_PAYMENTS、SECURITY_CHECKLIST。

**上市素材（草稿）：** site 下 6 頁加 `_headers`，以及 SEO、demo、marketplace listing、launch checklist。

**最大風險：** 沒有任何真實匯出檔；沒有任何直接付費證據。

**下一步（使用者）：** 用 HubSpot 免費帳號建立假聯絡人並匯出，在本機跑過後，只回報欄位標題與錯誤訊息。