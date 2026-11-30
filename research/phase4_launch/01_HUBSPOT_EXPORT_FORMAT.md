# 01 — HubSpot 聯絡人匯出格式與計費規則（Phase 4B：真實資料相容性）

存取日期：全部 2026-11-30。證據標籤：**VERIFIED**（HubSpot 官方文件，附 URL）／**PARTIALLY VERIFIED**（官方但間接、機器翻譯、未標日期，或多則社群回報一致）／**UNVERIFIED**（單一社群／第三方回報或推論）／**UNKNOWN**（找不到公開來源）。
機器可讀版：`research/phase4_launch/hubspot_schema.json`（30 個欄位定義、date_formats、billing、272 個預設屬性英文標籤）。

> 重要前提：我們仍然**沒有看過任何真實匯出檔**。官方文件只描述匯出選項，沒有一份公開文件展示實際的 CSV 位元組（分隔符號、BOM、日期字串）。下文中所有「實際長相」的推斷都標成 UNVERIFIED 或 UNKNOWN。最便宜的解法仍然是：在 HubSpot 免費帳號用假資料匯出一次（需人類建立帳號；AGENTS.md 禁止 agent 建帳號）。

---

## 1. 匯出機制

| 項目 | 結論 | 標籤 | 來源 |
|---|---|---|---|
| 檔案格式 | 匯出對話框可選 CSV、XLS、XLSX | VERIFIED | [export-records](https://knowledge.hubspot.com/import-and-export/export-records)；[Exports API](https://developers.hubspot.com/docs/api-reference/latest/crm/exports/guide) |
| 預設格式 | 對話框預設選哪個格式 | UNKNOWN | — |
| 包含哪些屬性 | 「Properties and associations in your view（預設）」、「All properties on records」、「All properties and associations on records」 | VERIFIED | export-records |
| 欄位順序 | 檢視匯出：依檢視欄位順序；匯出全部屬性：依字母排序，但 **Record ID 永遠在第一欄**；associations 放在最後 | VERIFIED | export-records |
| 表頭 | 預設為**顯示標籤**（human-readable label），不是內部名稱 | VERIFIED（API 文件明載；UI 由 export-records 間接支持） | Exports API：「By default, property names and values are shown as the human-readable labels.」 |
| 內部名稱／內部值 | 只有 Exports API 的 `exportInternalValuesOptions: ["NAMES","VALUES"]` 能輸出內部名稱與內部值（VALUES 會讓日期變成 timestamp）；UI 沒找到對應選項 | VERIFIED（API）／UNKNOWN（UI） | Exports API |
| 表頭語言 | 匯出步驟有「Language of column headers」下拉選單，預設為使用者設定的語言；**預設屬性的表頭會翻譯，屬性值不翻譯** | VERIFIED | export-records |
| 自訂屬性表頭是否翻譯 | 文件未說明（推測維持建立時的標籤） | UNKNOWN | — |
| 介面語言 | HubSpot 介面支援繁體中文、日文、韓文、簡中、德、法、西等 17 種 | VERIFIED | [hubspot-language-offerings](https://knowledge.hubspot.com/help-and-resources/hubspot-language-offerings) |
| 表頭語言可選清單 | API 文件列出 DE、EN、ES、FI、FR、IT、JA、NL、PL、PT、SV（**沒有 ZH**）；UI 下拉選單是否含繁中 | VERIFIED（API）／UNKNOWN（UI 是否有 zh-TW） | Exports API |
| 分隔符號 | 文件未說明；CSV 一般為逗號。歐洲地區使用者若用 Excel 開啟後另存，可能變成分號 | UNVERIFIED | — |
| 編碼 | 社群多則回報：Excel 直接開 HubSpot CSV 會出現亂碼，需以 65001 (UTF-8) 匯入 → 檔案為 UTF-8；HubSpot 不提供 Shift-JIS 匯出 | PARTIALLY VERIFIED | [community t/topic/17722](https://community.hubspot.com/t/topic/17722)（日文串，2019–2025） |
| BOM | 文件未說明；Excel 亂碼現象暗示**可能沒有 BOM** | UNKNOWN（推論 UNVERIFIED） | — |
| 列數／欄數上限 | CSV/XLSX 超過 1,000,000 列會拆成多檔；XLS 超過 65,535 列；XLS 最多 256 欄、XLSX 16,384 欄、CSV 無欄數上限；CSV 大於 2MB **自動壓成 zip** | VERIFIED | export-records；Exports API |
| 交付 | 以 email 寄下載連結，30 天後失效；24 小時內最多 300 次匯出，同時 3 個 | VERIFIED | export-records |
| 多個 email | 可勾「Include all email addresses」；額外 email 以什麼欄名、什麼分隔方式呈現 | VERIFIED（選項）／UNKNOWN（格式） | export-records |
| Associations | 預設每個關聯欄位最多 1,000 個關聯 record ID ＋名稱；每種關聯物件一欄 | VERIFIED | export-records；Exports API |

**對產品的直接含意**
1. 使用者收到的很可能是 **.zip**（>2MB 的 CSV）或 **.xlsx**。只吃 CSV 的工具必須在 UI 上明講「選 CSV、先解壓縮」，或直接支援 zip/xlsx。
2. 若使用者選「All properties」，檔案會有約 270 個 HubSpot 預設欄位（官方 object definition 列出 272 個預設聯絡人屬性）。目前 `KNOWN_OTHER` 只有 11 個 → **A6 會把幾百個 HubSpot 預設欄位誤判為「自訂屬性」**。這是目前程式碼最確定的錯誤來源。
3. 介面語言為繁中／日文的帳號，預設會匯出**翻譯過的表頭**；目前只認英文與內部名稱 → 找不到「Record ID」直接拋錯。

## 2. 表頭標籤（英文 + 在地化）

英文標籤與內部名稱、型別、選項：**VERIFIED**，來源 [HubSpot contacts object definition（developers, 2026-03）](https://developers.hubspot.com/docs/api-reference/2026-03/crm/objects/contacts/object-definition)（頁面內嵌的屬性 JSON）與 [KB default contact properties](https://knowledge.hubspot.com/properties/hubspots-default-contact-properties)。兩處大小寫不同（例如 dev 文件為「First Name」「Lifecycle Stage」「Last Activity Date」，KB 為「First name」）；目前 `normHeader` 已轉小寫，不受影響。

在地化標籤：取自 HubSpot KB 的 zh-tw／ja／de／fr／es 版本，並已在原始 HTML 中逐字確認字串存在。**但每個在地化 KB 頁都自述為機器翻譯，且為說明文字而非產品介面字串** → 一律標 **PARTIALLY VERIFIED**（不能保證等於實際匯出表頭）。

| 內部名稱 | EN（dev / KB） | zh-TW（KB） | ja（KB） | de（KB） | fr（KB） | es（KB） |
|---|---|---|---|---|---|---|
| hs_object_id | Record ID | 記錄 ID | レコードID | Datensatz-ID | ID de fiche d'informations | ID del registro |
| email | Email | 電子郵件 | Eメール | E-Mail | E-mail | Correo electrónico |
| firstname | First Name / First name | 名字 | 名 | Vorname | Prénom | Nombre |
| lastname | Last Name / Last name | 姓氏 | 姓 | Nachname | Nom | Apellido |
| phone | Phone Number | 電話號碼 | 電話番号 | Telefonnummer | Numéro de téléphone | Número de teléfono |
| company | Company Name | 公司名稱 | 会社名 | Unternehmensname | Nom de l'entreprise | Nombre de la empresa |
| lifecyclestage | Lifecycle Stage | 生命週期階段 | ライフサイクルステージ | Lifecycle-Phase | Cycle de vie | Etapa del ciclo de vida |
| hubspot_owner_id | Contact owner | 聯絡人負責人 | コンタクト担当者 | Für Kontakt zuständiger Mitarbeiter | Propriétaire du contact | Propietario del contacto |
| hs_marketable_status | Marketing contact status | 行銷聯絡人狀態 | マーケティングコンタクトのステータス | Marketingkontaktstatus | Contact marketing | Estado del contacto de marketing |
| hs_marketable_until_renewal | Marketing contact until next update | 行銷聯絡人至下次更新 | 次回の変更反映までのマーケティングコンタクト | Marketingkontakt bis zur nächsten Aktualisierung | Contact marketing jusqu’à la prochaine mise à jour | UNKNOWN（頁面文字被連結切斷） |
| hs_email_optout | Unsubscribed from all email | 已取消訂閱所有電子郵件 | すべてのEメールを配信解除済み | Von allen E-Mails abgemeldet | Désabonnement de tous les e-mails | Darse de baja de todo el correo electrónico |
| hs_email_hard_bounce_reason_enum | Email hard bounce reason | 電子郵件硬退信原因 | Eメールハードバウンスの理由 | Grund für Hard Bounce der E-Mail | Raison du rejet permanent de l'e-mail | Motivo del rebote duro del correo electrónico |
| hs_email_last_open_date | Last marketing email open date | 最後一次行銷電子郵件開啟日期 | マーケティングEメール前回開封日 | Datum des letzten Öffnens einer Marketing-E-Mail | Date d'ouverture du dernier e-mail marketing | UNKNOWN（ES 頁標籤與說明不一致） |
| hs_email_last_click_date | Last marketing email click date | 最後一次行銷電子郵件點擊日期 | マーケティングEメール前回クリック日 | Datum des letzten Klicks auf eine Marketing-E-Mail | Date du dernier clic effectué dans un e-mail marketing | UNKNOWN |
| notes_last_updated | Last Activity Date | 最後活動日期 | 前回のアクティビティー日 | Datum der letzten Aktivität | Date de la dernière activité | Última fecha de actividad |
| hs_last_sales_activity_timestamp | Last Engagement Date | 最後互動日期 | 前回のエンゲージメント日 | Datum der letzten Interaktion | Date du dernier engagement | Última fecha de interacción |
| createdate | Create Date | 建立日期 | 作成日 | Erstellungsdatum | Date de création | Fecha de creación |

注意：
- 法文 KB 中「Contact marketing」同時是 Marketing contact status 的標籤，也是一般用語，作為別名有碰撞風險（PARTIALLY VERIFIED，建議僅在完整比對時使用）。
- 法文用的是彎引號 `’`（例如 `jusqu’à`），而 `l'e-mail` 是直引號 → 表頭正規化應把 `’` 轉為 `'`、把 NBSP 轉為空白。
- 中文的 KB 字串與 UI 字串在 HubSpot 歷史上常有出入（例如「聯絡人擁有者」vs「聯絡人負責人」），**無公開證據證實哪個才是匯出表頭** → UNKNOWN。

## 3. 各欄位的值格式

Exports API 明載：預設**屬性值輸出為人類可讀標籤**（VERIFIED，API）；UI 匯出 export-records 說「屬性值不翻譯」（VERIFIED）。因此列舉欄位預期輸出**英文選項標籤**（或帳號自訂的標籤），而不是內部值 → PARTIALLY VERIFIED（UI 未直接說明是標籤還是內部值）。

| 欄位 | 型別（VERIFIED, dev doc） | 選項 label → value（VERIFIED） | 預期匯出值 | 標籤 |
|---|---|---|---|---|
| hs_object_id | number | — | 純數字，例如 `51` 或 11 位以上數字 | 型別 VERIFIED；位數 UNVERIFIED；XLSX 可能變科學記號 UNVERIFIED |
| hs_marketable_status | enumeration / booleancheckbox | `Marketing contact`→`true`、`Non-marketing contact`→`false` | `Marketing contact` / `Non-marketing contact`（API VALUES 時為 true/false） | PARTIALLY VERIFIED |
| hs_marketable_until_renewal | enumeration / booleancheckbox | `Yes`→`true`、`--`→`false` | `Yes` 或空白（KB：「Yes or blank」） | PARTIALLY VERIFIED |
| hs_email_optout | bool | `True`→`true`、`False`→`false` | `True`/`False`/空白；KB 篩選用「True」；另一篇 Salesforce 同步 KB 寫 Yes/空白 | PARTIALLY VERIFIED（大小寫與 Yes 變體並存） |
| hs_email_hard_bounce_reason_enum | enumeration / radio | Content→CONTENT、Mailbox full→MAILBOX_FULL、Other→OTHER、Policy→POLICY、Spam→SPAM、Unknown user→UNKNOWN_USER | 標籤之一或空白；全域退信但本帳號沒退過信時**可能為空**（KB） | VERIFIED（選項）／PARTIALLY VERIFIED（匯出值） |
| hs_email_bounce（Marketing emails bounced） | number | — | 整數，含軟退信 | VERIFIED |
| hs_email_quarantined | bool | True/False | 同 optout | VERIFIED（選項） |
| hs_email_bad_address（Invalid email address） | bool | True/False | 同 optout | VERIFIED（選項） |
| hs_email_quarantined_reason | enumeration | Suspicious List Import、High Hard Bounce Rate、…、Undeliverable Email Address、Microsoft Undeliverable … | 標籤 | VERIFIED（選項） |
| lifecyclestage | enumeration / radio | 選項由帳號 pipeline 決定；預設標籤 Subscriber、Lead、Marketing Qualified Lead、Sales Qualified Lead、Opportunity、Customer、Evangelist、Other | 標籤（可被改名或自訂） | 預設標籤 VERIFIED（[use-lifecycle-stages](https://knowledge.hubspot.com/records/use-lifecycle-stages)）；內部值 subscriber/lead/marketingqualifiedlead/… 由 `hs_v2_date_entered_<value>` 屬性名推得 → PARTIALLY VERIFIED；自訂階段內部值 UNKNOWN |
| hubspot_owner_id | enumeration / select | 選項 = 使用者 | UI 匯出預期為擁有者姓名；workflow / Sheets 匯出有人回報為數字 ID | UNVERIFIED（社群） |
| hs_lead_status | enumeration | New、Open、In Progress、Open Deal、Unqualified、Attempted to Contact、Connected、Bad Timing | 標籤 | VERIFIED（選項） |
| 多值（checkbox 類） | — | — | 多值以什麼分隔（HubSpot 匯入用分號） | UNKNOWN（匯出） |

## 4. 日期與時間

| 情境 | 格式 | 標籤 | 來源 |
|---|---|---|---|
| 屬性型別 | 我們用的日期欄位全為 `datetime`（createdate、hs_email_last_open/click/send_date、notes_last_updated、notes_last_contacted、hs_last_sales_activity_timestamp、hs_sales_email_last_*） | VERIFIED | dev object definition |
| UI CSV 匯出 | `YYYY-MM-DD HH:MM`（例：`2024-01-15 10:23`），無時區、無秒 | UNVERIFIED（單一社群帖 2024-04-10「Create Date property is exported as YYYY-MM-DD HH:MM」；2024-10-28 回覆稱匯出時「goes back to the US version of date formats」，兩者描述不一致） | [community t/104459](https://community.hubspot.com/t/ability-to-specify-date-format-for-export/104459) |
| 時區 | 推測為帳號／使用者時區，字串不帶偏移 | UNKNOWN | — |
| Exports API `VALUES`／workflow→Google Sheets | 毫秒 epoch（例 `1705314180000`） | PARTIALLY VERIFIED | Exports API；[community Sheets thread](https://community.hubspot.com/t5/Marketing-Integrations/Date-format-when-exporting-to-Google-Sheet/m-p/506170) |
| 使用者用 Excel 開啟後另存 CSV | `M/D/YYYY H:mm` 或 `D/M/YYYY H:mm`（依 Windows 地區），也可能 `YYYY/M/D` | UNVERIFIED（Excel 行為推論） | — |
| XLSX | 儲存格可能是 Excel 日期序號（例 `45306.43`） | UNKNOWN | — |

目前 `parseDate` 只接受 ISO 類（`YYYY-MM-DD[ T]HH:MM[:SS]`）與 ≥12 位毫秒 epoch，已覆蓋前兩種最可能的 HubSpot 原生格式；無時區字串當 UTC 解讀，對 365 天門檻的誤差 ≤1 天，可接受。**不支援** Excel 另存的斜線格式，屆時 A2 會把這些值計入 `unparsable_engagement_dates`，而且「有值但解析失敗」的聯絡人會落到 `!last && created` 分支（若 createdate 也解析失敗則直接漏判）。

## 5. 訂閱與退信相關欄位

- **Unsubscribed from all email**（hs_email_optout）：true＝已退訂所有行銷信；false 或空白＝未退訂。VERIFIED（[learn-a-contact-s-marketing-email-subscription-status](https://knowledge.hubspot.com/marketing-email/learn-a-contact-s-marketing-email-subscription-status)）。匯出全部聯絡人會包含退訂者；KB 建議以「Unsubscribed from all email is not equal to True」排除。VERIFIED（[export-your-content-and-data](https://knowledge.hubspot.com/account-management/export-your-content-and-data)）。
- **Opted out of email: [subscription type name]**：每個訂閱類型一個屬性，表頭帶類型名稱（例「Opted out of email: Newsletter」），值為 Yes/True 或空白。VERIFIED（存在與命名樣板，[default contact properties](https://knowledge.hubspot.com/properties/hubspots-default-contact-properties)）；確切匯出值 UNVERIFIED。內部名稱為 `hs_email_optout_<數字ID>` → UNVERIFIED（社群常見，未在官方頁看到）。在地化樣板：zh-TW「已取消訂閱電子郵件：[電子郵件類型名稱]」、ja「Eメールをオプトアウト済み:[Eメールタイプ名]:」、de「Von E-Mails abgemeldet: [E-Mail-Art]」（PARTIALLY VERIFIED，機器翻譯 KB）。
- 訂閱狀態 Subscribed／Unsubscribed／Not specified（API：SUBSCRIBED／UNSUBSCRIBED／NOT_SPECIFIED）是**訂閱偏好中心**的狀態，不是聯絡人屬性欄；沒有證據顯示會以單一「Email subscription status」欄出現在匯出中 → UNKNOWN。
- 退信：`hs_email_hard_bounce_reason_enum`（Email hard bounce reason，六個選項，見上表）、`hs_email_bounce`（Marketing emails bounced，次數，含軟退信、不含全域退信）。KB 指出全域退信但本帳號未退信時 hard bounce reason **可能為空** → A1 會漏掉這類聯絡人（無法從匯出偵測，UNKNOWN 是否有其他欄位可用）。
- 隔離／無效：`hs_email_quarantined`（Email Address Quarantined，HubSpot 不會寄行銷信）、`hs_email_bad_address`（Invalid email address）。兩者都代表「付錢但寄不到」，可作為 A1 的追加條件。VERIFIED（屬性與意義）。
- 活動日期候選（皆 datetime，VERIFIED）：Last marketing email send date、Last Contacted（notes_last_contacted）、Last Engagement Date（hs_last_sales_activity_timestamp，KB 註明**只在有 Contact owner 時才填**）、Recent Sales Email Opened/Clicked/Replied Date（hs_sales_email_last_*）。

## 6. 計費與 tier 數學

| 規則 | 標籤 | 來源 |
|---|---|---|
| 超過目前 tier **一個**行銷聯絡人即自動升到下一個 tier，無法阻止 | VERIFIED | [understand-marketing-contacts-billing](https://knowledge.hubspot.com/account/understand-marketing-contacts-billing) |
| **合約期中不降級，只在續約時降級**；升級後的 tier 會一直計費到續約日 | VERIFIED | 同上；[pricing/marketing FAQ](https://www.hubspot.com/pricing/marketing) |
| 設為 non-marketing 於「下次更新日」生效：月繳＝每月續約日；年繳＝每月 1 日；於子公司時區 00:00 處理 | VERIFIED | understand-marketing-contacts-billing |
| 待生效者顯示「Marketing contact until next update = Yes」 | VERIFIED | [marketing-contacts](https://knowledge.hubspot.com/records/marketing-contacts) |
| 目前方案內含行銷聯絡人：Starter 1,000／Professional 2,000／Enterprise 10,000 | VERIFIED | pricing/marketing |
| 加購單位（band）：Starter 1,000、Professional 5,000、Enterprise 10,000；起價 $50/1,000、$250/5,000、$100/10,000（USD/月） | PARTIALLY VERIFIED（官方 [hubspot.com/marketing-contacts](https://www.hubspot.com/marketing-contacts) 表格，但未標日期，同表 Starter 月費 $50 已與現行每席計價不符 → 價格可能過時；HubSpot 官方 blog 2026-09-14 更新版亦稱 Starter 1,000、Pro 5,000、Enterprise 10,000 為單位，Pro 2,001 人約加 $250/月） | 同左；[blog](https://blog.hubspot.com/marketing/hubspot-marketing-hub-pricing) |
| 舊版（legacy）方案：1,000 為單位（Pro +$50/1,000、Ent +$10/1,000、Starter 分段 $50→$30） | VERIFIED（頁面存在；適用對象 UNKNOWN） | [legacy pricing](https://www.hubspot.com/hubspot-product-and-services-catalog/legacy-marketing-hub-contact-pricing) |
| **flexible seats-and-credits 計價的客戶不另外為行銷聯絡人付費** | VERIFIED | [Product & Services Catalog](https://legal.hubspot.com/hubspot-product-and-services-catalog) |
| 實際單價：帳號內「Current tier cost」顯示每個額外 tier 的月費 | VERIFIED（位置）；金額因合約而異 | understand-marketing-contacts-billing |

### 為何「每 1,000 人單價 × 可移除人數」是錯的
1. **階梯，不是線性**：Professional 以 5,000 為單位。例：Pro 有 9,000 位行銷聯絡人（tier 12,000 = 2,000 + 2×5,000），可移除 1,500 → 7,500，仍需 tier 12,000 → **省 $0**；線性公式會說省 1.5×$50＝$75。反之移除 2,100 → 6,900 → tier 7,000 → 省一整個 band（約 $250），線性公式只算 $105。
2. **時點**：tier 不會期中降級，節省在**下次續約**才實現；但「避免下次自動升級」的價值是立即的。
3. **計價模式**：seats-and-credits 客戶節省為 0；legacy 客戶 band 為 1,000。
4. **已待生效**：已標「Marketing contact until next update = Yes」的人不該再算入可節省。

### 建議公式（取代目前的 `removable/1000 × price`）
```
輸入：included（方案內含）、band（加購單位大小）、price_per_band（帳號 "Current tier cost"）、
      current_tier（使用者在帳單頁看到的 tier，選填）、N = 檔案中 Marketing contact status = Marketing contact 的人數
pending = 其中 Marketing contact until next update = Yes 的人數
R       = 可移除且不在 pending 的人數
units(n) = ceil(max(0, n − included) / band)
N_billed = max(N, current_tier ?? N)            # 使用者可能買了比實際更高的 tier
saving_per_month_at_renewal = (units(N_billed) − units(N − pending − R)) × price_per_band
headroom_before_next_upgrade = included + units(N − pending − R) × band − (N − pending − R)
```
- 版本預設值（Starter 1000/1000、Pro 2000/5000、Ent 10000/10000）只當預填，標示「請以帳單頁為準」；提供「legacy（1,000 單位）」與「seats-and-credits（不適用）」兩個選項。
- 若仍要保留「每 1,000 人單價」輸入，至少要讓 band 可設定，並把結果以「續約時每月可省 X（若降到 tier Y）」呈現，而非線性金額。

## 7. 公開資料集／官方樣本

| 名稱 | 形狀 | 授權 | 標籤 |
|---|---|---|---|
| [HubSpot example - Contacts import file (CSV)](https://knowledge.hubspot.com/hubfs/Knowledge_Base_2023-24-25/HubSpot%20example%20-%20Contacts%20import%20file.csv)（另有 XLSX 與「Contacts and companies」版本，列於 [sample-import-files](https://knowledge.hubspot.com/import-and-export/sample-import-files)） | **匯入範本**，非匯出：`First Name,Last Name,Email Address,Favorite Food,Mobile phone number`，3 列虛構角色；無 BOM（檔首為 `Fir`），LF/CRLF 未檢查 | 頁面未載明授權，僅「© HubSpot」→ UNKNOWN；可作參考，不建議放進 repo | VERIFIED（已下載至 scratchpad，未執行） |
| HubSpot developer contacts object definition（272 個預設屬性的 label/type/options JSON） | 結構描述，非資料 | 官方文件，授權未載明；我們只萃取事實（標籤字串）寫入 `hubspot_schema.json` | VERIFIED |
| Kaggle／GitHub 上「HubSpot 匯出形狀、且明確授權」的合成 CSV | 未找到 | — | UNKNOWN |

結論：**沒有任何合法公開的 HubSpot 匯出樣本**。fixture 只能從 `hubspot_schema.json` 生成，並把「未經實證」明確標示在測試名稱中。

## 8. 建議的 mapping／parsing 程式變更（每項附證據）

優先序依「出錯機率 × 影響」排列。

1. **A6 誤判預設欄位為自訂屬性（高）**：以 `hubspot_schema.json` 的 `default_contact_property_labels_en`（272 個，VERIFIED）取代 `KNOWN_OTHER`；另把 `Opted out of email:` 開頭、`Associated ...` 開頭、`Date entered "..."`／`Date exited "..."`／`Cumulative time in "..."`／`Latest time in "..."` 樣板欄位視為非自訂。若無法確定，A6 只在「未匹配欄位 < 例如 60 個」時執行，否則標 not_evaluated 並提示「請用檢視匯出」。證據：export-records（All properties 選項）＋dev object definition。
2. **在地化表頭別名（高）**：把第 2 節 zh-TW、ja、de、fr、es 字串加入 `FIELD_ALIASES`（PARTIALLY VERIFIED）。找不到 Record ID 時的錯誤訊息改為：建議在匯出對話框把「Language of column headers」設為 English（VERIFIED 的 UI 選項），這是最可靠的繞道。
3. **表頭正規化（中）**：`normHeader` 增加 NFKC、`’`→`'`、NBSP→空白、去除結尾全形／半形冒號。證據：fr KB 字串混用 `’` 與 `'`、含 `&nbsp;`。
4. **英文別名補齊（中）**：`hs_marketable_until_renewal`：「marketing contact until next update」；`hs_last_sales_activity_timestamp`：「last engagement date」；`notes_last_contacted`：「last contacted」；`hs_email_last_send_date`：「last marketing email send date」；`hs_email_quarantined`：「email address quarantined」；`hs_email_bad_address`：「invalid email address」；`hs_email_bounce`：「marketing emails bounced」；`hs_sales_email_last_opened/clicked/replied`：「recent sales email opened/clicked/replied date」。全部 VERIFIED（dev doc）。
5. **A1 擴充（中）**：(a) `isTrue(hs_email_quarantined)` 或 `isTrue(hs_email_bad_address)` 也算「寄不到」；(b) `Marketing contact until next update = Yes` 的人從 removable 中**排除**並另列「已在處理中」。證據：dev doc 選項與 KB 說明。
6. **A2 互動欄位擴充（中）**：ENGAGEMENT 加入 `hs_last_sales_activity_timestamp`、`notes_last_contacted`、`hs_sales_email_last_opened/clicked/replied`（VERIFIED 為 datetime 活動欄）。注意 Last Engagement Date 只在有 owner 時填（KB）。
7. **`isTrue` 值變體（中）**：維持接受 `true/True/TRUE/yes/Yes/1/marketing contact`；`hs_marketable_status` 的 false 標籤是「Non-marketing contact」，目前邏輯正確。**不要**把在地化值加入（KB 說值不翻譯，VERIFIED）。hs_email_hard_bounce_reason_enum 以「非空」判斷即可，但應排除 `--`、`false`（防禦性，UNVERIFIED）。
8. **日期（中）**：`parseDate` 增加 (a) `YYYY/MM/DD[ HH:mm]`；(b) `M/D/YYYY[ H:mm[:ss]][ AM/PM]` 與 `D/M/YYYY`——以整欄取樣判斷 day-first（任一值第一段 > 12 即判為 D/M），無法判斷時視為不可解析並在 data_issues 提示；(c) 10 位秒級 epoch。證據：社群（UNVERIFIED）＋Excel 另存推論。
9. **檔案格式（中）**：上傳 `.zip` 時提示解壓縮或在瀏覽器內解壓（CSV >2MB 自動 zip，VERIFIED）；上傳 `.xlsx/.xls` 時明確提示「請改選 CSV 匯出」（XLSX 是可選格式，VERIFIED）。
10. **編碼（低–中）**：以 `TextDecoder('utf-8', {fatal:true})` 嘗試，失敗時退回 `windows-1252`／`big5`／`shift_jis` 並提示（應對 Excel 另存；UNVERIFIED）。BOM 已處理。
11. **分隔符號（低）**：依表頭列自動偵測 `,` `;` `\t`（Excel 歐系另存，UNVERIFIED）。
12. **Owner／Lifecycle（低）**：只檢查非空（現況即如此），不要比對特定值；lifecycle 可能被改名或自訂（VERIFIED 可自訂）。
13. **Savings（高，商業正確性）**：改用第 6 節的 band 公式，加上「seats-and-credits 不適用」與「節省於續約時實現」說明。

## 9. 仍未知、需人類用真實（假資料）帳號驗證的項目

1. UI 匯出的確切日期字串與時區。
2. CSV 是否有 BOM、換行字元。
3. 繁中介面的「Language of column headers」是否有繁中選項、實際表頭字串是否等於 KB 字串。
4. `Unsubscribed from all email` 匯出為 `True` 還是 `true`／`Yes`。
5. `Contact owner` 匯出為姓名、姓名＋email 還是 ID。
6. 「Include all email addresses」的欄位格式。
7. 對話框的預設檔案格式。

驗證方式建議：人類以個人身分開一個 HubSpot 免費 CRM 帳號，建立 5 筆假聯絡人，分別以 English 與 繁體中文表頭、CSV 與 XLSX 匯出，各存一份到 `product/crm-audit/tests/fixtures/real/`（只含假資料）。這一步能一次關掉上面 7 個 UNKNOWN。

## 來源清單（皆存取於 2026-11-30）
- https://knowledge.hubspot.com/import-and-export/export-records
- https://developers.hubspot.com/docs/api-reference/latest/crm/exports/guide
- https://developers.hubspot.com/docs/api-reference/2026-03/crm/objects/contacts/object-definition
- https://knowledge.hubspot.com/properties/hubspots-default-contact-properties（及 /zh-tw/、/ja/、/de/、/fr/、/es/ 版本）
- https://knowledge.hubspot.com/help-and-resources/hubspot-language-offerings
- https://knowledge.hubspot.com/records/marketing-contacts
- https://knowledge.hubspot.com/account/understand-marketing-contacts-billing
- https://knowledge.hubspot.com/records/use-lifecycle-stages
- https://knowledge.hubspot.com/marketing-email/what-is-the-difference-between-a-hard-bounce-and-a-soft-bounce
- https://knowledge.hubspot.com/marketing-email/learn-a-contact-s-marketing-email-subscription-status
- https://knowledge.hubspot.com/account-management/export-your-content-and-data
- https://knowledge.hubspot.com/import-and-export/sample-import-files
- https://www.hubspot.com/pricing/marketing
- https://www.hubspot.com/marketing-contacts
- https://www.hubspot.com/hubspot-product-and-services-catalog/legacy-marketing-hub-contact-pricing
- https://legal.hubspot.com/hubspot-product-and-services-catalog
- https://blog.hubspot.com/marketing/hubspot-marketing-hub-pricing（HubSpot 官方 blog，2026-09-14 更新）
- https://community.hubspot.com/t/ability-to-specify-date-format-for-export/104459（社群）
- https://community.hubspot.com/t/exporting-timestamp/69824（社群）
- https://community.hubspot.com/t/topic/17722（社群，日文）
- https://community.hubspot.com/t5/Marketing-Integrations/Date-format-when-exporting-to-Google-Sheet/m-p/506170（社群，摘要）
- https://community.hubspot.com/t5/Reporting-Analytics/Contact-owner-shows-a-series-of-number-when-exporting-to-google/td-p/661378（社群，摘要）
- 403 無法開啟：community t5/Data-Hub/Why-does-exported-data-show-as-gibberish…、community idi-p/957584（改用 t/104459 鏡像）
