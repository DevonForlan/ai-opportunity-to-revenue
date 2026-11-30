# 05 — crm-audit 安全審查（Phase 4A）

- 範圍：`product/crm-audit`（engine/、web/、build.mjs、tools/、tests/、site/index.html、dist/crm-audit.html）
- 審查日期：2026-11-30；分支 `phase4/launch-readiness`（基準 commit `ab98fbb`，外加工作區未提交的變更）
- 方法：逐檔閱讀原始碼 + 在 Node（V8）實測 PoC。所有 PoC／回歸測試在
  `product/crm-audit/tests/security/*.test.mjs`，執行：
  `cd product/crm-audit && node --test tests/security/*.test.mjs`
- 結果（2026-11-30 實測）：44 項測試，35 項通過，9 項**刻意失敗**（對應下方缺陷，修好後應轉綠）。
  既有 `npm test`（13 項）不受影響、全數通過。安全測試**未**加入 `npm test`，以免缺陷修好前擋住現有流程。
- 證據等級：標 VERIFIED 的項目都有本次執行過的測試或量測；標 UNVERIFIED 的是依規格知識判斷、本次沒有實測。
- 本審查沒有修改 engine／web／build 檔案，也沒有 commit。

---

## 1. 總結

**沒有發現 Critical 或 High 等級的漏洞。** 核心承諾「資料不會離開你的電腦」在目前的程式碼中成立：
頁面沒有任何網路 API，CSP 擋住所有 fetch 類請求，使用者資料只透過 `textContent` 寫入 DOM（沒有 XSS 入口），
下載的 CSV 有 formula injection 防護，正規表達式沒有 ReDoS。

需要在上線前處理的是：
1. **上線阻斷（S-09）**：目前 commit 的 `dist/crm-audit.html` 是在**沒有公鑰**的情況下建置的，授權功能關閉；直接上架的話，付費買家的授權碼永遠無法解鎖。
2. 幾個 Low 等級的強化項目（CSP `base-uri`、script hash、`__proto__` 欄位、檔案大小上限、授權碼內的 email hash、根目錄 `.gitignore`）。
3. 授權破解屬於**已知、已接受的風險**（第 3 節）。以 $49 一次性產品來說，建議用浮水印 + 個別買家金鑰 + 誠信制，不要做重型 DRM。

---

## 2. 威脅模型（STRIDE-lite）

資產：(a) 使用者的 HubSpot 聯絡人 CSV（含 email、姓名等個資）；(b) 付費功能（完整 ID 清單、fix CSV）；
(c) 賣方簽章私鑰；(d) 產品信譽（「資料不外流」的承諾）。

| 類別 | 威脅 | 現況 | 結論 |
|---|---|---|---|
| **I**nformation disclosure | 頁面把 CSV 內容送出網路 | 程式碼沒有 `fetch`/XHR/WebSocket/sendBeacon/EventSource/Worker/`location`/`window.open`；CSP `default-src 'none'; connect-src 'none'; form-action 'none'; img-src data:` | VERIFIED 安全（`csp.test.mjs`） |
| I | 注入的程式碼用「導覽」外流（`location=`、`<a>` 點擊、`window.open`），CSP 管不到導覽 | 前提是先有 XSS；目前沒有 XSS 入口 | 殘餘風險，S-02/S-03 縮小 |
| I | 瀏覽器擴充功能讀取頁面內容 | 不在本產品控制範圍 | 建議 FAQ 誠實說明（S-12） |
| I | 線上託管版本被竄改（主機或帳號遭入侵後改程式碼） | `site/index.html` 直接連到 `crm-audit.html`；meta CSP 由同一份檔案提供，竄改者可一併移除 | S-11 |
| I | 授權碼洩漏買家 email | `sub` = 未加鹽 SHA-256(email)，可用字典確認 | S-06 |
| **T**ampering | CSV 內容造成 XSS（值、標題、檔名） | `app.js` 只用 `textContent`、`createElement`、`append(字串)`；不讀 `file.name` | VERIFIED 安全（`xss.test.mjs`，含動態 DOM stub：HTML sink 一被呼叫就拋錯） |
| T | CSV/公式注入（下載的 fix list 在 Excel 中執行公式） | `toCSV` 對開頭為 `= + - @ \t \r` 的儲存格加 `'` 前綴 | VERIFIED 安全（`formula-injection.test.mjs`）；全形 `＝` 是否會被試算表執行：UNVERIFIED |
| T | `__proto__`／`constructor` 欄位名稱造成 prototype pollution | 欄位對應用 `Map`；`fieldIndex` 只會出現已知別名；全域 `Object.prototype` 沒有被污染 | VERIFIED 沒有全域污染；但有正確性缺陷 S-04 |
| T | 自我測試掛鉤（SELF_TEST）帶進正式版 | 正式建置固定為 `const SELF_TEST = null;`；JSON 的 `<` 有轉義，無法跳出 `<script>` | VERIFIED 安全（`build-and-secrets.test.mjs`） |
| T | 供應鏈 | 執行期 0 個依賴；`build.mjs` 只用 `node:` 內建模組；工作區（未提交）新增 devDependency `playwright ^1.56.1` + `package-lock.json`（有 integrity），不會進入 dist | 可接受；S-14 |
| **D**enial of service | ReDoS（email、日期、公司後綴） | 實測 100,000 字元的惡意輸入都在 ~25 ms 內 | VERIFIED 安全（`redos.test.mjs`） |
| D | 大檔案耗盡記憶體 | UI 接受 200 MB；實測每 1 byte CSV 需 ~18–21 bytes V8 heap | S-05 |
| **S**poofing / **E**levation | 繞過授權（免費版拿到付費功能） | 純前端檢查，依設計可被繞過 | 已接受風險，見第 3 節 |
| S | 偽造授權碼 | ECDSA P-256 驗章正確；竄改 payload、別把金鑰、錯版本、垃圾輸入都會被拒 | VERIFIED（`license.test.mjs` baseline） |
| — | 私鑰外洩 | `keygen.mjs` 拒絕寫在 repo 內；`build.mjs` 拒絕含 `d` 的 JWK；dist 不含私鑰 | VERIFIED；但根目錄 `.gitignore` 缺規則（S-08） |
| **R**epudiation | — | 單機工具、無伺服器，不適用 | — |

### 2.1 CSP 細部判讀

目前的 meta CSP：
`default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'`

- **擋住的**：所有 fetch 類資源（`connect-src`、`img-src` 只允許 `data:`，其他如 `object-src`、`frame-src`、`worker-src`、`font-src`、`media-src`、`manifest-src` 都退回 `default-src 'none'`），以及表單送出（`form-action` 不會退回 `default-src`，已明確設定，很好）。
- **沒擋住的**：
  - `base-uri`：屬於 document directive，**不會**退回 `default-src`。目前頁面沒有相對 URL，也沒有注入點，實際影響近乎零，但補上 `base-uri 'none'` 幾乎沒有成本（S-01）。
  - `script-src 'unsafe-inline'`：除了合法的那一段 inline script，也允許被注入的 `onerror=` 等 inline handler 和 `javascript:` URL。頁面只有**一段** inline script，build 時算 sha256 放進 `script-src 'sha256-…'` 就能取代 `'unsafe-inline'`（S-02）。另可加 `require-trusted-types-for 'script'`（Chromium 支援；app 本來就沒用 HTML sink，成本極低）。
  - 頂層導覽（`location`、`<a>`、`window.open`）：CSP 沒有可用的 directive 能限制（`navigate-to` 從未正式上線）。只有在 XSS 發生後才有意義。
  - DNS prefetch：瀏覽器對 `<link rel=dns-prefetch>` 的 CSP 管控並不一致（UNVERIFIED，依規格討論）；同樣只在 XSS 後才相關。
- **meta CSP 與 HTTP header 的差異**：meta 版本會忽略 `frame-ancestors`、`report-uri`/`report-to`、`sandbox`。meta 也只對它**之後**解析的內容生效；本頁的 CSP meta 位於第一個 `<style>`/`<script>` 之前（VERIFIED）。若以 `file://` 開啟，meta 是唯一可用的機制，所以目前的做法正確；若改為線上託管，應由伺服器另送 HTTP header（含 `frame-ancestors 'none'`）（S-03）。

---

## 3. 授權破解分析

### 3.1 已驗證的繞過方法與攻擊成本

| # | 方法 | 所需技能／時間 | 驗證 |
|---|---|---|---|
| B1 | 存下 HTML，把 `licensed: false` 改成 `licensed: true` | 會用文字編輯器；1–2 分鐘 | VERIFIED（PoC 測試：fix list 直接解鎖） |
| B2 | DevTools：`state` 在 IIFE closure 內，console 無法直接改，但可在 `render`/unlock 下中斷點改 `state.licensed` 或 `res.valid`，或用 Local Overrides | 前端開發者；2–5 分鐘 | 依程式碼推論（UNVERIFIED，未在瀏覽器實測） |
| B3 | 換掉內嵌的 `PUBLIC_KEY_JWK`，用自己的私鑰簽授權碼 | 會寫 ~15 行 Node；約 10 分鐘 | VERIFIED（PoC） |
| B4 | 分享／重播授權碼：金鑰沒有綁定裝置或 portal，輸出也沒有任何買家識別 | 不需技能；0 成本 | VERIFIED（PoC） |
| B5 | 調回系統時鐘延長到期日 | 不需技能；但預設發出的授權碼沒有 exp（永久），實際無意義 | VERIFIED（PoC） |
| B6 | 免費版：把 CSV 切成每份 ≤10 列，分批跑，就能拿到 A1/A2/A4/A5 的**完整** ID 清單（跨檔的重複聯絡人 A3 會漏） | 不需寫程式，只是繁瑣；可用試算表完成 | VERIFIED（PoC，fixture 上 A1/A2/A4/A5 完全還原） |
| B7 | 不用本工具：在 HubSpot 內自己建篩選清單（例如「已退訂 + marketing contact」） | HubSpot 管理員 | UNVERIFIED（未實際操作 HubSpot） |
| — | ECDSA 簽章可延展（`s ↔ n−s`）：同一張授權有兩個不同字串都有效 | — | VERIFIED（PoC）。只影響「以整串金鑰做撤銷清單」的作法：撤銷應比對 payload |

另外注意：免費版頁面本身就包含完整引擎，完整結果 `state.full` 一直都在記憶體中；任何人拿到 HTML 就等於拿到全部原始碼。

### 3.2 商業影響評估（$49 一次性）

- 會用 B1–B3 的人（開發者）本來就最不可能付 $49；目標買家（中小企業的 HubSpot 管理員／行銷營運）通常可以報公帳，$49 的痛點是「省時間＋有人負責」，不是無法取得。
- 真正會影響營收的是 **B4（分享金鑰）**，尤其是代理商：「一次性、一個 portal」的條款在離線工具上**無法強制**（CSV 匯出不含 portal ID，無法綁定）。這直接衝擊規劃中的 Agency $29/月方案。
- B6 說明「免費版只給 10 個範例 ID」並不是強保護；但手動切檔的成本對目標客群來說已經高於 $49 的時間價值。
- 結論：重型 DRM（混淆、線上啟用）的成本遠高於可能挽回的營收，而且線上啟用會**直接破壞**「資料不離開電腦／可離線使用」的核心賣點。

### 3.3 建議方案（依投入排序）

| 方案 | 內容 | 優點 | 缺點 |
|---|---|---|---|
| A. 誠信制 + 支援 | 清楚的授權條款（一個 portal／一個組織）、付費包含 email 支援與更新 | 零成本、零摩擦，符合產品調性 | 沒有任何強制力 |
| B. 輸出浮水印 | 把授權碼的**訂單 ID**（不是 email）寫進 JSON（`licensed_to`）、fix CSV 註解列、報告頁尾 | 便宜（幾行程式）；代理商把報告交給客戶時會露出「Licensed to #1234」，對分享有心理嚇阻；外流時可追溯 | 可被編輯移除；要注意不要放個資 |
| C. 個別買家金鑰 + 撤銷清單 | 每位買家一把金鑰（現在已是），下一版內建已撤銷 payload 的雜湊清單 | 外流的金鑰可在新版失效 | 舊版檔案仍可用；需有發版流程 |
| D. 付費版獨立建置 | 免費檔不含 fix list／完整清單程式碼；付費版在購買後從銷售平台下載，下載時嵌入買家浮水印 | 消除 B1（改一個布林值）；仍完全離線、不破壞隱私承諾 | 兩條建置流程；付費檔仍可被轉傳（靠 B 追溯）；B6 仍存在 |
| E. 伺服器端分流／線上啟用 | 付費結果由伺服器產生，或啟用時連線驗證 | 強制力最高 | **與核心承諾衝突**（資料或使用行為要連網）；開發與維運成本高 —— 不建議 |

**建議**：上線採 **A + B + C**（並修正 S-06，把 `sub` 改成隨機訂單 ID），授權驗證維持純離線。
先觀察實際外流訊號（例如非買家來信要支援、搜尋到公開流傳的金鑰），有證據再升級到 D。不做 E，也不做程式碼混淆。

---

## 4. 發現清單

嚴重度：High = 可直接造成資料外流或大規模損失；Medium = 上線阻斷或明確的商業損失；Low = 縱深防禦／小範圍正確性；Info = 說明或已接受。

| ID | 嚴重度 | 問題 | 證據 / PoC | 建議修正 |
|---|---|---|---|---|
| S-09 | **Medium（上線阻斷）** | commit 的 `dist/crm-audit.html` 含 `const PUBLIC_KEY_JWK = null;`：授權功能關閉，買家的金鑰永遠無法解鎖 | `build-and-secrets.test.mjs` › release gate（失敗）| 發版時用 `config/public.jwk.json` 建置；在發版流程加入此 gate（金鑰存在 + SELF_TEST 為 null + dist 與原始碼一致） |
| S-10 | Medium（已接受風險） | 授權可被繞過（B1–B6）；金鑰可分享，代理商的「一個 portal」條款無法強制 | `license.test.mjs` 的 POC 測試（通過 = 繞過成立）| 第 3.3 節：誠信制 + 輸出浮水印（訂單 ID）+ 撤銷清單；不做 DRM |
| S-01 | Low | CSP 缺 `base-uri`（不會退回 `default-src`）| `csp.test.mjs` › base-uri（失敗）| 在 meta CSP 加 `base-uri 'none'` |
| S-02 | Low | `script-src 'unsafe-inline'` 也允許被注入的 inline handler／`javascript:` URL（目前無注入點，屬縱深防禦）| `csp.test.mjs` › script-src hash（失敗）| `build.mjs` 計算 inline script 的 sha256，CSP 改為 `script-src 'sha256-…'`；另加 `require-trusted-types-for 'script'`；`style="…"` 改成 class 以便日後收緊 `style-src` |
| S-04 | Low | `contact.custom` 是一般 `{}`：名為 `__proto__` 的欄位值被默默丟棄，且讀取時回傳 `Object.prototype`（truthy），所以空的 `__proto__` 欄位永遠不會被 A6 報告。全域**沒有**被污染 | `prototype-pollution.test.mjs`（2 項失敗；全域污染測試通過）| `engine/audit.js` 改用 `Object.create(null)` 或 `Map` 存 custom 值 |
| S-05 | Low（可用性）| UI 接受 200 MB，但實測 10.9 MB → ~200 MB heap、44.9 MB → ~950 MB heap / 9.8 s；200 MB 約需 4 GB 以上，分頁會崩潰。另外價格欄位每打一個字就重跑整份 audit | `resource-limits.test.mjs`（子行程 heap 依比例限制在 2 GiB 預算內 → OOM，失敗）| 上限先降到 ~50 MB 並顯示清楚訊息；快取 parse 結果，只在輸入變更時重算 savings；價格輸入加 debounce；長期改串流解析 |
| S-06 | Low（隱私）| 授權碼的 `sub` = 未加鹽 SHA-256(email)；拿到金鑰的人可離線確認猜測的 email（屬可識別的假名化個資）| `license.test.mjs` › email offline（失敗）| `sub` 改用隨機訂單 ID；email↔訂單對應只留在賣方端（或用 HMAC-SHA256(賣方秘密, email)）|
| S-07 | Low | `exp` 格式錯誤時 `new Date(...)` 為 Invalid Date，比較結果為 false → 授權**永不到期**（fail-open）。只有賣方能簽，所以不是偽造 | `license.test.mjs` › malformed exp（失敗）| `verifyLicense` 驗證 `exp` 符合 `YYYY-MM-DD` 且為有效日期，否則拒絕 |
| S-08 | Low | 只有 `product/crm-audit/.gitignore` 忽略 `*private*.json`/`*.pem`；repo 根目錄或其他資料夾的私鑰不會被忽略，而 `issue-license.mjs` 接受任何路徑。另外：Windows 上 `mode: 0o600` 沒有效果；買家 email 以命令列參數傳入，會留在 shell history（PowerShell PSReadLine 歷史檔）| `build-and-secrets.test.mjs` › git-ignored（失敗）| 根目錄 `.gitignore` 加 `*private*.json`、`*.pem`、`*.key`；`issue-license.mjs` 若私鑰路徑在 repo 內就拒絕；email 改從 stdin 讀；私鑰放在加密磁碟或密碼管理器並備份 |
| S-03 | Info | meta CSP 無法設定 `frame-ancestors`/`report-to`/`sandbox`；CSP 無法限制頂層導覽 | 規格判讀（UNVERIFIED，本次未抓官方文件）| 若線上託管 `crm-audit.html`：伺服器送 HTTP CSP header（含 `frame-ancestors 'none'`）、HSTS、`X-Content-Type-Options: nosniff` |
| S-11 | Info | 線上託管時，主機／部署帳號遭入侵即可改掉程式碼（包括 CSP 本身）；使用者無從察覺 | 架構判讀 | 每次發版公布 `crm-audit.html` 的 SHA-256；鼓勵「下載後離線開啟」；部署帳號開 2FA |
| S-12 | Info | 瀏覽器擴充功能可讀取頁面與檔案內容；「資料不會離開電腦」只對本頁程式碼成立 | — | FAQ 改寫為「本頁不會傳送任何資料；你安裝的瀏覽器擴充功能仍可能讀取頁面，敏感資料請用無擴充的視窗」 |
| S-13 | Info | ECDSA 簽章可延展：同一張授權有兩個有效字串 | `license.test.mjs` › malleable（通過 = 現象成立）| 撤銷清單比對 payload（或 `sub`），不要比對整串金鑰 |
| S-14 | Info | 工作區（未提交，非本審查所加）新增 devDependency `playwright ^1.56.1` 與 `package-lock.json` | `git status` | 可接受（只用於測試，不進 dist）；用 `npm ci` 安裝；CI 鎖定 lockfile |

**已檢查、未發現問題（VERIFIED，有回歸測試守住）**：XSS（靜態掃描 + 動態 DOM stub）、formula injection、ReDoS
（email / 日期 / 公司後綴，100k 字元皆 < 25 ms）、全域 prototype pollution、SELF_TEST 洩漏、私鑰進入 build、
`<script>` 跳脫（`</script`、`<!--`）、dist 與原始碼一致、執行期零依賴、landing page 不載入第三方資源。

---

## 5. 上線前安全檢查清單

- [ ] 用 `config/public.jwk.json` 重建 dist；`node --test tests/security/*.test.mjs` 中 release gate 轉綠（S-09）
- [ ] 確認 dist 內 `const SELF_TEST = null;`、不含 `"d":`、與原始碼重建結果 byte 一致（已有測試）
- [ ] CSP 加 `base-uri 'none'`；`script-src` 改為 sha256 hash（S-01、S-02）
- [ ] `contact.custom` 改用 `Object.create(null)`／`Map`（S-04）
- [ ] 檔案上限調到實測可承受的大小，價格輸入不再重跑整份 audit（S-05）
- [ ] 授權 `sub` 改為隨機訂單 ID；`exp` 格式錯誤時拒絕（S-06、S-07）
- [ ] 根目錄 `.gitignore` 加私鑰規則；私鑰存放在 repo 外的加密位置，**並有離線備份**（遺失＝無法再發新授權）（S-08）
- [ ] 匯出檔加入訂單 ID 浮水印；網站寫明授權條款（一個組織／一個 portal）與支援管道（S-10）
- [ ] 若線上託管：設定 HTTP CSP header（含 `frame-ancestors 'none'`）、HSTS、nosniff；公布 dist 的 SHA-256；部署帳號開 2FA（S-03、S-11）
- [ ] 網站與 app 的隱私文案：保留「本頁不傳送資料」，補充瀏覽器擴充功能的說明；landing page 不加任何第三方分析程式（`csp.test.mjs` 會擋）（S-12）
- [ ] 全部安全測試轉綠後，再考慮把 `tests/security` 加進 `npm test`
- [ ] 發版前由人工審查本文件與測試結果（依 AGENTS.md：PR 由人合併）

---

## 6. 來源與驗證說明

- 程式碼與量測：本 repo，2026-11-30 在本機 Node 實測（VERIFIED）。
- CSP 行為（`base-uri`／`form-action` 不退回 `default-src`、meta 會忽略 `frame-ancestors`/`report-uri`/`sandbox`、沒有 `navigate-to`）：依 W3C CSP Level 3 規格知識，**本次未重新抓取官方文件** → UNVERIFIED-in-session；上線前建議對照 https://www.w3.org/TR/CSP3/ 與 MDN 確認，並記入 `research/16_SOURCE_LOG.md`。
- Formula injection 的觸發字元清單（`= + - @ Tab CR`）：依 OWASP「CSV Injection」頁面的常見建議（本次未重新抓取，UNVERIFIED-in-session）。
- 「瀏覽器分頁約 4 GB heap 上限」為一般經驗值（UNVERIFIED）；測試用的 2 GiB 是本審查**自訂**的預算，不是瀏覽器規格。
