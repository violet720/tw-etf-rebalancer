# 台股 ETF 動態再平衡與折溢價監控系統

**Taiwan ETF Monitoring & Rebalancing System**

使用 Python 整理台灣 ETF 行情，計算折溢價、檢查資料時效，並把結果存進 SQLite。專案先把資料管線和測試做好，再逐步加入成分股分析、再平衡與 AI 輔助分析。

目前是**研究用的唯讀工具**，不會連接券商進行真實交易。

## 開發動機

因為自己平常有投資台股 ETF，會想知道價格和估計淨值差多少、兩檔高股息 ETF 有沒有買到相同公司，以及資產比例是否需要調整。這些資訊分散在不同網站，手動查詢和比對不太方便。

所以我先用 Python 寫**網路爬蟲／資料擷取程式**，從 TWSE MIS 的 ETF 資料介面取得 0050、00878、00919 和 00937B 的市價與估計淨值，再加入折溢價計算、資料時間檢查、SQLite 儲存與自動化測試。

目前也正在研究投信網站的持股資料 API，目標是用程式自動整理 00878 與 00919 的成分股及權重，而不是每次手動查表。後續再擴充資產再平衡、LLM 輔助分析及模擬交易。

## 追蹤標的

| ETF | 類型 | 規劃配置 |
| --- | --- | ---: |
| 0050 元大台灣50 | 台股市值型 | 40% |
| 00878 國泰永續高股息 | 台股高股息 | 20% |
| 00919 群益台灣精選高息 | 台股高股息 | 20% |
| 00937B 群益ESG投等債20+ | 債券 ETF（TPEx 上櫃） | 20% |

配置比例是未來量化引擎的測試參數，目前尚未實作自動再平衡。

## 已實作

- **行情擷取**：透過 `httpx` 讀取 TWSE MIS 的 ETF 彙整資料，尋找四檔 ETF 的市場價格與估計淨值；其中包含上櫃 ETF，但尚無獨立 TPEx 備援來源。
- **折溢價計算**：將計算邏輯獨立於 `analytics/premium.py`，對無效數值回傳 `None`。
- **資料時間檢查**：解析來源日期與時間，辨識過期資料；目前是基本交易時段判斷，還沒有完整台股休市日曆。
- **SQLite 儲存**：儲存行情與擷取時間，透過 `(code, source_time)` 唯一索引和衝突略過機制避免重複行情。
- **單元測試與 CI**：使用 `pytest` 驗證折溢價、資料時間與資料庫去重；GitHub Actions 在推送程式碼時執行測試。

## 技術與目錄

| 用途 | 技術 |
| --- | --- |
| 開發語言 | Python |
| HTTP 資料擷取 | httpx |
| 資料儲存 | SQLite（sqlite3） |
| 自動化測試 | pytest |
| 版本管理與 CI | Git、GitHub Actions |

```text
scripts/phase1_fetch.py               # 行情監控入口
src/etf_monitor/collectors/twse.py    # 抓取 ETF 資料
src/etf_monitor/analytics/premium.py  # 折溢價計算
src/etf_monitor/analytics/data_quality.py  # 時間驗證
src/etf_monitor/storage/database.py   # SQLite 寫入、資料去重
tests/                                # 單元測試
.github/workflows/tests.yml           # GitHub Actions
```

## 本機執行

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pip install pytest
python -m pytest tests/ -v
python scripts/phase1_fetch.py
```

**注意：** 行情腳本目前需要先在 `data/etf_monitor.db` 建立 `etf_prices` 資料表和 `(code, source_time)` 唯一索引；資料庫初始化尚未封裝成一鍵執行指令。執行腳本會存取外部行情資料，測試則使用模擬資料。原始行情可能延遲或缺漏。

## 開發進度

- [x] 四檔 ETF 的基本行情擷取與折溢價計算
- [x] 基礎資料時效檢查
- [x] SQLite 寫入與重複資料防護
- [x] pytest 單元測試與 GitHub Actions
- [ ] 完整交易日曆、報價來源與淨值同步驗證
- [ ] **00878／00919 成分股重疊分析**：本機正在開發，尚未合併至這個 GitHub 版本
- [ ] 動態再平衡與風險規則
- [ ] LLM API／AI Agent：規劃整合資料查詢工具及結構化分析輸出，尚未接入
- [ ] Paper Trading 模擬下單
- [ ] Streamlit 儀表板

LLM 的角色會是**分析輔助**；未來即使加入模型，也由獨立風控規則確認交易條件，不讓模型直接決定真實下單。

## 免責聲明｜以上內容不代表本台立場 😎

本專案是個人的 ETF 投資研究與 Python 軟體開發練習。網站、程式及未來 AI 模型產生的分析，均不構成投資建議或收益保證，也不代表任何投信、券商、交易所或資料提供者的立場。

行情與持股資料可能延遲、缺漏或變動；系統目前不執行真實交易。投資決策與相關風險，仍應由使用者自行評估。

*簡單說：程式負責算數據，投資還是要自己動腦。*
