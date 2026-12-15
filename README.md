# 台股 ETF 監控與配息現金流規劃系統 | Taiwan ETF Monitor & Dividend Cash Flow Planner

以 **Python 資料擷取、金融數據驗證與統計分析**為基礎，搭配 **GitHub Pages 配息試算前端**，研究 ETF 折溢價、資產配置及每月現金流。  

> **專案狀態 / Status:** Prototype & Research — 僅供研究與模擬，不自動下單。 / Research and simulation only; no live order execution.

![Python](https://img.shields.io/badge/Python-3.11%20%7C%203.12-3776AB?logo=python&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![pytest](https://img.shields.io/badge/pytest-0A9EDC?logo=pytest&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?logo=githubactions&logoColor=white)

**網站 / Live Demo:** https://violet720.github.io/tw-etf-rebalancer/  
**程式碼 / Source Code:** https://github.com/violet720/tw-etf-rebalancer

## 1. 開發動機 | Problem Statement

因為自己平常投資 ETF，希望把行情、折溢價、成分股與配息日期整理成可重複執行的分析流程，而不是在不同網站逐一查詢。  

目前聚焦三個問題:

- **資料可靠性** 檢查市價、估計淨值與來源時間，避免使用過期報價。 
- **現金流規劃** 依投入本金、配置比例與**股息發放月份**估算年度及每月配息。 
- **投資組合風險** 規劃分析成分股重疊與 ETF 報酬相關性。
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

- **配息月曆:** 依預計發放月份呈現各月金額、全年預估配息與涵蓋月份。 / Calendar showing estimated monthly and annual payments.
- **本金配置:** 預設本金 NT$100,000，可調整 ETF 配置比例。 / Configurable capital (default NT$100,000) and ETF allocation weights.
- **股數試算:** 依**手動參考市價**計算整數股數、預估投入金額與剩餘資金。 / Estimate whole-share quantities from manually entered reference prices.
- **配息試算:** 輸入每股配息、發放月份，將結果帶入月曆；也支援逐筆手動新增與刪除。 / Apply per-share dividends and payment months to the calendar.
- **本機儲存:** 使用瀏覽器 `localStorage` 保存輸入資料，不需使用者帳號。 / Save inputs locally without a user account.

**重要 / Important:** 網站的市價、配息金額與月份目前由使用者提供，**非即時行情或官方配息預測**；網站尚未串接 Python 資料庫。  
Prices and dividend assumptions are user-supplied, not live quotes or guaranteed distributions. The web planner is not connected to the Python database.

### C. 統計與測試 | Statistics & Testing

- `daily_returns()`：由歷史價格序列計算簡單報酬率。 / Compute simple returns from price sequences.
- `pearson_correlation()`：計算已對齊資料的皮爾森相關係數；尚無自動歷史價格與交易日對齊。 / Compute Pearson correlation for aligned return series; data alignment is not automated.
- `pytest`：測試金融計算、資料時間、去重與統計函式。 / Unit tests for calculations, freshness checks, deduplication, and statistics.
- **GitHub Actions:** Python 3.11 / 3.12 持續整合測試及 GitHub Pages 部署工作流程。 / CI testing and static-site deployment workflows.

## 3. 系統架構 | System Architecture

```mermaid
flowchart TD
    A["TWSE MIS · Public JSON"] --> B["Python / httpx"]
    B --> C["Parse & Validate"]
    C --> D["Premium & Timestamp Analysis"]
    D --> E[("SQLite")]
    D --> F["Terminal Alerts"]
    G["Manual Prices & Dividend Assumptions"] --> H["GitHub Pages · JavaScript"]
    H --> I["Allocation & Share Estimation"]
    I --> J["12-Month Cash-Flow Calendar"]
    J --> K[("Browser localStorage")]
```

**目前為兩條獨立資料流程 / Current architecture:** Python 行情處理與瀏覽器配息試算尚未整合。  
The backend market-data pipeline and frontend planner currently operate independently.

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
Transaction fees, taxes, distribution changes, and price movements are excluded.

## 操作案例與手動驗證 | Manual User Test

2026-12-15，開發者實際操作 GitHub Pages 本金配置試算介面，以 NT$100,000 為模擬本金，手動輸入四檔 ETF 的配置比例及參考市價，檢查預估股數是否符合整數股計算公式。

On December 15, 2026, the developer manually exercised the deployed allocation interface using a hypothetical NT$100,000 budget and checked the displayed share quantities against the allocation formula.

| ETF | 配置 / Weight | 參考市價 / Reference price (NT$) | 預估股數 / Estimated shares |
| --- | ---: | ---: | ---: |
| 0050 | 10% | 85.20 | 117 |
| 00878 | 50% | 27.15 | 1,841 |
| 00919 | 10% | 26.16 | 382 |
| 00937B | 30% | 14.47 | 2,073 |

依上述輸入重新計算，預估投入 NT$99,940.98，剩餘 NT$59.02（不含交易成本）。四檔股數與操作截圖一致。參考價格為當次手動輸入值，並非經驗證的即時行情。

Recalculation matches all four share quantities shown in the manual test. Prices are user-entered reference values, not verified live market quotes.

### 操作觀察與改善需求 | Findings

- 每股配息欄位容易與持有股數或整筆股息混淆；應明示單位為「元／股」，並提供輸入範例及異常值提示。 / Clarify per-share dividend units and flag unusual inputs.
- 發放月份目前需要自行查詢，且提示範例可能被誤認為預設資料；後續應由官方配息資料自動帶入，明確區分除息日與發放日。 / Populate payment dates from verified distribution records and distinguish them from ex-dividend dates.
- 本次確認範圍為本金配置與股數顯示；操作時的配息欄位尚有輸入錯誤，因此不將年度配息試算列為已驗證成果。 / This test confirms share estimation only; incorrect dividend inputs prevent validation of annual income.

本案例屬手動操作與計算核對，非完整端對端測試、歷史回測或實際投資績效。 / This is a manual calculation check, not a full end-to-end test, backtest, or realized investment return.

## 5. 追蹤標的 | Tracked ETFs

| Code | ETF | 預設配置 / Default weight |
| --- | --- | ---: |
| 0050 | 元大台灣50 | 40% |
| 00878 | 國泰永續高股息 | 20% |
| 00919 | 群益台灣精選高息 | 20% |
| 00937B | 群益ESG投等債20+ | 20% |

上述比例僅用於配置試算，不代表交易建議。 / Allocation weights are research defaults, not trading recommendations.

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
Create the database schema and unique index before running the collector; automatic initialization is not yet available.

前端 / Frontend：`docs/index.html` 可直接由瀏覽器開啟，不需要建置工具或後端服務。  
The static frontend can be opened locally without a build process or application server.

## 9. 開發進度 | Roadmap

- [x] TWSE MIS JSON 資料擷取 / JSON data collection
- [x] 折溢價、時效驗證與 SQLite 去重 / Premium calculation, freshness validation, deduplication
- [x] 報酬率與相關係數計算函式 / Return and correlation utilities
- [x] pytest 與 GitHub Actions CI / Automated testing
- [x] 12 個月配息月曆與本金配置試算 / Calendar and capital-allocation simulator
- [x] GitHub Pages 靜態網站部署流程 / Static-site deployment workflow
- [ ] 官方配息資料、除息日與**發放日**自動擷取 / Official dividend dates and payment-data collection
- [ ] 前後端資料同步與行情快取 / Backend–frontend data synchronization
- [ ] 成分股重疊分析整合（本機雛形未推送）/ Holdings overlap integration (local prototype only)
- [ ] 歷史價格、共同交易日對齊與回測 / Historical prices, calendar alignment, backtesting
- [ ] 動態再平衡、風控與 Paper Trading / Rebalancing, risk controls, paper trading
- [ ] LLM 分析輔助（尚未接入模型）/ LLM-assisted analytics (not yet integrated)

## 10. 已知限制 | Known Limitations

- **資料來源 / Data sources:** 可能延遲、缺漏或變更；尚無獨立 TPEx 備援。 / Public endpoints may change; no independent TPEx fallback.
- **資料時間 / Freshness:** 尚未整合完整台股休市日曆或驗證市價與估計淨值同步性。 / No comprehensive holiday calendar or cross-field timestamp validation.
- **配息試算 / Dividend model:** 依手動價格及配息假設計算，不代表未來實際收入。 / Calculations use manual assumptions, not guaranteed future payments.
- **成本 / Costs:** 尚未納入交易手續費、稅費及股價變化。 / Fees, taxes, and price changes are excluded.
- **策略 / Strategies:** 尚無實盤交易、完整歷史回測或 LLM 決策引擎。 / No live trading, full backtesting, or LLM decision engine.

## 免責聲明 | Disclaimer

本工具僅供個人 ETF 資料研究與監控，不構成投資建議；實際投資風險由使用者自行承擔📈。  
For research and educational purposes only. Not investment advice; users are responsible for their own investment decisions and risks.

## Author | Ying-Siou Hong
