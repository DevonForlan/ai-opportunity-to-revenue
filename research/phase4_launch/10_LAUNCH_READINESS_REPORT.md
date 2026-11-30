# 10 — Phase 4 Product Launch Readiness Report

- **日期：** 2026-11-30
- **分支：** `phase4/launch-readiness`（疊在 PR #11 上）
- **產品：** `product/crm-audit` v0.2，暫定名稱「Contact Audit」
- **範圍：** 公開資料研究、本機開發、合成資料、真實瀏覽器自動化。**沒有**對外聯絡、註冊、付費、收款、公開部署，也沒有使用任何真實客戶資料。

## 1. 最終判定：**CONDITIONAL GO**（可以進入「真人驗證與上架準備」，但還不是正式開賣）

**理由：**
- 工程面已達到「可預覽、待發布」：
  - 4 個瀏覽器的 E2E 全過。
  - 400 個 Node 測試通過。
  - 盲測驗收第一次執行 103/111，修正後全過。
  - 容量經過實測並訂出上限。
  - release 流程已用一組丟棄式金鑰完整演練過一次。
- 不給 GO 的兩個原因：
  1. **至今沒有任何一份真實的 HubSpot 或 Mailchimp 匯出檔。**
  2. **沒有任何直接的付費證據。** 競品研究也發現，交付方式和我們類似的產品幾乎沒有吸引力（03 §1.4）。
- 不給 HOLD 的原因：剩下的阻礙都是「必須由真人做、而且成本很低」的事。第一步只是在 HubSpot 免費帳號裡用假聯絡人匯出一份檔案。工程面已經沒有可以繼續做的事。

**轉為 GO 的條件（全部要符合）：**
1. 用真實的匯出檔驗證，並修正所有不一致：HubSpot 英文與中文標題各一份；可以的話再加 Mailchimp 一份。
2. 決定名稱並完成商標初查。
3. 選定收款平台（MoR），並取得會計師的回覆（U1）。
4. 決定 hosting 與網域，並完成 `config/product.json`。
5. 隱私權政策與服務條款經過人工或法律審閱。

**停止條件：** 沿用 03 §4。上線 60 天內訪客 ≥300 人但 0 筆付款 → 停止或轉向；90 天內付費客戶少於 3 位 → 停止開發新功能。

## 2. 成果分類

| 類別 | 內容 |
|---|---|
| **已實作** | 平台 adapter（HubSpot 含多語標題、Mailchimp、Generic CSV）；zip 與編碼處理；分隔字元偵測；新的日期解析器；依級距計算節省金額；A1–A6 補強；前後比較；動作檔；EN／zh-TW 介面；列印報告；無障礙；RWD；授權 v2（訂單編號、exp 必填、撤銷清單、浮水印、agency 方案）；CSP 雜湊；串流解析；容量上限；CI；release 腳本；容量測試工具；營運、授權、資安文件；上市素材草稿 |
| **已測試（開發者）** | 400 個 Node 測試，其中 1 個 release gate 在預覽版跳過；4 個瀏覽器 × 2 個 E2E 情境；release 演練；容量表（TEST_RESULTS §3） |
| **已獨立驗證** | **盲測 held-out 第一次執行：103/111 個測試、624/632 個斷言**。8 個失敗中：1 個是產品缺陷（`--`，已修正），1 個是規格不明確（已決定），6 個是測試者自己的錯誤。<br>**獨立 QA 第一次執行：** 190/219，失敗的 29 個全部已處理。<br>**資安審查：** 沒有 Critical 或 High；Medium 與 Low 已處理，或列為接受的風險 |
| **合成資料結果** | 所有準確度與容量數字都來自合成資料。Phase 3 的 Python 參考實作一致性，只能證明移植正確 |
| **商業假說** | 價格 US$49→99 一次性、agency 10 帳號包 US$199（03 §3 的 H1–H6）；「隱私能提高轉換」（H6）；前後比較帶來回購（H4）；所有市場規模與流量 |
| **尚未驗證** | 真實匯出檔的標題、值與日期格式；HubSpot zh-TW、ja 等標題（PARTIALLY VERIFIED）；Mailchimp 的檔名與 UNSUB_TIME／CLEAN_TIME 欄位；HubSpot 合併重複、以 Record ID 篩選、封存屬性的確切操作路徑；HubSpot 級距表（官方但沒有標日期）；真實 Safari；螢幕閱讀器；各收款平台能否撥款到台灣；hosting 條款 |
| **需要使用者介入** | 見 §6 |

## 3. Phase 4I 最終執行紀錄（commit 前）

| 項目 | 指令 | 結果 |
|---|---|---|
| Node 全部 | `npm test`（unit、adapters、build、independent、heldout、security） | **400 個測試：399 通過、0 失敗、1 跳過**（release gate，只在 `RELEASE=1` 時執行） |
| 真實瀏覽器 | `BROWSERS=chrome,msedge,firefox,webkit npm run test:e2e` | **8/8 通過** |
| Release 演練 | `node tools/release.mjs --public-key <丟棄式金鑰> --skip-e2e` | 通過。產出 HTML、SHA256SUMS、RELEASE_NOTES；release gate 確認內含公鑰。演練產物已刪除；金鑰只存在 scratchpad，**沒有**進 repo |
| 容量 | `npm run perf:browser`（4 個瀏覽器） | 50 萬列：7–18 秒；Chrome 跑 100 萬列：44 秒、1.3 GB heap。**產品上限 100 MB** |
| 文件與程式一致 | 人工逐項對照 | PRD v0.2 增補、ARCHITECTURE、README、TEST_RESULTS、CHANGELOG、i18n 文案都已更新到 v0.2 |

## 4. 已知問題與阻礙（依嚴重度）
1. **沒有真實的匯出檔（阻礙 GO）。** 驗證方法：使用者在 HubSpot 免費帳號建立 20–50 筆**假的**聯絡人，以英文標題、中文標題各匯出一次，在本機用 `dist/crm-audit.html` 跑過，**只把欄位標題清單和錯誤訊息貼給 agent**，不要貼任何聯絡人資料。
2. **沒有直接的付費證據（阻礙 GO）。** 只有上線後的實際測試能回答。
3. **HubSpot 內建工具已經涵蓋一部分功能：** Clean up contacts 與 A1 重疊。產品已經改為主動引導使用者用內建工具；差異化放在「6 項檢查整合在一起、可列印報告、依級距計算節省、前後比較、不需要任何權限」。
4. **前端付費限制可以被繞過：** 屬於接受的風險（LICENSING_AND_PAYMENTS.md）。
5. **AI 成分低：** 這個產品的選擇依據是有付費證據，而不是 AI。這與專案「AI 副業」的初衷有落差，Phase 3 已經記錄。
6. **還不能直接發布的內容：**
   - `site/pricing.html` 裡有一段內部定價假說的 HTML 註解，發布前要刪除。
   - 所有 `{PRICE_*}`、`{SUPPORT_EMAIL}`、`{SELLER_NAME}`、`{DOMAIN}` 佔位字都要替換。
7. **Phase 3 遺留：** 對外的 SEO 文章可能附上合成樣本檔，但 `tests/fixtures/portal.csv` 用了非保留網域（例如 example0.com）。附上之前要改成 example.com、example.org 等保留網域。

## 5. 成本模型（假說；手續費以已查證的為準）

| 項目 | 金額 | 狀態 |
|---|---|---|
| hosting | US$0（Cloudflare Pages／Netlify 免費方案） | UNVERIFIED（條款需要人工確認） |
| 網域 | 約 US$10–20／年 | UNVERIFIED |
| 收款（MoR） | 例如 Gumroad 10%＋US$0.50 | Gumroad 費率 VERIFIED（Phase 3）；其他平台 UNKNOWN |
| 每筆的變動成本 | 手續費，加上約 5 分鐘人工簽發授權碼 | 推論 |
| 一筆 US$49 的淨收入 | 約 US$43.6（以 Gumroad 費率計算，未含稅） | 推算 |
| 損益兩平（現金） | 每年約 1 筆就能打平網域成本；真正的成本是人力時間 | 推算 |
| 維運時間 | 每月約 2–4 小時（容量與 E2E 重跑、HubSpot 文件變動檢查、客服）；如果改成全自動發碼，會多一個需要維運的元件 | 推論 |

## 6. 需要使用者處理的事（agent 沒有權限，或依政策不能做）
1. **真實匯出檔驗證（最優先）：** 見 §4.1。需要建立 HubSpot 免費帳號，這屬於註冊第三方帳號，要由你本人操作。
2. **產品名稱與商標初查。**
3. **收款平台：** 選定 MoR、開立帳號、確認能撥款到台灣，並取得會計師回覆（U1）。
4. **hosting 與網域：** 選定方案並開帳號，填好 `config/product.json`，然後依 `docs/OPERATIONS.md` §5 部署。
5. **法務：** 審閱隱私權政策與服務條款草稿，決定準據法與責任上限。
6. **開源決策：** 選項 A／B／C 見 `docs/LICENSING_AND_PAYMENTS.md` §3。
7. **用自己的帳號處理商業事務：** 目前這個 Claude 帳號是前雇主的 Team 帳號。
8. **Merge PR：** 依序 #5 → #7 → #9 → #10 → #11 → Phase 4 PR。

## 7. 研究產出索引（research/phase4_launch/）
- 01 HubSpot 匯出格式與計費、`hubspot_schema.json`
- 02 競品與差異化、`competitors.csv`
- 03 商業模式證據與定價假說
- 04 多 CRM 擴充、`crm_export_schemas.json`
- 05 資安審查
- 06 UX 審查
- 07 QA／資安／UX 修正紀錄
- 10 本報告

容量與瀏覽器測試的結果在 `product/crm-audit/TEST_RESULTS.md`。
