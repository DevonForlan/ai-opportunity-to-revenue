# 04 — 多 CRM / ESP 擴充評估（Phase 4E）

- 日期：2026-11-30（所有來源存取日期皆為 2026-11-30）
- 範圍：只用公開網頁做研究。沒有建立帳號、沒有聯絡任何人、沒有下載任何個人資料。沒有改產品程式碼。
- 證據標籤：VERIFIED（本次讀到官方頁面原文）／PARTIALLY VERIFIED（官方頁面但只看到搜尋摘要、舊版或間接說法）／UNVERIFIED（第三方或推論）／UNKNOWN（找不到）。推論一律標 **INFERENCE**。
- 機器可讀版：`research/phase4_launch/crm_export_schemas.json`
- 注意：Salesforce developer docs 與 ActiveCampaign help center 這次 WebFetch 回 403，相關說法只能列為 PARTIALLY VERIFIED。

---

## 0. 結論先講

1. **現在要做的 adapter 只有一個：Mailchimp audience export。** 它是唯一同時滿足以下三點的平台：(a) 官方明文寫出「unsubscribed 和 non-subscribed 也算進計費聯絡人數」，而且 archive 之後就不算（VERIFIED）；(b) 匯出欄位名稱官方有列出（VERIFIED）；(c) 匯出格式是 CSV，沿用現有 csv.js 就能讀。
2. **Salesforce、Zoho、Pipedrive 都按使用者席次（seat）計費**，所以「幫你省錢」這套說法不成立。這些平台只能用「資料品質」來賣，和 HubSpot 版的核心訊息不同。Salesforce 的資料品質市場確實存在，但價位高、對手強（Cloudingo 年費 US$2,500 起，UNVERIFIED／G2）。建議**延後**。如果要做第二個，選 Salesforce 的 alias-only adapter，用 Data Export 的 API 名稱當欄位名，並在 UI 關掉「省錢」區塊。
3. **Klaviyo** 計費上很適合（按 active profiles 計費，VERIFIED），但官方已經有「Suppress inactive profiles」按鈕（phase 3 S36），而且匯出欄位名稱大多查不到（UNKNOWN）。放第二梯次。
4. **Brevo** 按寄信量計費，不按聯絡人數（PARTIALLY VERIFIED），所以省錢說法不成立，排除。
5. **.xlsx 讀取現在不做。** 請使用者「另存為 CSV UTF-8」就好。技術上可行：瀏覽器原生 `DecompressionStream('deflate-raw')` 已是 Baseline（VERIFIED, MDN），再加上 DOMParser 即可。估計成本約 250–400 行、1–2 天（INFERENCE）。日期序號與 styles 的處理是主要風險。
6. **Generic CSV** 應該做成「所有 adapter 的 alias 聯集 + 手動欄位對應 UI」，不必另寫一套解析器。

---

## 1. 各平台匯出方式與欄位

### 1.1 Mailchimp（Audience export）

| 項目 | 內容 | 標籤 | 來源 |
|---|---|---|---|
| 匯出方式 | Audience > Export audience > Export CSV。也可匯出 segment、tag、group。只有 Owner 和 Admin 能匯出。 | VERIFIED | mailchimp.com/help/view-export-contacts/ |
| 檔案結構 | 可能是 **ZIP，內含 subscribed / unsubscribed / non-subscribed / cleaned 各一個 CSV**。SMS 聯絡人放在另一個資料夾。匯出保留 30 天。 | VERIFIED | 同上 |
| 固定欄位 | MEMBER_RATING, OPTIN_TIME, OPTIN_IP, CONFIRM_TIME, CONFIRM_IP, LATITUDE, LONGITUDE, GMTOFF, DSTOFF, TIMEZONE, CC, REGION, LAST_CHANGED, LEID, EUID, NOTES, TAGS，再加上 audience fields（不含 language），GDPR audience 另有 marketing permissions | VERIFIED | 同上 |
| Audience fields 的標籤 | Email 的 merge tag 是 `EMAIL`（VERIFIED）。新 audience 預設有 first/last name 文字欄位（VERIFIED）。匯出表頭寫成「Email Address / First Name / Last Name」只在 2013 年的第三方討論串看到 | PARTIALLY VERIFIED | getting-started-with-merge-tags、manage-audience-signup-form-fields |
| 日期格式 | 官方只寫「Our system is based on UTC time」。實際格式查不到。第三方論壇有使用者的檔案是日/月/年加 24 小時制 | UNKNOWN / UNVERIFIED | view-export-contacts；Odoo forum |
| 編碼／分隔 | 官方沒寫。推測是 UTF-8、逗號分隔 | UNKNOWN（INFERENCE） | — |
| 退訂／退信欄位 | 由「這列在哪個 CSV 檔裡」決定狀態。UNSUB_TIME、CLEAN_TIME 等欄位名稱查不到官方出處 | VERIFIED（分檔）／UNVERIFIED（欄位名） | view-export-contacts |
| Owner、lifecycle、company | 沒有 owner 和 lifecycle 的概念。company 不是確認過的預設欄位 | VERIFIED（不存在）／UNKNOWN（company） | — |
| **計費** | 「Subscribed, unsubscribed, and non-subscribed contacts are included in your contact count.」「Archived, cleaned, and deleted contacts don't count toward your contact total or the price.」超量時加收聯絡人區塊費用 | **VERIFIED** | about-mailchimp-pricing-plans、mailchimp-pricing-tiers |
| Archive | 「Archived contacts don't count toward your billing tier.」官方也建議 archive 不活躍的聯絡人 | VERIFIED | archive-unarchive-contacts、remove-inactive-contacts |

**對 crm-audit 的意義（INFERENCE）**：Mailchimp 版的「可省下的計費聯絡人」可以直接算出來，等於 unsubscribed 檔的列數 + non-subscribed 檔的列數 + subscribed 中 MEMBER_RATING 低的列數（後者需人工確認）。這比 HubSpot 版更單純，因為 HubSpot 要先判斷 marketing contact status。

### 1.2 Salesforce（Sales Cloud）

| 項目 | 內容 | 標籤 | 來源 |
|---|---|---|---|
| 匯出方式 A | Setup > Data Export（Data Export Service）。產出 ZIP，每個物件一個 CSV（Contact.csv、Lead.csv、Account.csv…）。Weekly（每 7 天，限 Enterprise/Performance/Unlimited）或 Monthly（每 29 天，Professional/Developer）。可選編碼 | PARTIALLY VERIFIED | Trailhead lex_implementation_data_export |
| 匯出方式 B | Report export：Formatted Report 只能存 .xlsx；Details Only 可存 .xlsx/.xls/.csv，表頭是報表欄位的 label | UNVERIFIED（第三方部落格）；Details Only CSV 可選編碼（德文、中文版 Trailhead）為 PARTIALLY VERIFIED | Trailhead manage-reported-data |
| 表頭（Data Export） | **API 名稱**：Id, FirstName, LastName, Email, AccountId, OwnerId, LeadSource, CreatedDate, LastActivityDate, HasOptedOutOfEmail, IsEmailBounced, EmailBouncedDate, EmailBouncedReason。Lead 物件另有 Company、Status | 欄位存在：PARTIALLY VERIFIED（官方 object reference，只看到搜尋摘要）；Data Export 表頭用 API 名稱：INFERENCE | developer.salesforce.com Contact object reference |
| 注意 | Data Export 的 AccountId 和 OwnerId 只有 ID，沒有名稱。要知道 owner 名稱得另外 join User.csv（INFERENCE） | — | — |
| 表頭（Report） | Contact Owner, First Name, Last Name, Account Name, Email, Email Opt Out, Created Date, Last Activity, Email Bounced Reason… | UNVERIFIED（標準 UI label，這次沒能讀到官方頁） | — |
| 日期格式 | Data Export 推測是 ISO 8601。Report 依使用者 locale | UNVERIFIED（INFERENCE） | — |
| 退信 | IsEmailBounced、EmailBouncedDate、EmailBouncedReason 只在啟用 bounce management 時才有值 | PARTIALLY VERIFIED | Contact object reference（舊版） |
| **計費** | Sales Cloud 按每使用者每月計費（Starter Suite US$25…Max US$550/user/mo） | PARTIALLY VERIFIED | salesforce.com/sales/pricing |
| 例外 | Marketing Cloud Account Engagement（Pardot）各版含聯絡人額度（10,000／75,000），月費 US$1,250 起。哪些人算進額度（mailable 或全部），各來源說法互相矛盾 | PARTIALLY VERIFIED（額度）／UNKNOWN（計算規則） | salesforce.com/marketing/b2b-automation/pricing |

### 1.3 Zoho CRM

| 項目 | 內容 | 標籤 | 來源 |
|---|---|---|---|
| 匯出方式 | Data Administration > Export：CSV 最多 200,000 筆、可選 charset；XLSX 最多 50,000 筆、不能選編碼。下載是 ZIP，連結 7 天有效。需要「Export (Module)」權限。每日可匯出次數依版本而定（Free 10 次到 Ultimate 1,000 次）。Record ID 欄位可以排除，代表預設會包含 | VERIFIED | help.zoho.com … export-crm-data |
| UI 標籤（Contacts） | Contact Owner, First Name, Last Name, Account Name, Email, Email Opt Out, Lead Source, Created By, Modified By… | VERIFIED（標準欄位表） | crm-v2-standard-fields-contacts |
| 標籤沒查到 | 「Created Time」「Last Activity Time」不在標準欄位表裡 | UNVERIFIED | 同上 |
| API 名稱 | Owner, First_Name, Last_Name, Email, Account_Name, Email_Opt_Out, Created_Time, Modified_Time, Last_Activity_Time, Lead_Source, id | VERIFIED（API 範例回應） | zoho.com/crm/developer/docs/api/contacts-response.html |
| 日期 | API 是 ISO 8601 加時區（例：`2020-07-31T18:27:24+05:30`）。UI 匯出格式 UNKNOWN | VERIFIED（API）／UNKNOWN（匯出） | 同上 |
| 退信 | Contacts 標準欄位沒有 bounce 欄位 | VERIFIED（不在表內） | 標準欄位表 |
| **計費** | 按使用者計費（Enterprise US$40/user/mo 年繳） | PARTIALLY VERIFIED | zoho.com/crm/zohocrm-pricing-enterprise.html |

### 1.4 Pipedrive

| 項目 | 內容 | 標籤 | 來源 |
|---|---|---|---|
| 匯出方式 | (a) Tools and apps > Export data > People > CSV 或 Excel，只有 global admin 能用，內容是所有 person 欄位加上關聯的 organization。(b) People 清單 > 套用 filter > 齒輪選欄位 > 「...」> Export filter results。檔案保留 28 天 | VERIFIED | support.pipedrive.com/en/article/exporting-data-from-pipedrive |
| 表頭／編碼／日期 | 官方文章都沒寫 | **UNKNOWN** | 同上；data-fields-in-pipedrive |
| **計費** | CRM 按 seat 計費（第三方說年繳約 US$14–79/seat/mo）。Campaigns 加購依訂閱者數分級（VERIFIED：方案與訂閱者上限有關） | PARTIALLY VERIFIED | campaigns-add-on-tiers；pricing 頁 |

### 1.5 Klaviyo

| 項目 | 內容 | 標籤 | 來源 |
|---|---|---|---|
| 匯出方式 | List/Segment > Manage > Export to CSV。可選全部或部分 properties，最多 700 欄。Owner、Admin、Analyst 可匯出。從 Settings > Other > Downloads 下載，保留 30 天 | VERIFIED | help.klaviyo.com/…/115005078687 |
| 欄位 | 文中點名的日期欄位：Profile Created On, First Active, Last Active, Last Open, Last Click。email、first/last name、consent 的確切表頭沒寫 | PARTIALLY VERIFIED／UNKNOWN | 同上 |
| **計費** | 「Your Profiles and Email plan is based on active profiles, meaning profiles that can receive email through Klaviyo.」不論 consent 狀態，只要能收信就算。suppressed 和 deleted 不算。不會自動降級。計數最多 72 小時才更新 | **VERIFIED** | help.klaviyo.com/…/115000976672 |
| 原生替代 | 官方已有「Suppress inactive profiles」功能 | VERIFIED（phase 3 S36） | research/phase3_product/02_martech_sources.csv |

### 1.6 ActiveCampaign、Brevo（簡查）

- **ActiveCampaign**：官方 help 寫「依方案不同，可能只算 active contacts，也可能算全部 contacts」；2025-11-02 以前建立的帳號只算 active（PARTIALLY VERIFIED，只看到搜尋摘要，直接讀取回 403）。第三方說 2025-11-03 之後的新帳號連 unsubscribed 和 bounced 都算（UNVERIFIED）。**如果第三方說法屬實，新帳號的省錢空間會很大**，但匯出欄位這次沒查（UNKNOWN）。值得列入下一輪研究。
- **Brevo**：按每月寄信量計費，不按儲存聯絡人數；各方案有聯絡人儲存上限（Free 最多 100K）（PARTIALLY VERIFIED）。省錢說法不成立，排除。

### 1.7 Generic CSV

不另寫解析器。做法是：(1) 用所有 adapter 的 alias 聯集自動對應欄位；(2) 對不到的必要欄位（至少 email）讓使用者在 UI 手動選；(3) 檔案層級的處理：去 BOM、判斷分隔符號（`,` 或 `;`，歐系 Excel 常用 `;`，INFERENCE）、偵測編碼（UTF-8 失敗時改用 windows-1252 解碼，瀏覽器原生 `TextDecoder` 支援）。日期格式 DD/MM 與 MM/DD 有歧義時，標示為「無法判定」，不要猜。全部屬於 INFERENCE（設計提案）。

### 1.8 Excel（.xlsx）

- 格式：OOXML 是 ZIP 包著 XML（sheet1.xml、sharedStrings.xml、styles.xml）。
- 不加外部套件也做得到：用 `DecompressionStream('deflate-raw')` 解壓（VERIFIED：MDN 標示自 2023-05 起為 Baseline widely available），自己解析 ZIP central directory（約 60–80 行），再用 DOMParser 讀 sharedStrings 和 sheet（約 100–150 行）。日期是 Excel 序號，必須讀 styles.xml 的 numFmt 才能判斷哪些儲存格是日期（約 50–100 行，邊界情況多）。**合計約 250–400 行、1–2 個開發日，再加上測試 fixture（INFERENCE）。**
- 需求面：Salesforce Formatted Report 只能輸出 .xlsx（UNVERIFIED）；Zoho 的 XLSX 上限是 50k（VERIFIED）；Pipedrive 提供 Excel 選項（VERIFIED）。不過這三個平台都另外提供 CSV。
- **建議：現在不做。** 在 UI 偵測 `.xlsx` 副檔名或 ZIP magic bytes（`PK\x03\x04`），顯示「請在 Excel 選『另存新檔 > CSV UTF-8』」的說明即可。成本不到 20 行。等真的有使用者回報卡在 xlsx，再實作。
- 附帶：Mailchimp 也可能給 ZIP。對 Mailchimp 來說 ZIP 支援比 xlsx 更有價值，因為使用者一次丟整包就能拿到四種狀態。ZIP 讀取器（central directory + DecompressionStream）是 xlsx 的子集，大約 80–120 行（INFERENCE）。**建議 Mailchimp adapter v1 先請使用者解壓後多選 CSV，v1.1 再支援直接丟 ZIP。**

---

## 2. 市場與競爭

| 平台 | 計費模式 | 「省錢」說法 | 競爭與規模訊號 | 標籤 |
|---|---|---|---|---|
| HubSpot（現有） | marketing contacts | 強 | Dedupely 4K 安裝、227 評論、US$32/月起；Insycle Dedup 600+ | VERIFIED（phase 3 S24、S25） |
| **Mailchimp** | 聯絡人數，含 unsubscribed | **最強**：unsubscribed 也要付錢，archive 之後就不算 | 原生有「segment 找 inactive 然後 archive」的流程（VERIFIED）；Mailchimp 市集有 ZeroBounce（freemium）、EmailVerify.io（free）等驗證工具（VERIFIED，listing）；Zapier 有 archive 範本（VERIFIED，listing）。**沒找到專門做「audit + 計費解釋」的工具**（找不到不等於不存在） | VERIFIED／INFERENCE |
| Klaviyo | active profiles | 強，但原生有 suppress 按鈕 | Shopify 生態；ShopiDeck 約 US$9–49/月、0 評論；Prune 已下架 | VERIFIED（phase 3） |
| ActiveCampaign | 聯絡人數（新帳號可能算全部） | 可能強 | 沒查 | PARTIALLY VERIFIED |
| Salesforce | seat | 弱（只有 Account Engagement 例外） | AppExchange 去重工具：Cloudingo US$2,500–10,000/年（G2）、DemandTools、Plauti 等，**競爭密集而且價位高** | UNVERIFIED（G2） |
| Zoho CRM | seat | 弱 | 沒查到明顯的資料品質 app 生態 | UNKNOWN |
| Pipedrive | seat（Campaigns 按訂閱者分級） | 弱到中 | Dedupely Pipedrive 版 400+ 安裝（搜尋摘要）；Insycle、EazyMatch 都有上架 | PARTIALLY VERIFIED |
| Brevo | 寄信量 | 無 | — | PARTIALLY VERIFIED |

跨平台的競品：Insycle 支援 HubSpot、Salesforce、Pipedrive、Mailchimp（Capterra），按記錄數計價；第三方報告買家年花費中位數 US$17,276（Vendr，UNVERIFIED）。這代表**多平台資料品質工具有人買單，而且按量計價**，但 Insycle 是 SaaS 連線型。我們的差異點仍然是「離線、不上傳」。

---

## 3. 相鄰產品

| 產品 | 需求證據 | 定價證據 | 判斷 |
|---|---|---|---|
| **CRM Migration Validation**（比對來源與目的地兩份匯出：筆數、email 集合差集、欄位空值率、重複） | HubSpot 官方的 migration 指南建議遷移前記錄每個物件的筆數，遷移後比對筆數、抽查、做 UAT（PARTIALLY VERIFIED，HubSpot blog 搜尋摘要）。Fiverr 上有人把「比對筆數、欄位、deal stage」當服務賣（UNVERIFIED）。**沒找到專門的工具** | 遷移工具本身：Data2CRM／MigrateMyCRM 一次性 US$299–2,999（Capterra，名稱混用，UNVERIFIED）；Migratr 前 500k 筆含在內（listing 文字有亂碼，UNVERIFIED） | **INFERENCE：技術上最便宜**（兩份 CSV 用 email 做 join，現有 parser 和 adapter 直接沿用），而且遷移是一次性、高焦慮的時刻，對「離線不上傳」的需求最強。缺少直接的付費證據。適合當 adapter 完成後的第一個加值功能 |
| CRM Data Quality Monitoring（定期） | Insycle、Dedupely 都強調 continuous scan（VERIFIED，listing） | Dedupely US$32/月起；Insycle 按記錄數計價 | 需要 API 連線或排程，**和「離線單檔」的定位衝突**。不建議 |
| Contact Cost Monitoring | 計費痛點證據最一致（HubSpot、Mailchimp、Klaviyo 官方計費規則） | 現有小工具多半 0 評論或已下架（phase 3） | 這其實就是目前 crm-audit 的核心。擴到 Mailchimp 等於把這個產品擴大，不算新產品 |

---

## 4. 排名與建議

評分 1–5（5 = 最好）。開發成本一欄是「越便宜分數越高」。全部是 **INFERENCE**，依據是上面的證據。

| 排名 | Adapter | 需求證據 | 省錢契合度 | 開發成本 | 競爭（越少越高） | 合計 | 備註 |
|---|---|---|---|---|---|---|---|
| 1 | **Mailchimp** | 4 | 5 | 3（多檔狀態、沒有 owner/lifecycle，要改 audit 規則） | 4 | **16** | 計費規則官方明文；欄位名大多 VERIFIED |
| 2 | Generic CSV（加手動對應） | 3 | 2 | 4 | 3 | 12 | 涵蓋長尾平台；必做，但省錢只能用使用者自填的單價 |
| 3 | Klaviyo | 4 | 4 | 2（表頭 UNKNOWN） | 2（原生 suppress） | 12 | 拿到一份真實匯出的表頭後再做 |
| 4 | Salesforce | 4 | 1 | 4（alias-only，API 名稱已知） | 1 | 10 | 只能賣資料品質；owner 只有 ID |
| 5 | ActiveCampaign | 2 | 4 | 1（全 UNKNOWN） | 3 | 10 | 先補研究 |
| 6 | Zoho CRM | 2 | 1 | 4 | 3 | 10 | API 名稱 VERIFIED |
| 7 | Pipedrive | 2 | 2 | 1 | 2 | 7 | 表頭 UNKNOWN |
| — | Brevo | — | 0 | — | — | 排除 | 按寄信量計費 |

### 現在要做：Mailchimp adapter

理由：(1) 「unsubscribed 也要付錢，archive 之後就不算」是官方原文，可以直接引用在報告上（VERIFIED）；(2) 使用者族群和 HubSpot 不同，屬於小型商家與創作者，對每月帳單更敏感（INFERENCE）；(3) 沿用現有 CSV parser，主要工作是 alias 表和一條「依檔案判斷狀態」的規則。

**Mailchimp alias 表（engine 內部欄位 → 表頭，比對不分大小寫與空白）：**

| 內部欄位 | 表頭 alias | 標籤 |
|---|---|---|
| email | `Email Address`, `EMAIL`, `Email` | `EMAIL` merge tag：VERIFIED；「Email Address」表頭：PARTIALLY VERIFIED |
| firstname | `First Name`, `FNAME` | 欄位存在：VERIFIED；表頭：PARTIALLY VERIFIED |
| lastname | `Last Name`, `LNAME` | 同上 |
| company | UNKNOWN（不是確認過的預設欄位；可選 alias `Company`） | UNKNOWN |
| owner | 無（Mailchimp 沒有這個概念） | VERIFIED（不存在） |
| status（訂閱狀態） | **不是欄位**：看列在 ZIP 裡哪個 CSV（subscribed / unsubscribed / non-subscribed / cleaned）。檔名 UNKNOWN，所以 UI 要讓使用者為每個檔案選狀態，或用檔名關鍵字猜測後請使用者確認 | 分檔：VERIFIED；檔名：UNKNOWN |
| createdate | `OPTIN_TIME`（優先），`CONFIRM_TIME` | VERIFIED（欄位名）；日期格式 UNKNOWN |
| last_activity | **不要用** `LAST_CHANGED`，它記錄的是資料異動，不是互動。互動的代理指標用 `MEMBER_RATING`（1–5） | 欄位名 VERIFIED；1–5 的語意：PARTIALLY VERIFIED |
| optout | 由 unsubscribed 檔推得（`UNSUB_TIME` 等欄位名 UNVERIFIED） | VERIFIED／UNVERIFIED |
| bounce | 由 cleaned 檔推得（`CLEAN_TIME` UNVERIFIED） | VERIFIED／UNVERIFIED |
| marketing_flag / billable | 推導規則：subscribed、unsubscribed、non-subscribed 都計費；cleaned、archived 不計費 | VERIFIED |
| id | `LEID`, `EUID` | VERIFIED |
| 其他 | `TAGS`, `NOTES`, `TIMEZONE`, `CC`, `REGION`, `OPTIN_IP`, `CONFIRM_IP`, `LATITUDE`, `LONGITUDE`, `GMTOFF`, `DSTOFF` 這些歸入 KNOWN_OTHER，不算 custom | VERIFIED |

Audit 規則要調整（INFERENCE）：A1 這類「marketing contact」檢查改成：「unsubscribed 檔的列數 = 可以直接 archive 的計費聯絡人」，「non-subscribed 檔 = 先確認是否還需要」，「subscribed 且 MEMBER_RATING ≤ 2 = 進入 re-engagement 或 archive 候選（官方建議 archive 前先做 re-engagement）」，「cleaned = 已經不計費，不列入可省金額」。日期檢查要能接受多種格式，無法判定時標 UNKNOWN，不要報錯。

### 可選第二個（不建議和 Mailchimp 同時做）：Salesforce alias-only

成本最低，只要在 mapping 加一張表：`Email`、`FirstName`/`First Name`、`LastName`/`Last Name`、`AccountId`/`Account Name`、`OwnerId`/`Contact Owner`、`CreatedDate`/`Created Date`、`LastActivityDate`/`Last Activity`、`HasOptedOutOfEmail`/`Email Opt Out`、`IsEmailBounced`/`EmailBouncedReason`/`Email Bounced Reason`、`Id`/`Contact ID`。要同時關掉省錢區塊，改成呈現資料品質分數。等 Mailchimp 版上線、確認有付費訊號之後再做。

---

## 5. 未知與下一步（需人工）

1. **最關鍵**：拿一份真實的 Mailchimp 匯出（可以是使用者自己的測試 audience，**不要放進 repo**），確認表頭是 `Email Address` 還是 `EMAIL`、ZIP 內的檔名、日期格式、編碼。這是 Mailchimp adapter 唯一的 UNKNOWN 阻礙。
2. Salesforce 官方文件這次 WebFetch 回 403。API 名稱應改由有瀏覽器的人工到 object reference 核對。
3. ActiveCampaign 2025-11-03 計費變更要用官方文件核實。如果屬實，它可能排到第 2 名。
4. 本檔來源尚未寫入 `research/16_SOURCE_LOG.md`（避免和其他平行 agent 同時編輯而衝突），應由主流程合併時補登。

---

## 6. 來源（存取日期皆為 2026-11-30）

Mailchimp
- https://mailchimp.com/help/view-export-contacts/ （VERIFIED）
- https://mailchimp.com/help/about-mailchimp-pricing-plans/ （VERIFIED）
- https://mailchimp.com/help/mailchimp-pricing-tiers/ （VERIFIED）
- https://mailchimp.com/help/archive-unarchive-contacts/ （VERIFIED）
- https://mailchimp.com/help/getting-started-with-merge-tags/ （VERIFIED, EMAIL tag）
- https://mailchimp.com/help/manage-audience-signup-form-fields/ （VERIFIED, 預設 name/address/phone 欄位）
- https://mailchimp.com/help/remove-inactive-contacts/ （PARTIALLY VERIFIED, 搜尋摘要）
- https://mailchimp.com/integrations/zerobounce/ 、https://mailchimp.com/integrations/emailverify/ （PARTIALLY VERIFIED, 搜尋摘要）
- https://groups.google.com/g/mailchimp-api-discuss/c/6FdsFFVbo5c （UNVERIFIED, 2013）

Salesforce
- https://developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/sforce_api_objects_contact.htm （PARTIALLY VERIFIED, 403）
- https://developer.salesforce.com/docs/atlas.en-us.api_asynch.meta/api_asynch/datafiles_field_names.htm （PARTIALLY VERIFIED）
- https://trailhead.salesforce.com/content/learn/modules/lex_implementation_data_management/lex_implementation_data_export （PARTIALLY VERIFIED）
- https://trailhead.salesforce.com/content/learn/projects/create-reports-and-dashboards-for-sales-and-marketing-managers/manage-reported-data （PARTIALLY VERIFIED）
- https://www.salesforce.com/sales/pricing/ （PARTIALLY VERIFIED）
- https://www.salesforce.com/marketing/b2b-automation/pricing/ （PARTIALLY VERIFIED）
- https://www.g2.com/products/cloudingo/pricing （UNVERIFIED）

Zoho
- https://help.zoho.com/portal/en/kb/crm/data-administration/export-data/articles/export-crm-data （VERIFIED）
- https://help.zoho.com/portal/en/kb/crm-v2-1/sales-force-automation/contacts/articles/crm-v2-standard-fields-contacts （VERIFIED）
- https://www.zoho.com/crm/developer/docs/api/contacts-response.html （VERIFIED）
- https://www.zoho.com/crm/zohocrm-pricing-enterprise.html （PARTIALLY VERIFIED）

Pipedrive
- https://support.pipedrive.com/en/article/exporting-data-from-pipedrive （VERIFIED）
- https://support.pipedrive.com/en/article/data-fields-in-pipedrive （VERIFIED, 沒有列表頭）
- https://support.pipedrive.com/en/article/campaigns-add-on-tiers （PARTIALLY VERIFIED）
- https://pipedrive.com/en/marketplace/app/dedupely/daeafd7d3dd9c2a2 （PARTIALLY VERIFIED）

Klaviyo／ActiveCampaign／Brevo／其他
- https://help.klaviyo.com/hc/en-us/articles/115005078687 （VERIFIED）
- https://help.klaviyo.com/hc/en-us/articles/115000976672-How-Klaviyo-Bills-Customers-for-Emails （VERIFIED）
- https://help.activecampaign.com/hc/en-us/articles/115000337324 、…/221073788 （PARTIALLY VERIFIED, 403）
- https://help.brevo.com/hc/en-us/articles/208589409 、https://www.brevo.com/pricing/ （PARTIALLY VERIFIED）
- https://www.capterra.com/p/166929/Insycle/ 、https://www.vendr.com/marketplace/insycle （UNVERIFIED）
- https://blog.hubspot.com/marketing/crm-data-migration （PARTIALLY VERIFIED）
- https://www.capterra.com/p/146563/Data2CRM-Migration/ （UNVERIFIED）
- https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream/DecompressionStream （VERIFIED）
- research/phase3_product/02_martech_sources.csv（S24, S25, S36–S39；phase 3 已驗證）
