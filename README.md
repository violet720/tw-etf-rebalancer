# Taiwan ETF Monitor & Dividend Cash Flow Planner

台股 ETF 行情監控、折溢價分析與配息現金流試算工具。以 **Python 資料擷取管線**處理公開行情 JSON，並提供 **GitHub Pages 靜態前端**，試算不同 ETF 配置下的預估股數及年度配息分布。

> Status: **Prototype / Research** ｜ 不連接券商、不執行自動下單

![Python](https://img.shields.io/badge/Python-3.11%20%7C%203.12-3776AB?logo=python&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![pytest](https://img.shields.io/badge/pytest-0A9EDC?logo=pytest&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?logo=githubactions&logoColor=white)

**Live site:** https://violet720.github.io/tw-etf-rebalancer/  
**Source:** https://github.com/violet720/tw-etf-rebalancer

## 1. Problem Statement

因為自己有投資 ETF，想把散落在不同來源的資訊整理成可重複執行的分析流程，主要處理三個問題：

1. **行情品質：** ETF 市價、估計淨值與報價時間需要一起驗證，避免將過期資料當成即時報價。
2. **配息現金流：** 不同 ETF 的股息**發放月份**不同，想估算在給定本金與配置比例下，哪些月份有預期現金流。
3. **投資組合分散性：** 持有多檔 ETF 可能重複暴露於相同成分股，需要進一步分析成分股重疊及報酬相關性。

目前優先完成資料擷取、資料品質檢查和可操作的配息試算原型；回測與策略最佳化尚未實作。

## 2. Implemented Features

### Market Data Pipeline（Python）

- **Data collection：** 透過 `httpx` 呼叫 TWSE MIS 公開 JSON 資料端點，擷取四檔 ETF 的市價、估計淨值與來源時間；包含彙整資料中的上櫃 ETF。
- **Retry / error handling：** 設定 HTTP timeout、最多三次重試及格式檢查。
- **Premium / discount：** 計算 `(market_price - estimated_nav) / estimated_nav × 100%`；對零值、無效數字及非有限值進行防護。
- **Data freshness：** 使用 `Asia/Taipei` 時區檢查來源時間、10 分鐘有效窗口與一般交易時段。
- **Persistence：** 將行情與時間戳記寫入 SQLite，透過 `(code, source_time)` 唯一約束避免重複紀錄。
- **Alert rule：** 只有資料通過時效驗證且溢價超過 1% 才在終端機提示；**不會送出交易指令**。

這部分屬於**公開 JSON API 資料擷取**，不是 HTML DOM 抓取；配息公告爬蟲另列於 Roadmap。

### Dividend Cash Flow Planner（Web）

使用純 HTML、CSS、JavaScript 建立 GitHub Pages 靜態網站，提供：

- **櫻花粉主題配息月曆：** 依股息**發放月份**彙整每月預估入帳金額，顯示年度總額、月平均與涵蓋月份。
- **資產配置試算：** 設定本金（預設 NT$100,000）、四檔 ETF 配置比例、手動參考市價、每股預估配息與發放月份。
- **可買股數估算：** 以各標的分配預算及參考市價計算整數股數，並顯示預估已投入金額、剩餘預算和年度預估配息。
- **月曆整合：** 將配置試算結果寫入配息月曆；也可以直接手動新增、刪除單筆股息紀錄。
- **Browser storage：** 使用 `localStorage` 保留使用者的輸入與試算資料；不需要登入或後端伺服器。

**資料邊界：** 網頁的市價、配息金額與月份均為**使用者手動輸入**，並非即時報價或官方未來配息保證。瀏覽器前端目前**未連接** Python 行情資料庫。

### Statistical Utilities & Testing

- `daily_returns()`：由價格序列計算各期簡單報酬率。
- `pearson_correlation()`：計算已依相同日期對齊之報酬率序列的皮爾森相關係數；尚未整合歷史價格與共同交易日處理。
- `pytest` 單元測試覆蓋價格計算、時間檢查、SQLite 去重與相關係數邊界情況。
- GitHub Actions 於 push / pull request 執行 Python 3.11、3.12 測試；另設 GitHub Pages 前端部署工作流程。

## 3. System Architecture

```mermaid
flowchart TD
    A["TWSE MIS · public JSON"] --> B["Python / httpx"]
    B --> C["Parse & validate"]
    C --> D["Premium calculation / freshness check"]
    D --> E[("SQLite · etf_prices")]
    D --> F["Terminal alert"]
    G["Manual prices / dividend assumptions"] --> H["Static frontend · GitHub Pages"]
    H --> I["Budget allocation & share estimation"]
    I --> J["12-month dividend calendar"]
    J --> K[("Browser localStorage")]
```

目前**Python 資料管線**與**前端試算器**為兩條獨立流程；未實作後端 API、排程同步配息或資料庫與網站串接。

## 4. Calculation Logic

| 指標 | 公式 | 說明 |
| --- | --- | --- |
| ETF 折溢價率 | `(市價 − 估計淨值) ÷ 估計淨值 × 100%` | 正值為溢價，負值為折價 |
| 單一 ETF 分配預算 | `本金 × 配置比例` | 配置比例為試算參數 |
| 可買股數 | `floor(分配預算 ÷ 參考市價)` | 前端採 1 股為單位估算 |
| 單次預估配息 | `股數 × 每股預估配息` | 依使用者輸入 |
| 年度預估配息 | `Σ 每次預估配息` | 依輸入的發放月份加總 |
| 預估股息／本金 | `年度預估配息 ÷ 預設本金 × 100%` | **不是**總報酬率，也不是獲利保證 |

試算尚未扣除交易手續費、稅費，也不考慮未來股價及配息政策變動。

## 5. Tracked ETFs

| Code | ETF | 配置試算預設 |
| --- | --- | ---: |
| 0050 | 元大台灣50 | 40% |
| 00878 | 國泰永續高股息 | 20% |
| 00919 | 群益台灣精選高息 | 20% |
| 00937B | 群益ESG投等債20+ | 20% |

此比例僅為**研究用預設參數**，非投資建議或已啟用的自動配置策略。

## 6. Tech Stack

| Layer | Technology |
| --- | --- |
| Backend / Data collection | Python、httpx、HTTP JSON API |
| Analytics | Python 標準函式庫、自訂統計計算 |
| Database | SQLite / sqlite3 |
| Frontend | HTML5、CSS3、Vanilla JavaScript |
| Client-side persistence | Web Storage API（localStorage） |
| Testing | pytest |
| CI / Deployment | GitHub Actions、GitHub Pages |

## 7. Repository Structure

```text
.
├── docs/
│   └── index.html                      # 配息月曆與本金配置試算前端
├── scripts/
│   └── phase1_fetch.py                 # 行情擷取與寫入入口
├── src/etf_monitor/
│   ├── collectors/
│   │   └── twse.py                     # HTTP / JSON 資料擷取
│   ├── analytics/
│   │   ├── premium.py                  # 折溢價計算
│   │   ├── data_quality.py             # 時效檢查
│   │   └── correlation.py              # 報酬率與相關係數函式
│   └── storage/
│       └── database.py                 # SQLite 寫入及去重
├── tests/                              # pytest 測試
└── .github/workflows/
    ├── tests.yml                       # Python CI
    └── deploy-pages.yml                # GitHub Pages 部署
```

## 8. Local Development

### Python

```bash
git clone https://github.com/violet720/tw-etf-rebalancer.git
cd tw-etf-rebalancer
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pip install pytest
python -m pytest tests/ -v
```

行情擷取入口：

```bash
python scripts/phase1_fetch.py
```

**目前的安裝限制：** `etf_prices` 資料表與 `(code, source_time)` 唯一索引需預先建立；尚未提供一鍵資料庫初始化指令。因此初次執行行情入口前需先完成 schema setup，否則 SQLite 寫入會失敗。

### Frontend

`docs/index.html` 為無建置步驟的靜態網站，可直接由瀏覽器開啟。公開版本透過 GitHub Pages 發布，前端不需要 Python 伺服器。

## 9. Roadmap

- [x] TWSE MIS 行情 JSON 擷取、重試與基本驗證
- [x] 折溢價計算、時效警示及 SQLite 去重
- [x] 相關係數與報酬率計算函式
- [x] pytest 與 GitHub Actions CI
- [x] 配息月曆、可調本金、配置比例與可買股數試算
- [x] GitHub Pages 靜態網站部署流程
- [ ] 官方配息公告擷取：每股金額、除息日、**實際發放日**、公告日期與資料來源
- [ ] 前後端資料同步、行情日期驗證與快取
- [ ] ETF 成分股來源整理及持股重疊度分析（本機雛形尚未推送）
- [ ] 歷史價格、共同交易日對齊、相關性報告與回測
- [ ] 資產配置風險限制、再平衡策略及 Paper Trading
- [ ] LLM 分析輔助與結構化輸出（尚未接入任何模型）

## 10. Known Limitations

- 資料端點可能變動；目前無獨立 TPEx 備援行情來源。
- 一般交易時段與資料時間檢查尚未涵蓋完整台股休市日曆，也未保證市價與估計淨值同步。
- 配息月曆使用**手動參考價格及配息假設**，不能作為官方配息預告或保證收入。
- 可買股數為整數股估算，未計入手續費、稅費或除息後價格變動。
- 股息不是總報酬；高配息不代表更高的實際投資績效。
- 專案目前沒有真實交易、實盤回測結果或 LLM 自動決策功能。

## Disclaimer

本工具僅供個人 ETF 資料研究與監控，不構成投資建議。實際投資風險由使用者自行承擔。
