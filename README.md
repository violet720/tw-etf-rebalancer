# 台股 ETF 監控與配息現金流規劃系統 | Taiwan ETF Monitor & Dividend Cash Flow Planner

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
- **折溢價:** `(market_price - estimated_nav) / estimated_nav × 100%`，拒絕零值與無效數字。 / Calculate premium/discount with invalid-input protection.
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

## 4. 計算模型 | Calculation Logic

| 指標 / Metric | 公式 / Formula | 說明 / Notes |
| --- | --- | --- |
| 折溢價 / Premium | `(price - nav) / nav × 100%` | 正值溢價 / Positive = premium |
| 分配預算 / Allocated capital | `principal × allocation_weight` | 研究用比例 / Simulation weight |
| 可買股數 / Shares | `floor(allocated_capital / reference_price)` | 以 1 股估算 / Whole-share estimate |
| 單次股息 / Payment | `shares × dividend_per_share` | 手動輸入 / Manual assumptions |
| 年度股息 / Annual dividend | `Σ estimated_payments` | 按發放月份加總 / Sum by payment month |
| 股息／本金 / Dividend-to-capital ratio | `annual_dividend / principal × 100%` | **非總報酬率 / Not total return** |

未計交易手續費、稅費、配息異動或股價波動。  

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

以下沿用前述百萬元人工參數案例。所有金額以新台幣計算，並非官方配息預測。

#### 1. 本金配置與整數股數

令 $B$ 為本金、$w_i$ 為第 $i$ 檔 ETF 的預算配置比例（小數）、$p_i$ 為參考市價、$x_i$ 為股數。

$
x_i=\left\lfloor\frac{Bw_i}{p_i}\right\rfloor,\qquad
K=\sum_{i=1}^{4}p_ix_i,\qquad R=B-K
$

例如 0050 的原始配置為 10%：

$
x_1=\left\lfloor\frac{1{,}000{,}000\times0.10}{85.20}\right\rfloor=1{,}173
$

四檔股數依序為 1,173、18,416、3,822、20,732，實際試算支出為 999,909.56 元，剩餘 90.44 元。

#### 2. 每月現金流

令 $d_i$ 為每次每股模擬配息，$a_{it}$ 為發放月份指示變數：第 $t$ 月發放時為 1，否則為 0。

$
C_t=\sum_{i=1}^{4}x_id_ia_{it},\qquad D=\sum_{t=1}^{12}C_t
$

以 1 月為例，只有 00919 與 00937B 設定發放：

$
C_1=3822\times1.10+20732\times0.072=5696.904
$

原始配置的十二個月現金流如下（計算時保留未四捨五入的數值）：

| 月份 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 金額 | 5696.904 | 2196.504 | 24512.704 | 5696.904 | 1492.704 | 24512.704 | 5696.904 | 2196.504 | 24512.704 | 5696.904 | 1492.704 | 24512.704 |

全年合計 128,216.848 元。

#### 3. 描述性統計

完整十二個月為本試算的母體，因此變異數分母為 12，而非樣本變異數的 11。

$
\mu=\frac{1}{12}\sum_{t=1}^{12}C_t=\frac{128216.848}{12}\approx10684.74
$

$
\sigma^2=\frac{1}{12}\sum_{t=1}^{12}(C_t-\mu)^2
$

代入各月現金流及出現次數：

$
\begin{aligned}
\sigma^2=\frac{1}{12}\big[&4(5696.904-\mu)^2\\
+&2(2196.504-\mu)^2\\
+&4(24512.704-\mu)^2\\
+&2(1492.704-\mu)^2\big]\\
&\approx98120978.15
\end{aligned}
$

$
\sigma=\sqrt{\sigma^2}\approx9905.60
$

$
CV=\frac{\sigma}{\mu}\times100\%\approx92.71\%
$

變異數單位為元²，標準差為元，CV 無單位；平均數為零時 CV 不定義。最低與最高月收入分別為 1,492.704 與 24,512.704 元。

#### 4. 作業研究：離散配置最佳化

目標為最小化每月現金流變異數（等價於最小化標準差）：

$
\min_{k_1,\ldots,k_4}\frac{1}{12}\sum_{t=1}^{12}(C_t-\mu)^2
$

實際程式以配置網格整數 $k_i$ 為搜尋變數；每格為 5 個百分點。令 $u$ 為單檔配置上限（小數）、$T$ 為目標月均股息。

$
\begin{aligned}
w_i&=0.05k_i\\
k_i&\in\{0,1,\ldots,\lfloor u/0.05\rfloor\}\\
\sum_i k_i&\le20\\
x_i&=\lfloor Bw_i/p_i\rfloor\\
\sum_i p_ix_i&\le B\\
p_ix_i&\le Bu\\
\mu&\ge T
\end{aligned}
$

允許未配置預算保留現金。當 $u=0.5$ 時，各 $k_i$ 為 0 至 10；總格數不超過 20。透過容斥原理可核對搜尋組數：

$
\binom{24}{4}-4\binom{13}{4}=10626-2860=7766
$

其中 5,739 組符合月均門檻 5,000 元。程式逐組計算現金流及變異數，保留變異數最小的組合；在浮點比較容差內相同時，優先選擇月均較高者。

| ETF | 網格配置 | 股數 |
| --- | ---: | ---: |
| 0050 | 35% | 4107 |
| 00878 | 5% | 1841 |
| 00919 | 10% | 3822 |
| 00937B | 50% | 34554 |

最佳化試算支出為 999,879.45 元，年股息 60,804.856 元，月平均 5,067.0713 元，母體變異數約 2,016,876.67 元²，標準差約 1,420.17 元。

#### 5. 改善幅度如何計算

$
\text{標準差降幅}=\frac{9905.6034-1420.1678}{9905.6034}\times100\%\approx85.66\%
$

$
\text{最低月收入增幅}=\frac{2487.888-1492.704}{1492.704}\times100\%\approx66.67\%
$

$
\text{年度股息降幅}=\frac{128216.848-60804.856}{128216.848}\times100\%\approx52.58\%
$

上述結果只證明在固定人工參數與指定網格內，現金流穩定性和收入規模存在取捨。不是完整整數股數空間的全域最佳解，也不是實際投資績效。

程式對應：[統計函式](docs/cashflow.js)、[最佳化演算法](docs/optimizer.js)、[統計測試](tests/test_cashflow.cjs)、[最佳化測試](tests/test_optimizer.cjs)。


## 免責聲明 | Disclaimer

本工具僅供個人 ETF 資料研究與監控，不構成投資建議；實際投資風險由使用者自行承擔📈。  
For research and educational purposes only. Not investment advice; users are responsible for their own investment decisions and risks.
＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿

## Author | Ying-Siou Hong
