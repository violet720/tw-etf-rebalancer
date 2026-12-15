# 台股 ETF 監控與配息現金流規劃系統 

以 **Python 資料擷取、金融數據驗證與統計分析**為基礎，搭配 **GitHub Pages 配息試算前端**，研究 ETF 折溢價、資產配置及每月現金流。  

> **專案狀態 / Status:** Prototype & Research — 僅供研究與模擬，不自動下單。 

![Python](https://img.shields.io/badge/Python-3.11%20%7C%203.12-3776AB?logo=python&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![pytest](https://img.shields.io/badge/pytest-0A9EDC?logo=pytest&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?logo=githubactions&logoColor=white)

**網站 / Live Demo:** https://violet720.github.io/tw-etf-rebalancer/  
**程式碼 / Source Code:** https://github.com/violet720/tw-etf-rebalancer

## 1. 開發動機 | Problem Statement

因為自己平常有投資ETF，希望把行情、折溢價、成分股與配息日期整理成可重複執行的分析流程，而不是在不同網站逐一查詢。
此外，也想透過股息發放月曆的方法，計算每月的配息，讓每月都有股息入帳。  

目前聚焦三個問題:

- **資料可靠性** 檢查市價、估計淨值與來源時間，避免使用過期報價。 
- **現金流規劃** 依投入本金、配置比例與**股息發放月份**估算年度及每月配息。 
- **投資組合風險** 規劃分析成分股重疊與 ETF 報酬相關性。

### 問題定義與改善價值

開發這套系統的目的，不只是將 ETF 資料集中顯示，而是改善從資料查詢、現金流估算到資產配置的決策流程。一般配息試算若只呈現年度總額或月平均值，容易忽略實際發放月份的收入落差；手動調整多檔 ETF 的比例，也難以系統性比較大量配置組合。

| 使用者面臨的問題 | 對應方法 | 可改善的結果 |
| --- | --- | --- |
| 行情分散，重複查詢且難以確認資料時間 | Python 資料擷取、時間驗證、JSON 快照與排程部署 | 減少重複查詢，保留來源時間，辨識缺漏或過期資料 |
| 不清楚固定本金可以購買多少股 | 本金限制與整數股數試算 | 明確掌握預估投入與剩餘資金，避免試算超出預算 |
| 年度股息或月平均值掩蓋個別月份的收入不足 | 十二個月配息月曆 | 辨識現金流高峰、低谷及無收入月份，輔助生活預算規劃 |
| 難以客觀比較不同配置的現金流穩定性 | 母體標準差、變異係數及最低月收入 | 將收入落差量化，使不同配置具有可比較的統計依據 |
| 依靠人工反覆調整比例，難以同時滿足多項限制 | 作業研究（OR）與配置網格搜尋 | 在本金、目標月均股息及單檔配置上限內，系統性比較可行方案 |
| 除息日與發放日容易混淆，可能導致現金流月份錯置 | 官方配息資料解析及日期驗證（開發中） | 建立正確的入帳月份依據；待完成來源串接後可降低手動輸入錯誤 |

### 模擬改善成效

沿用百萬元本金案例的人工配息參數，設定目標月均股息 5,000 元、單檔投入不超過本金 50%，比較原始配置與 5% 網格最佳化結果。

| 評估指標 | 原始配置 | 最佳化配置 |
| --- | ---: | ---: |
| 年度預估股息（元） | 128,216.85 | 60,804.86 |
| 月平均股息（元） | 10,684.74 | 5,067.07 |
| 母體標準差（元） | 9,905.60 | 1,420.17 |
| 變異係數 | 92.71% | 28.03% |
| 最低月收入（元） | 1,492.70 | 2,487.89 |

本案例共搜尋 7,766 組配置，其中 5,739 組符合限制。最佳化後，每月現金流標準差降低約 85.66%，最低月收入增加約 66.67%，但年度股息亦下降約 52.58%。這項結果呈現收入規模與現金流穩定性之間的取捨，而非同時提高所有績效指標。目標月均達標也不代表每個月均達標。

從資訊管理的角度，本專案將分散的資料與使用者需求轉換為可計算的決策條件，透過描述性統計辨識問題，再利用作業研究搜尋可行方案，形成可重複、可比較的決策支援流程。目前改善幅度僅來自固定人工參數下的模擬，未驗證實際投資績效、價格風險或使用者查詢時間的改善。

## 2. 已實作功能 | Implemented Features

### A. 行情資料擷取 | Market Data Pipeline

- **資料擷取:** 以 Python、`httpx` 呼叫 TWSE MIS 公開 JSON 端點，擷取追蹤 ETF 的行情。 / Retrieve ETF quotes from a public TWSE MIS JSON endpoint.
- **驗證與重試:** HTTP timeout、最多三次重試、JSON 結構與欄位檢查。 / Apply timeouts, up to three attempts, and response validation.
- **折溢價:** （市價 − 估計淨值）÷ 估計淨值 × 100%，拒絕零值與無效數字。 / Calculate premium/discount with invalid-input protection.
- **資料時效:** 使用 `Asia/Taipei`、10 分鐘時效窗口與一般交易時段檢查。 / Check source timestamps against a 10-minute window and basic trading hours.
- **資料儲存:** 儲存行情及來源時間，利用 `(code, source_time)` 唯一約束防止重複。 / Persist records with duplicate protection.
- **規則警示:** 資料時間有效且溢價超過 1% 時顯示終端機警示；不發送交易。 / Print an alert when validated premium exceeds 1%; no trading.

**技術界線** 目前擷取的是 **JSON API**，不是 HTML DOM 爬取；自動配息公告爬蟲尚未實作。  
The existing collector consumes a JSON endpoint; automated dividend-announcement scraping is not yet implemented.

### B. 配息現金流網站 | Dividend Cash Flow Planner

`docs/index.html` 使用 HTML、CSS、Vanilla JavaScript，部署於 GitHub Pages。  
A static, browser-based planner built with HTML, CSS, and vanilla JavaScript.

- **配息月曆:** 依預計發放月份呈現各月金額、全年預估配息與涵蓋月份。
- **本金配置:** 預設本金 NT$100,000，可調整 ETF 配置比例。 
- **股數試算:** 依**手動參考市價**計算整數股數、預估投入金額與剩餘資金。
- **配息試算:** 輸入每股配息、發放月份，將結果帶入月曆；也支援逐筆手動新增與刪除。 
- **本機儲存:** 使用瀏覽器 `localStorage` 保存輸入資料，不需使用者帳號。
**重要 / Important:** 網站的參考市價可帶入行情快照或手動輸入；配息金額與月份仍由使用者提供，**非即時行情或官方配息預測**；網站透過部署時產生的 JSON 行情快照取得參考市價，尚未直接串接 SQLite。  


### C. 統計與測試 | Statistics & Testing

- `daily_returns()`：由歷史價格序列計算簡單報酬率。 
- `pearson_correlation()`：計算已對齊資料的皮爾森相關係數；尚無自動歷史價格與交易日對齊。
- `pytest`：測試金融計算、資料時間、去重與統計函式。 
- **GitHub Actions:** Python 3.11 / 3.12 持續整合測試及 GitHub Pages 部署工作流程。

### 行情快照與自動更新

新增 `scripts/build_quotes.py`，沿用 TWSE MIS JSON 擷取模組，驗證價格及來源時間後輸出 `docs/quotes.json`。GitHub Actions 設定於週一至週五臺灣時間 16:00 排程擷取與部署（實際執行可能延遲，未整合休市日曆）。前端顯示每檔資料來源時間，使用者可主動帶入參考市價，不會自動覆蓋原本設定。缺漏、異常或超過七日的行情不帶入；擷取失敗時保留手動模式。此快照不是即時行情，也尚未取得官方配息發放日期。新增快照驗證單元測試，實際排程及來源連線結果仍須確認。

## 3. 系統架構 | System Architecture

```mermaid
flowchart TD
    A["TWSE MIS · Public JSON"] --> B["Python / httpx"]
    B --> C["Parse & Validate"]
    C --> Q["Dated quote snapshot"]
    Q --> H
    C --> D["Premium & Timestamp Analysis"]
    D --> E[("SQLite")]
    D --> F["Terminal Alerts"]
    G["Manual Prices & Dividend Assumptions"] --> H["GitHub Pages · JavaScript"]
    H --> I["Allocation & Share Estimation"]
    I --> J["12-Month Cash-Flow Calendar"]
    J --> K[("Browser localStorage")]
```

**目前架構：** Python 行情透過部署產生的 JSON 快照提供給瀏覽器；配息資料與 SQLite 尚未直接整合。  

## 4. 計算模型

| 指標 | 計算方式 | 說明 |
| --- | --- | --- |
| 折溢價率 | (市價 − 估計淨值) ÷ 估計淨值 × 100% | 正數為溢價，負數為折價 |
| 分配預算 | 本金 × 配置比例 | 模擬配置 |
| 可買股數 | 分配預算 ÷ 參考市價，無條件捨去小數 | 以 1 股估算 |
| 單次股息 | 持股股數 × 每股配息 | 手動配息參數 |
| 年度股息 | 全年各月預估股息加總 | 依發放月份統計 |
| 股息占本金比例 | 年度股息 ÷ 本金 × 100% | 非總報酬率 |

未計交易手續費、稅費、配息異動或股價波動。

### 已採用的金融與相關性分析公式

**ETF 折溢價率（Premium/Discount Rate）**

```math
\mathrm{Premium}=\frac{P-NAV}{NAV}\times100\%
```

P 為市價，NAV 為估計淨值。例如市價 102 元、估計淨值 100 元，溢價率為 2%。對應程式：[premium.py](src/etf_monitor/analytics/premium.py)。

**簡單價格報酬率（Simple Return）**

```math
r_t=\frac{P_t-P_{t-1}}{P_{t-1}}
```

例如價格由 100 元變為 102 元，簡單價格報酬率為 2%。未計配息，不是總報酬率。

**皮爾森積差相關係數（Pearson Product-Moment Correlation Coefficient）**

```math
r_{XY}=\frac{\sum_{t=1}^{n}(X_t-\bar X)(Y_t-\bar Y)}{\sqrt{\sum_{t=1}^{n}(X_t-\bar X)^2\sum_{t=1}^{n}(Y_t-\bar Y)^2}}
```

X、Y 為兩組按相同交易日對齊的價格報酬率，橫線表示各組平均值。係數介於 −1 與 1 之間；任一序列沒有波動時無法計算。用於衡量線性相關程度，不代表因果關係或完整投資風險。簡單報酬率及相關係數已建立 Python 函式，尚未接入自動歷史行情或前端。[correlation.py](src/etf_monitor/analytics/correlation.py)。

## 操作案例與手動驗證

2026 年 12 月 15 日，我藉由實際操作 GitHub Pages 本金配置試算介面，以 NT$100,000 為模擬本金，手動輸入四檔 ETF 的配置比例及參考市價，並核對預估股數是否符合整數股計算公式。

| ETF | 配置比例 | 參考市價（元） | 預估股數 |
| --- | ---: | ---: | ---: |
| 0050 | 10% | 85.20 | 117 |
| 00878 | 50% | 27.15 | 1,841 |
| 00919 | 10% | 26.16 | 382 |
| 00937B | 30% | 14.47 | 2,073 |

- 預估投入金額：NT$99,940.98
- 剩餘本金：NT$59.02
- 驗證結果：四檔 ETF 的股數重新計算後，皆與操作畫面一致。

### 百萬元本金試算與第二次操作

以 NT$1,000,000 為模擬本金，沿用前述配置比例及參考市價，另外輸入每股配息與發放月份。

| ETF | 預估股數 | 每次配息（元／股） | 模擬發放月份 |
| --- | ---: | ---: | --- |
| 0050 | 1,173 | 0.60 | 2、8 |
| 00878 | 18,416 | 1.25 | 3、6、9、12 |
| 00919 | 3,822 | 1.10 | 1、4、7、10 |
| 00937B | 20,732 | 0.072 | 1–12 |

畫面顯示預估投入 NT$999,910、剩餘 NT$90、年度預估股息 NT$128,217。依輸入值重新計算，年度股息為 NT$128,216.85，與畫面四捨五入後的數值一致。上述配息金額及月份僅為手動設定的模擬參數，未經官方資料查證，不代表未來實際收入。

### 操作截圖

![百萬元本金配置與配息試算操作畫面](%E6%88%AA%E5%9C%96%202026-12-15%20%E4%B8%AD%E5%8D%8812.02.45.png)

圖：實際操作畫面，記錄本金配置、每股配息、發放月份及預估股息；配息輸入值為模擬參數。

**問題追蹤：** 0050 已輸入發放月份卻顯示未填寫，原因為試算結果覆蓋原始月份欄位。已修正欄位傳遞，尚待瀏覽器重新驗證。本次尚不能認定完整端對端流程通過。

### 操作觀察與改善需求

- 明確標示每股配息的輸入單位（元／股），增加輸入範例與異常值檢查。
- 串接官方配息資料，自動取得每股配息金額與發放日期，並區分除息日及發放日。
- 避免將欄位提示誤認為預設資料，降低手動輸入錯誤。

本次驗證範圍為本金配置及股數計算。由於操作時的配息欄位存在輸入錯誤，年度配息尚未完成有效驗證。上述價格為手動輸入的參考值，未計入交易成本，亦不代表實際投資績效或完整的端對端測試結果。

## 5. 追蹤標的 | Tracked ETFs

| Code | ETF | 預設配置 / Default weight |
| --- | --- | ---: |
| 0050 | 元大台灣50 | 40% |
| 00878 | 國泰永續高股息 | 20% |
| 00919 | 群益台灣精選高息 | 20% |
| 00937B | 群益ESG投等債20+ | 20% |

上述比例僅用於配置試算，不代表交易建議。 
## 6. 技術堆疊 | Tech Stack

| Layer / 層級 | Technology / 技術 |
| --- | --- |
| Data collection / 資料擷取 | Python, httpx, HTTP JSON |
| Analytics / 分析 | Python standard library, custom financial functions |
| Database / 資料庫 | SQLite / sqlite3 |
| Frontend / 前端 | HTML5, CSS3, Vanilla JavaScript |
| Client storage / 瀏覽器儲存 | localStorage |
| Testing / 測試 | pytest |
| CI & deployment / 自動化 | GitHub Actions, GitHub Pages |

## 7. 專案結構 | Repository Structure

```text
docs/index.html                         # Dividend planner / 配息月曆
docs/app.js                             # Frontend calculation / 前端試算
docs/styles.css                         # Frontend styles / 網頁樣式
scripts/phase1_fetch.py                 # Market-data entry point / 行情入口
src/etf_monitor/
  collectors/twse.py                    # TWSE MIS JSON collector
  analytics/premium.py                  # Premium / discount
  analytics/data_quality.py             # Timestamp validation
  analytics/correlation.py              # Return & correlation utilities
  storage/database.py                   # SQLite persistence
tests/                                  # Unit tests / 單元測試
.github/workflows/
  tests.yml                             # Python CI
  deploy-pages.yml                      # GitHub Pages deployment
```

## 8. 本機執行 | Local Development

```bash
git clone https://github.com/violet720/tw-etf-rebalancer.git
cd tw-etf-rebalancer
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pip install pytest
python -m pytest tests/ -v
```

執行行情擷取 / Run the market-data script:

```bash
python scripts/phase1_fetch.py
```

**注意 / Setup limitation:** 首次寫入 SQLite 前，須先建立 `etf_prices` 資料表及 `(code, source_time)` 唯一索引；目前未提供自動建表指令。  

前端 / Frontend：`docs/index.html` 可直接由瀏覽器開啟，不需要建置工具或後端服務。  

## 9. 開發進度 | Roadmap

- [x] TWSE MIS JSON 資料擷取 / JSON data collection
- [x] 折溢價、時效驗證與 SQLite 去重 / Premium calculation, freshness validation, deduplication
- [x] 報酬率與相關係數計算函式 / Return and correlation utilities
- [x] pytest 與 GitHub Actions CI / Automated testing
- [x] 12 個月配息月曆與本金配置試算 / Calendar and capital-allocation simulator
- [x] GitHub Pages 靜態網站部署流程 / Static-site deployment workflow
- [ ] 官方配息資料、除息日與**發放日**自動擷取 / Official dividend dates and payment-data collection
- [x] 行情快照與前端參考價格匯入
- [x] 每月現金流描述性統計與視覺化
- [x] 作業研究：5% 配置網格最佳化與單元測試
- [ ] 官方配息資料同步與完整歷史行情快取
- [ ] 成分股重疊分析整合（本機雛形未推送）/ Holdings overlap integration (local prototype only)
- [ ] 歷史價格、共同交易日對齊與回測 / Historical prices, calendar alignment, backtesting
- [ ] 動態再平衡、風控與 Paper Trading / Rebalancing, risk controls, paper trading
- [ ] LLM 分析輔助（尚未接入模型）/ LLM-assisted analytics (not yet integrated)

## 10. 已知限制 | Known Limitations

- **資料來源 / Data sources:** 可能延遲、缺漏或變更；尚無獨立 TPEx 備援。 
- **資料時間 / Freshness:** 尚未整合完整台股休市日曆或驗證市價與估計淨值同步性。
- **配息試算 / Dividend model:** 依手動價格及配息假設計算，不代表未來實際收入。 
- **成本 / Costs:** 尚未納入交易手續費、稅費及股價變化。 
- **策略 / Strategies:** 尚無實盤交易、完整歷史回測或 LLM 決策引擎。

### 官方配息資料解析（開發中）

已建立證交所配息清單解析器與人工測試案例，分別保存除息日、基準日、發放日及每股配息。尚未驗證實際來源回應及上櫃資料，未串接網站月曆。詳見 [配息資料設計](docs/dividend-data.md)。

### 每月現金流統計分析

以完整 12 個月份為母體（含零收入月份），計算月平均、母體變異數、母體標準差、變異係數（CV）與最低、最高月收入。平均數為全年總額除以 12，變異數為各月與平均值差的平方總和除以 12，標準差為變異數平方根，CV 為標準差除以平均數；平均數為零時不顯示 CV。

百萬元手動試算案例：月平均 NT$10,684.74、變異數 98,120,978.15 元²、標準差 NT$9,905.60、CV 92.71%，最低 NT$1,492.70，最高 NT$24,512.70。此為模擬參數，不代表真實配息紀錄。前端統計隨月曆更新，現金流離散程度不等於價格風險。新增獨立 JavaScript 統計模組與單元測試；歷史報酬率相關係數尚未接入前端。

### 作業研究：現金流配置最佳化

以四檔 ETF 的整數股數為決策變數，限制總支出不超過本金、單檔投入不超過本金的指定比例，以及月平均模擬股息不低於目標。目標函數為十二個月現金流母體變異數最小化，與最小化標準差等價。第一版以 5 個百分點為配置搜尋間距，各配置比例換算股數時無條件捨去，允許現金保留。列舉所有符合網格限制的組合，變異數相同時優先選擇月均較高者；不能保證完整整數股數空間的全域最佳解。

百萬元人工參數案例、目標月均 5,000 元、單檔上限 50%：搜尋 7766 組，5739 組達標；網格內最佳解的預算配置為 35 / 5 / 10 / 50%，月均 5067.07 元，標準差 1420.17 元。僅為數學模型驗證，不代表實際投資建議；未納入價格風險、稅費及配息不確定性。完整混合整數二次規劃求解及真實歷史配息仍待開發。


### 數學模型與逐步計算

以下以百萬元本金操作案例說明。價格、配息及月份均為人工設定的模擬參數，並非官方配息預測。

#### 1. 本金配置：可以買多少股？

令 B 為本金、wᵢ 為配置比例、pᵢ 為市價、xᵢ 為股數。

**配置比例法與向下取整函數（Floor Function）**：將分配預算換算成整數股數。

```math
x_i=\left\lfloor\frac{Bw_i}{p_i}\right\rfloor
```

**總投入成本與剩餘本金公式**：

```math
K=\sum_{i=1}^{4}p_ix_i,\qquad R=B-K
```

- 分配預算 = 本金 × 配置比例
- 可買股數 = 分配預算 ÷ 每股市價（無條件捨去小數）
- 預估投入 = 各檔股數 × 各檔市價，再加總
- 剩餘本金 = 本金 − 預估投入

以 0050 為例：

| 步驟 | 算式 | 結果 |
| --- | --- | ---: |
| 分配預算 | 1,000,000 × 10% | 100,000 元 |
| 股數試算 | 100,000 ÷ 85.20 | 約 1,173.71 股 |
| 無條件捨去 | 取整數 | 1,173 股 |
| 預估投入 | 1,173 × 85.20 | 99,939.60 元 |

四檔投入合計 999,909.56 元，剩餘 90.44 元。

#### 2. 每月現金流：每個月可以領多少？

令 dᵢ 為每股配息、aᵢₜ 為發放指示值（當月發放為 1，否則為 0），Cₜ 為當月股息。

**指示變數（Indicator Variable）與有限求和（Finite Summation）**：依發放月份加總各檔股息。

```math
C_t=\sum_{i=1}^{4}x_i d_i a_{it},\qquad D=\sum_{t=1}^{12}C_t
```

單檔股息 = 持股股數 × 每股配息。

當月現金流 = 當月所有發放股息的 ETF 金額加總。

例如 1 月：

| ETF | 股數 | 每股配息（元） | 當月股息（元） |
| --- | ---: | ---: | ---: |
| 00919 | 3,822 | 1.10 | 4,204.200 |
| 00937B | 20,732 | 0.072 | 1,492.704 |
| 合計 | | | 5,696.904 |

全年各月金額如下（保留原始計算精度）：

| 月份 | 原始配置（元） | 最佳化配置（元） |
| --- | ---: | ---: |
| 1 月 | 5,696.904 | 6,692.088 |
| 2 月 | 2,196.504 | 4,952.088 |
| 3 月 | 24,512.704 | 4,789.138 |
| 4 月 | 5,696.904 | 6,692.088 |
| 5 月 | 1,492.704 | 2,487.888 |
| 6 月 | 24,512.704 | 4,789.138 |
| 7 月 | 5,696.904 | 6,692.088 |
| 8 月 | 2,196.504 | 4,952.088 |
| 9 月 | 24,512.704 | 4,789.138 |
| 10 月 | 5,696.904 | 6,692.088 |
| 11 月 | 1,492.704 | 2,487.888 |
| 12 月 | 24,512.704 | 4,789.138 |
| 全年合計 | 128,216.848 | 60,804.856 |

#### 3. 統計學：每月收入有多穩定？

令 μ 為平均數、σ² 為母體變異數、σ 為母體標準差。

**算術平均數公式（Arithmetic Mean）**：計算每月平均股息。

```math
\mu=\frac{1}{12}\sum_{t=1}^{12}C_t
```

**母體變異數公式（Population Variance）**：量化十二個月的收入離散程度。

```math
\sigma^2=\frac{1}{12}\sum_{t=1}^{12}(C_t-\mu)^2
```

**母體標準差公式（Population Standard Deviation）**：以新台幣為單位衡量每月收入波動。

```math
\sigma=\sqrt{\sigma^2}
```

**變異係數公式（Coefficient of Variation, CV）**：以相對離散程度比較不同現金流規模的配置。

```math
CV=\frac{\sigma}{\mu}\times100\%
```

| 指標 | 計算方式 | 原始配置結果 |
| --- | --- | ---: |
| 平均數 | 全年股息 ÷ 12 | 10,684.74 元 |
| 母體變異數 | 每月金額與平均值之差的平方加總 ÷ 12 | 98,120,978.15 元² |
| 母體標準差 | 變異數開平方根 | 9,905.60 元 |
| 變異係數（CV） | 標準差 ÷ 平均數 × 100% | 92.71% |

**實際計算過程：**

平均數 = 128,216.848 ÷ 12 ≈ 10,684.74 元。

變異數：先將各月金額減去平均數，再將差額平方。相同金額的月份可以合併計算：

```text
變異數 = [
    4 × (5,696.904 − 平均數)²
  + 2 × (2,196.504 − 平均數)²
  + 4 × (24,512.704 − 平均數)²
  + 2 × (1,492.704 − 平均數)²
] ÷ 12
≈ 98,120,978.15 元²
```

標準差 = √98,120,978.15 ≈ 9,905.60 元。

變異係數 = 9,905.60 ÷ 10,684.74 × 100% ≈ 92.71%。

完整十二個月為本次試算的母體，包含零收入月份，因此變異數除以 12，而非 11。計算使用未四捨五入的平均值；平均數為零時，變異係數無定義。標準差越小，表示模擬的每月收入越接近平均值，不代表股價風險越低。

#### 4. 作業研究：如何找出較穩定的配置？

**受限制離散最佳化（Constrained Discrete Optimization）與網格搜尋（Grid Search）**：以母體變異數最小化為目標。

正式目標函數如下；kᵢ 代表第 i 檔 ETF 的配置格數，每格為 5%。

```math
\min_{k_1,k_2,k_3,k_4}\frac{1}{12}\sum_{t=1}^{12}(C_t-\mu)^2
```

本案例限制式：

```math
\begin{aligned}
w_i&=0.05k_i\\
k_i&\in\{0,1,\ldots,10\}\\
\sum_{i=1}^{4}k_i&\leq20\\
x_i&=\left\lfloor Bw_i/p_i\right\rfloor\\
\sum_{i=1}^{4}p_ix_i&\leq1{,}000{,}000\\
p_ix_i&\leq500{,}000\\
\mu&\geq5{,}000
\end{aligned}
```

**重複組合（Stars and Bars）與容斥原理（Inclusion–Exclusion Principle）**：驗證配置搜尋空間大小。

```math
\binom{24}{4}-4\binom{13}{4}=10{,}626-2{,}860=7{,}766
```

**目標函數：讓十二個月的現金流變異數最小。**

變異數 = 每月金額與平均值之差的平方加總 ÷ 12。

| 限制條件 | 本案例設定 |
| --- | --- |
| 總投入金額 | 不超過 1,000,000 元 |
| 單檔投入金額 | 不超過 500,000 元 |
| 目標月平均股息 | 至少 5,000 元 |
| 購買股數 | 0 或正整數 |
| 搜尋配置比例 | 0%、5%、10%……50% |
| 四檔配置合計 | 不超過 100%，其餘保留現金 |

**搜尋方法：** 將每 5% 視為一格，四檔合計最多 20 格，每檔最多 10 格。程式列舉配置，換算股數、檢查限制，再比較變異數；在浮點比較容差內相同時，優先保留月均較高者。

**為什麼搜尋 7,766 組？**

使用重複組合與容斥原理，將未分配的格數視為第五項，使五項格數加總等於 20。

- 不限制單檔上限：從 24 個位置選 4 個分隔位置，共 10,626 組（24 × 23 × 22 × 21 ÷ 24）。
- 任一指定 ETF 使用 11 格以上：先扣除 11 格，剩餘 9 格分配，共 715 組（13 × 12 × 11 × 10 ÷ 24）。
- 四檔共扣除 4 × 715 組。兩檔同時超限至少需要 22 格，超過總格數，因此沒有重複扣除。
- 搜尋總數 = 10,626 − 4 × 715 = **7,766 組**。

其中 5,739 組達到月均門檻；網格內變異數最小的配置如下：

| ETF | 預算配置 | 預估股數 |
| --- | ---: | ---: |
| 0050 | 35% | 4,107 |
| 00878 | 5% | 1,841 |
| 00919 | 10% | 3,822 |
| 00937B | 50% | 34,554 |

預估投入 999,879.45 元；年股息 60,804.856 元；月均 5,067.07 元；變異數 2,016,876.67 元²；標準差 1,420.17 元。此方法只搜尋指定配置網格，不是完整整數股數空間的全域最佳解。

#### 5. 改善幅度怎麼算？

**百分比變動率公式（Percentage Change）**：衡量最佳化前後各指標的相對變化。

```math
\frac{\sigma_{\mathrm{before}}-\sigma_{\mathrm{after}}}{\sigma_{\mathrm{before}}}\times100\%
```

其中前後兩個標準差分別代表原始配置與最佳化配置。

| 指標 | 計算過程 | 結果 |
| --- | --- | ---: |
| 標準差降幅 | (9,905.60 − 1,420.17) ÷ 9,905.60 × 100% | 85.66% |
| 最低月收入增幅 | (2,487.888 − 1,492.704) ÷ 1,492.704 × 100% | 66.67% |
| 年度股息降幅 | (128,216.848 − 60,804.856) ÷ 128,216.848 × 100% | 52.58% |

結果顯示：在固定人工參數下，收入穩定性改善，但年度股息下降。月平均達標不代表每月都達標。以上並非實際投資績效，亦未納入價格風險、稅費或配息不確定性。

程式對應：[統計函式](docs/cashflow.js)、[最佳化演算法](docs/optimizer.js)、[統計測試](tests/test_cashflow.cjs)、[最佳化測試](tests/test_optimizer.cjs)。


## 年度配息預測與 LLM 分析輔助

**加權移動平均法（Weighted Moving Average, WMA）**：輸入由舊到新的最近 n 次每股配息，權重依序為 1 至 n，越近期權重越高。

```math
\hat d=\frac{\sum_{t=1}^{n}t d_t}{\sum_{t=1}^{n}t}
```

**年度配息有限求和（Finite Summation）**：Q 為持股股數，f 為預計年度發放次數。

```math
\hat D=\sum_i Q_i f_i\hat d_i
```

例如最近四次每股配息為 0.40、0.45、0.50、0.55 元，加權平均 = (0.40×1 + 0.45×2 + 0.50×3 + 0.55×4) ÷ 10 = 0.50 元。持有 3,000 股、假設年配四次，預估全年 6,000 元。

**母體標準差與情境分析（Scenario Analysis）**：歷史配息標準差以算術平均為中心、分母為 n；保守情境採 max(0, WMA − 標準差)，樂觀採 WMA + 標準差，分別乘上股數及發放次數後加總。並非信賴區間或具機率保證的預測區間；尚未驗證預測誤差。現階段採手動歷史資料，無官方自動串接。

**LLM 分析輔助：** JavaScript 執行數值計算，輸出結構化 JSON 與繁體中文分析提示，使用者可自行複製至 ChatGPT。LLM 負責解釋結果、比較情境及指出資料限制，不負責產生或修改數字，不自動下單。此為手動 LLM 交接流程，尚未串接模型 API；不在靜態網頁暴露金鑰。官方資料擷取、預測誤差驗證及安全的模型 API 後端為後續工作。


## 免責聲明 

本工具僅供個人 ETF 資料研究與監控，不構成投資建議；實際投資風險由使用者自行承擔📈。  
For research and educational purposes only. Not investment advice; users are responsible for their own investment decisions and risks.

## Author | Ying-Siou Hong

## 歷史回測實驗室（第一版）

[線上回測介面](https://violet720.github.io/tw-etf-rebalancer/backtest.html)。比較原始、等權重、OR 人工案例與 0050 基準的固定初始配置。支援共同交易日還原價 CSV 匯入及人工測試資料；尚未實作自動歷史行情擷取，不宣稱已完成真實回測。

| 公式名稱 | 計算方式 |
| --- | --- |
| 累積報酬率 | 期末資產 ÷ 初始本金 − 1 |
| 年化報酬率（CAGR） | (期末資產 ÷ 初始本金) 的 1/持有年數 次方 − 1 |
| 年化波動率 | 日報酬率樣本標準差 × √252 |
| 夏普比率 | 日報酬平均 ÷ 日報酬樣本標準差 × √252（無風險利率假設為零） |
| 最大回撤 | 各日 (歷史高點 − 當日資產) ÷ 歷史高點 的最大值 |

以還原價作總報酬代理，分數單位近似、固定初始權重、未配置現金不計息，不另加股息，未計交易成本。OR 權重是既有人工案例；若權重使用回測期之後的資訊，只能解讀為事後情境比較，非樣本外驗證。CSV 須由使用者確認還原品質及共同交易日完整性。下一步為官方歷史資料管線、配息事件與樣本外驗證。
