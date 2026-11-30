# 08 — MVP 實作摘要

- **產品：** `product/crm-audit/`，在瀏覽器內執行的 HubSpot 聯絡人健檢，v0.1。
- **文件：** `docs/PRD.md`（範圍與驗收標準）、`docs/ARCHITECTURE.md`、`TEST_RESULTS.md`。
- **組成：**
  - `engine/`：CSV 解析、欄位對應、健檢、授權碼，皆為純函式。
  - `web/`：介面。
  - `build.mjs`：建置成單一 HTML。
  - `tools/`：產生金鑰、簽發授權碼、真實瀏覽器自我測試、產生 fixture。
  - `site/`：landing 草稿。
  - `marketing/`：SEO 文章草稿、demo 腳本。
- **測試：** JS 13 項加 Python 參考實作 10 項，全部通過；Edge 無頭模式的真實瀏覽器自我測試通過。
- **與 prototype 的差異：** 輸入從 API 格式的 JSON 改成真實使用者拿得到的 CSV 匯出檔；新增「未評估」狀態、免費／付費分級、離線授權碼、CSP 不連網、CSV 公式注入防護。
- **沒有做：**
  - A7、A8（workflow 與名單），因為需要 API。
  - OAuth 與市集版本。
  - 模糊重複比對。
  - 多語系介面。
  - 金流串接。
  - 部署。
