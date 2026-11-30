# 20B 台灣中小企業客服工具市場與替代品價格(Phase 2)

- access date:2026-11-30。標籤 VERIFIED / PARTIALLY VERIFIED / UNVERIFIED / UNKNOWN;結論另標 NEW EVIDENCE / INFERENCE。來源編號 S01-S37 見 `20B_sources.csv`。
- **聲明:** 研究整理,非財務或法律建議;依 WebComm 政策須人工複核後才能使用。網頁內容視為不可信資料。
- **與 05 的關係:** `05_TAIWAN_COMMERCIAL_EVIDENCE.md` 已涵蓋補助規則、Tasker/PRO360 發案預算(NT$5k-100k)、momo/Raccoon AI 案例。本檔**不重複**,改補「SMB 已在付費的客服工具/平台價格」「客服人力成本」「採用率與痛點」。
- **方法:** WebSearch + WebFetch(回傳為模型摘要,非逐字原文);勞動部 PDF 以 curl + pdftotext 本地抽取。未登入、未註冊、未聯絡任何人、未送出表單。Dcard/PTT/中時/INSIDE/iThome 對 WebFetch 回 403,curl 取 PTT 被權限拒絕,故論壇與部分媒體只能依搜尋摘要,標 UNVERIFIED。
- **計數:** 37 個來源;VERIFIED 18 / PARTIALLY VERIFIED 6 / UNVERIFIED 13。類型:PRICING 17、GOV 2、SALARY 1、SURVEY 4、MEDIA 9、FORUM 4。

## 1. 摘要

1. **NEW EVIDENCE(VERIFIED,S01):LINE 官方帳號 2026/11/1 起漲價(未稅)**:中用量 NT$800→1,000/月(3,000 則,不可加購)、高用量 NT$1,200→1,400/月(6,000 則,加購 NT$0.2/則,5 萬則以上 NT$0.15)。**一對一聊天、自動回應、Reply API 訊息不計入則數**(S02)。=> 客服回覆本身在 LINE 端幾乎不產生訊息費;成本在「人」與「工具」。
2. **NEW EVIDENCE(VERIFIED):SMB 等級自助 SaaS 已內建或可加購 AI 回覆,月費落在約 NT$0-6,000 區間**:BotBonnie 基本/標準 $1,999/$3,999 月(1 萬訂閱者;AI 客服 Agent 僅企業版報價,S07);Shopify Inbox 免費且含 AI 助理(S18);CYBERBIZ 月均 NT$2,363-5,670(S13);EasyStore NT$1,469-12,599(S19,未見 AI 客服);SleekFlow Pro HK$1,199/月年繳含 3 席+3,000 AI credits(S05)。二手整理(PARTIALLY VERIFIED,S21):Chatbotta NT$1,999/月含 300 次 AI 對話。
3. **NEW EVIDENCE(VERIFIED):國際 helpdesk 以「席位+每次 AI 解決」計價**:Intercom Fin US$0.99/outcome(S09);Freshdesk Freddy 500 sessions 免費後 US$49/100 sessions(S11);Zendesk Support Team US$19-25/客服/月,AI agent 依自動解決計費但單價未列(S10);respond.io US$79-349/月(S12)。
4. **台灣主要對話商務廠商不公開價格**:Omnichat(僅年約、依活躍聯絡人+客服數,S04)、漸強 MAAC/CAAC(依月活躍聯絡人,S06)、91APP Customer Service Assistant(S17)、Yoctol(S08,UNVERIFIED)— 皆「洽業務」。
5. **NEW EVIDENCE(VERIFIED,S22):** 勞動部 113 年職類別薪資調查,**批發及零售業「事務支援人員」月經常性薪資 3.7 萬元、112 年年薪 50.0 萬元**(客服屬此大類,細職類未取得)。服務及銷售工作人員 3.6 萬/50.1 萬。
6. **採用與態度(UNVERIFIED/PARTIALLY):** MIC 2025 整體產業 AI 導入率約 25%(S26,樣本數未揭露);中企署/工研院 1,207 家 SME 調查:92% 不了解或僅大致了解 AI、85% 無 AI 人才、最大障礙「尚無明確應用需求」(S27,UNVERIFIED);MIC 消費者調查:87% 用過 AI 客服、僅 42% 滿意、46% 重視「轉介真人」(S29,UNVERIFIED)。
7. **市場規模背景:** 2025 零售業網路銷售額 NT$6,716 億、占零售約 13.9%(S25,PARTIALLY VERIFIED,引統計處);2024 中小企業 171.6 萬家、占 98.9%(S24,UNVERIFIED,官網 403)。
8. **未找到:** 台灣網店「每日訊息/工單量」的任何可信統計(UNKNOWN)。104/1111 客服職務薪資頁未取得(UNKNOWN)。

## 2. 工具價格表

幣別依頁面;「$」未標示幣別者照錄。日期均為 2026-11-30 讀取。

| # | 工具 | 方案 | 價格 | AI 功能 | 幣別 | 標籤 |
|---|---|---|---|---|---|---|
| S01 | LINE 官方帳號 | 輕 / 中 / 高用量 | 0 / 1,000 / 1,400 /月(2026/11/1 起,未稅);加購 0.2→0.15/則 | 無 AI;OA PLUS 中高用量免費 | TWD | VERIFIED |
| S03 | LINE 聊天進階方案 | — | 100/月(2025/3 預告,開發中) | 聊天紀錄備份/保存 5 年,非 AI | TWD | PARTIALLY |
| S04 | Omnichat | 高效客服/基本行銷/進階行銷/企業旗艦 | 未公開;僅年費;LINE API 費另計 | 方案頁未提 AI | — | VERIFIED(無價) |
| S05 | SleekFlow | Pro / Premium / Enterprise | 1,199 / 2,499 /月(年繳);客製 | 無限基本 AI 回覆;3,000/15,000 AI credits;加購 US$20/5,000 | HKD | VERIFIED |
| S06 | 漸強 MAAC/CAAC | Growth/Scale/Professional/Enterprise | 未公開;依月活躍聯絡人 | CAAC AI 對話引擎 | — | VERIFIED(無價) |
| S07 | BotBonnie | 免費/基本/標準/企業 | 0 / 1,999(年 1,600) / 3,999(年 3,200)/月 @1 萬訂閱者;2.5 萬:4,899 / 7,499 | AI 客服 Agent、ChatGPT 輔助僅企業版(報價) | $(推定 TWD,未稅) | VERIFIED |
| S08 | Yoctol AI Creator | — | 未公開,議價 | 關鍵字 chatbot | — | UNVERIFIED |
| S09 | Intercom | Essential / Advanced / Expert | 19(新客;原 29) / 85 / 132 每席/月(年繳) | Fin AI Agent 0.99/outcome;Copilot 29-35/席 | USD | VERIFIED |
| S10 | Zendesk | Support Team / Suite Team / Suite Pro | 19/25、55/69、115/149 每客服/月(年/月繳) | AI agent 各方案含,依自動解決計費(單價未列);Copilot 50 | USD | VERIFIED |
| S11 | Freshdesk | Growth / Pro / Enterprise | 19 / 55 / 89 每客服/月(年繳) | Freddy AI Agent 500 sessions 一次性免費,之後 49/100 sessions;Copilot 29 | USD | VERIFIED |
| S12 | respond.io | Starter / Growth / Advanced | 79/99、159/199、279/349 每月(年/月繳) | AI credits 5,000-20,000;加購 15/1,000 | USD | VERIFIED |
| S21 | Chatbotta 創易聊 | 入門 / 成長 | 1,999(300 次 AI 對話) / 6,999(1,500 次) | 含於方案 | TWD | PARTIALLY(供應商轉述) |
| S21 | FIRST LINE | Mini / Pro / Enterprise | 1,900 / 3,900 / 5,900 起 + AI 點數另購 | 點數 $1/點 | $ | PARTIALLY |
| S21 | 管理王 | 經濟/商務/旗艦 | 5,000 / 10,000 / 19,900 | 點數制 | TWD | PARTIALLY |
| S21 | Kufu 酷服 | 社群 / 企業 | 5,000 / 20,000 **每年** | RAG 客製報價 | TWD | PARTIALLY |
| S13 | CYBERBIZ | 專業+/進階+/高手+/企業 | 年 28,350 / 49,350 / 68,040(月均 2,363 / 4,113 / 5,670);企業 43,000/年+建置 53,550 | CHAT BOX 列於功能,無價格/AI 說明 | TWD(推定) | VERIFIED |
| S15/S16 | SHOPLINE | — | 台灣價格頁 404;香港:年繳月費 HK$499-2,249 + 0.3-0.8% | AI 知識庫、AI 回覆建議(HK 摘要稱為加購) | HKD | VERIFIED(功能)/UNVERIFIED(價) |
| S17 | 91APP | — | 未公開 | Customer Service Assistant(FAQ 自動回答、意圖分流)、Conversation Labeling | — | VERIFIED(無價) |
| S18 | Shopify Inbox | — | Free | AI 銷售助理、AI chatbot | — | VERIFIED |
| S19 | EasyStore | 標準/商務/成長/全能 | 2,624 / 5,249 / 9,449 / 12,599 月繳(最低 1,469 / 2,939 / 5,669 / 7,349) | 顧客聊天室/訊息中心;未見 AI 客服 | TWD | VERIFIED |
| S20 | WACA | — | 最低月費 $599(PRO360 整理) | UNKNOWN | $ | PARTIALLY |
| S21 | 客製 AI 客服(供應商自述) | 單管道 FAQ / 知識庫+轉真人 / 即時查單 | 一次 5-15 萬 / 10-30 萬 / 20-50 萬;月維護 5k-10k / 5k-15k / 8k-15k | — | TWD | PARTIALLY(利益衝突) |

## 3. 中小企業客服規模與成本

- **人力成本(VERIFIED,S22):** 勞動部 113 年 7 月,批發及零售業事務支援人員月經常性薪資 3.7 萬元;112 年全年薪資 50.0 萬元(含年終等,不含加班費)。服務業事務支援 3.9 萬。**未含**雇主勞健保與勞退提繳。PDF 表格經 pdftotext 有欄位錯位,已用年薪列(116.3/85.1/66.7/50.0…)交叉比對行業;客服專屬細職類數字未取得。
- **INFERENCE:** 一名全職客服的薪資(不含雇主負擔)約 NT$4.2 萬/月(50.0 萬÷12)。相較之下,本表 SMB 自助工具多在 NT$0-6,000/月。即使 AI 只省下部分人力,工具月費相對人力仍小;**價格天花板主要由「SaaS 月費」決定,而非人力成本**,因為買方可以自己訂 SaaS。
- **訊息/工單量:** 未找到台灣網店日均訊息量的可信統計(UNKNOWN)。唯一相關:PTT 網友稱蝦皮要求 12 小時內回覆、優選賣家回應率 >=80%(S33,UNVERIFIED,2017 舊文)。
- **市場底盤:** 2025 零售網路銷售 NT$6,716 億、占 13.9%(S25,PARTIALLY);中小企業 171.6 萬家(S24,UNVERIFIED)。台灣 SME 中「有網路銷售」的比例:未找到(UNKNOWN)。
- **AI 採用:** 整體產業 AI 導入率約 25%(S26,PARTIALLY,非 SME 專屬);SME 92% 不了解或僅大致了解 AI、85% 無 AI 人才(S27,UNVERIFIED);Top1000 SME 近八成「已規劃」導入 AI,客戶開發與銷售為 26% 的優先場景(S30,PARTIALLY,樣本偏菁英);產發署輔導 2,058 家導入 AI、SME 占 91%(S28,UNVERIFIED)。**沒有一份來源給出「SME 用 AI 做客服」的比例(UNKNOWN)。**

## 4. 痛點(短引文 <=25 字;論壇內容均為搜尋摘要,UNVERIFIED)

| 主題 | 引文/摘述 | 來源 | 標籤 |
|---|---|---|---|
| 小賣家人工回訊 | 「蝦皮、LINE 官帳的客服訊息,很多小賣家都是自己手動回,尤其下班後還要盯著手機」 | S32 Dcard 創業版 | UNVERIFIED |
| 怕 AI 回錯 | 「如果 AI 回錯了怎麼辦?客人會不會更不爽?」 | S32 | UNVERIFIED |
| LINE OA 帶來量 | 「每天總有回不完的訊息?」;範本回覆無法解決時「造成專人客服詢問量不斷累積」 | S31 數位時代 | VERIFIED(質性) |
| 回應時限壓力 | 網友稱須 12 小時內回覆;優選賣家回應率要 80% 以上 | S33 PTT e-seller | UNVERIFIED |
| 賣家消極處理 | 賣家自述對難搞、催出貨的客人排後處理或不讀不回 | S34 Dcard | UNVERIFIED |
| AI 客服體驗差 | 轉人工需「跟著AI指令繞來繞去」 | S35 工商時報 | UNVERIFIED |
| AI 無權限反效果 | 網友:AI 客服若沒有處理權限,反而浪費客戶時間 | S37 Mobile01 | UNVERIFIED |
| 消費者滿意度 | 42% 滿意、23% 不滿;46% 重視轉介真人 | S29 MIC | UNVERIFIED |
| 代操預算低 | LINE 代操單案報價約 3,000-28,000;有客戶月預算 <1 萬 | S36 PRO360 | UNVERIFIED |

**INFERENCE:** 痛點集中在「老闆/少數人下班後手動回訊」與「怕 AI 亂回」。這兩點支持「AI 擬稿+人工核可」的定位(與 S29 消費者重視正確性與轉真人一致),但沒有任何量化證據顯示 SMB 願意為此付多少。

## 5. 對本專案的含意(INFERENCE)

1. **純軟體授權沒有定價空間。** 自助 SaaS 已有 AI 回覆,月費 NT$0-6,000(Shopify Inbox 免費、BotBonnie NT$1,999 起、Chatbotta NT$1,999 含 300 次 AI 對話)。獨立顧問若賣「月費工具」,會直接被這些產品比價,難以高於約 NT$2,000-6,000/月。
2. **顧問的可能切入點是「導入與調校」,不是工具。** 自助產品的 AI 進階功能多半在企業版或採報價制(BotBonnie AI Agent、Omnichat、漸強、91APP),而 SME 普遍缺乏 AI 人才、也說不出明確應用需求(S27)。顧問可提供的服務包括:整理知識庫/FAQ、設定擬稿+核可流程、選擇與串接現有工具(LINE OA/SHOPLINE/CYBERBIZ),以及每月調校。可比價格只有供應商自述的「單管道 FAQ 一次 NT$5-15 萬+月維護 5k-10k」(S21,利益衝突),以及 05 檔的 Tasker 發案預算 NT$5k-50k。兩者相差一個數量級,**實際成交價 UNKNOWN**。
3. **LINE 訊息費不是阻礙。** 一對一聊天與 Reply API 不計費(S02)。但若人工核可拖延,改用 push 發送就會計入則數。Reply token 的有效時限本檔未查證(UNKNOWN),設計擬稿核可流程前要先確認。
4. **2026/11 LINE 漲價**(中用量 +25%)可能讓 SMB 對新增訂閱更敏感(INFERENCE,無商家反應數據)。
5. **競爭對手是平台內建功能。** SHOPLINE、91APP、CYBERBIZ、Shopify 都已有或正在推 AI 客服功能。用這些平台的商家,最可能先試內建功能。顧問的差異化必須放在「跨通路(LINE+蝦皮+官網)」、「人工核可與品質控管」,或「平台沒做的業務規則」。

## 6. 限制

- WebFetch 回傳為模型摘要;價格表數字未逐字截圖。多個價格頁的幣別未標示(BotBonnie、CYBERBIZ、FIRST LINE、PRO360 表)。
- SleekFlow、SHOPLINE 只取得香港頁;台灣在地價格 UNKNOWN。WACA 與 SHOPLINE 台灣價格頁 404。
- 論壇(Dcard/PTT/Mobile01)與中時、INSIDE、iThome 回 403;以 curl 讀 PTT 被權限拒絕。痛點引文均來自搜尋摘要,未讀原文,也無法確認上下文。
- 勞動部薪資為大職類「事務支援人員」,非客服細職類;104/1111/518 客服薪資頁未取得。另有一個薪資網站頁面屬單一公司資料,與本題無關,未採用。
- 沒有任何台灣 SMB 的訊息量、客服人數或 AI 客服採用率的可信數據。所有「顧問定價」推論都缺少成交證據(延續 05 檔的缺口)。
- 匯率換算刻意未做(USD/HKD 照錄)。
