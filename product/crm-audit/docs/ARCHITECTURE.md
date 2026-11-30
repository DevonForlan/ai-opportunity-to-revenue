# Architecture — CRM Contact Audit v0.1

```
 HubSpot contacts CSV ──► [browser: dist/crm-audit.html — one file, no network]
                            │
                            ├─ engine/csv.js        RFC 4180 parser (quotes, newlines, BOM, CRLF)
                            ├─ engine/mapping.js    header → field mapping (labels + internal names, aliases)
                            ├─ engine/audit.js      checks A1–A6, score, savings, fix CSV  (pure functions)
                            ├─ engine/license.js    ECDSA P-256 offline license verify (WebCrypto)
                            └─ web/app.js + web/index.html   UI: drop file, render report, gate exports
 build.mjs ──► inlines engine + app into dist/crm-audit.html (file:// safe, no imports, no CDN)

 Reference & tests
   pilot/phase3/crm_audit (Python)  ── same logic; synth.py exports JSON + HubSpot-style CSV
   tests/*.test.mjs (node:test)     ── unit, parity (JS vs Python IDs), perf, build hygiene, license
 Seller-side tools (never shipped in the HTML)
   tools/keygen.mjs   → writes a P-256 key pair to a path OUTSIDE the repo (private key never committed)
   tools/issue-license.mjs → signs {email-hash, plan, expiry} with the private key
```

## 設計決策
| 決策 | 理由 | 取捨 |
|---|---|---|
| 瀏覽器內、單一 HTML 檔 | 資料不出使用者電腦（隱私差異化）；不需要伺服器、部署或 OAuth；可以寄送或放到任何靜態主機 | 不能直連 API；A7、A8 做不到 |
| 純函式引擎，與 DOM 分離 | Node 可以直接測試；未來可重用在 HubSpot App 或 CLI | 要維護 JS 與 Python 兩份，以一致性測試約束 |
| 授權碼用非對稱簽章、離線驗證 | 不需要授權伺服器；HTML 只放公鑰 | 懂技術的人可以改 JS 繞過。目標客戶是行銷人員，可以接受，已列為已知風險 |
| 欄位對應寬鬆，但缺欄位就標示「未評估」 | 真實匯出檔的欄位格式未驗證（UNKNOWN），要避免「沒問題」的假象 | 使用者可能需要重新匯出 |
| 不使用第三方套件 | 供應鏈風險為 0，單檔大小小 | 要自己寫 CSV 解析與日期處理 |

## 資料流與隱私
- `FileReader` 讀取本機檔案，在記憶體中解析，不寫入 storage，也不發出網路請求。
- 報告只顯示 Record ID 與統計數字。修正用 CSV 只有 Record ID、問題代碼、建議動作。
- 授權碼內容只放 **email 的 SHA-256 雜湊**、方案與到期日，不放明文 email。

## 待驗證（UNKNOWN）
- 真實 HubSpot 匯出檔的「Marketing contact status」與「Unsubscribed from all email」值格式、日期格式，以及中文介面的欄位標籤。
- 使用 HubSpot 名稱、上架市集的規範。
