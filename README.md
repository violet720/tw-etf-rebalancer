# 台股 ETF 折溢價監控與動態再平衡研究

**Taiwan ETF Monitor & Rebalancer**

用 Python 擷取台股 ETF 行情、計算折溢價、驗證資料時間，再把結果存進 SQLite。目前完成第一階段監控系統，後續會加入 ETF 成分股重疊分析、資產再平衡與 LLM 輔助分析。

> 目前只做資料監控與研究，不自動下單。

![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![pytest](https://img.shields.io/badge/pytest-0A9EDC?logo=pytest&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?logo=githubactions&logoColor=white)

## 資料爬蟲與處理流程

專案先從 **Python 網路爬蟲（Web Scraping / API Data Collection）** 做起。現有程式使用 `httpx` 呼叫 TWSE MIS 公開的 JSON 資料介面，解析 ETF 代號、市價、估計淨值及報價時間，再進行折溢價計算、時效檢查與 SQLite 儲存。這裡屬於**從網站提供的資料端點擷取 JSON**，不是解析網頁 HTML 表格。

```text
TWSE MIS JSON → Python / httpx → 欄位解析與驗證 → 折溢價計算 → SQLite
```

**配息資料爬蟲是下一階段：** 規劃從交易所與投信公開資訊收集每股配息、除息日、**股息發放日**、公告日期與資料來源，完成日期驗證與去重後，才能自動帶進月曆。目前網站的配息金額仍由使用者手動輸入，並未自動取得官方配息資料。

## 配息現金流規劃網頁（第一版）

`docs/index.html` 已提供**可操作的靜態網頁**，支援：

- 輸入股票／ETF 代號、股數、每股預估配息及**股息發放月份**。
- **預設投入本金 NT$100,000（可修改）**，計算預估年度股息占本金比例；本金不會自動換算成股數。
- 彙整一年 12 個月的預估入帳金額、涵蓋月份與月平均金額。
- 新增、刪除紀錄；資料保存在使用者自己的瀏覽器（localStorage）。
- 載入**明確標示為虛構**的示範資料。

目前配息資訊由使用者手動填入，**沒有即時配息爬蟲、官方配息預測或自動下單**。GitHub Pages 部署工作流程位於 `.github/workflows/deploy-pages.yml`；要公開網站，須先到儲存庫 Settings → Pages 將 Source 設為 **GitHub Actions**。

## 要解決的問題

因自己有投資ETF的習慣，想把平常需要查的資訊整理成一套可以重複執行的工具：

- **折溢價要自己查：** 不同 ETF 的市價與估計淨值分散在行情頁面，很難一次比較。
- **行情不一定是最新的：** 如果沒有檢查日期與時間，可能把舊報價當成即時資訊。
- **持股可能重複：** 同時持有多檔高股息 ETF，不代表成分股完全分散。
- **資料需要留紀錄：** 希望不只是看一次數字，而是能持續蒐集、驗證並保存。

因此先從 Python 網路資料擷取開始，把行情取得、折溢價計算、時間檢查和資料庫寫入拆成獨立模組。後續再把成分股與資產配置分析接上來。

## 追蹤標的

| ETF | 類型 | 規劃配置 |
| --- | --- | ---: |
| 0050 元大台灣50 | 台股市值型 | 40% |
| 00878 國泰永續高股息 | 台股高股息 | 20% |
| 00919 群益台灣精選高息 | 台股高股息 | 20% |
| 00937B 群益ESG投等債20+ | 債券 ETF（TPEx 上櫃） | 20% |

配置比例是未來再平衡模組的研究參數，**目前不會依照這些比例執行交易**。

## 已完成功能

- **ETF 行情擷取：** 使用 `httpx` 讀取 TWSE MIS 的 ETF JSON 資料，篩選四檔追蹤標的，包含在彙整資料中出現的上櫃 ETF。
- **折溢價計算：** 根據市價與估計淨值計算折溢價率，無效資料不參與計算。
- **資料時效檢查：** 檢查來源日期／時間、是否超過 10 分鐘，以及是否處於一般台股交易時段。
- **警示規則：** 通過基本時間檢查後，若溢價率超過 1%，在終端機印出警示；**不會執行買賣**。
- **SQLite 歷史紀錄：** 保存價格、估計淨值、折溢價、來源時間與資料狀態，避免相同 ETF、相同來源時間重複寫入。
- **統計分析基礎：** 新增每日簡單報酬率及皮爾森相關係數計算函式，含輸入檢查；目前尚未串接歷史收盤價與共同交易日對齊。
- **單元測試與 CI：** 使用 `pytest` 測試計算、時間驗證和資料庫去重，並以 GitHub Actions 自動執行測試。

## 系統流程

```mermaid
flowchart LR
    A["TWSE MIS<br/>ETF JSON"] --> B["Python / httpx<br/>取得與篩選行情"]
    B --> C["折溢價計算"]
    C --> D["資料時間驗證"]
    D --> E["SQLite<br/>歷史紀錄"]
    D --> F["終端機警示<br/>僅提示，不下單"]
```

目前透過本機指令執行；**GitHub Actions 用於測試，不是每日行情自動更新排程**。

## 技術與專案結構

| 項目 | 使用技術 |
| --- | --- |
| 語言 | Python |
| 資料擷取 | HTTP JSON API、httpx |
| 分析邏輯 | Python 自訂函式 |
| 儲存 | SQLite（sqlite3） |
| 測試 | pytest |
| 版本控制／CI | Git、GitHub Actions |

```text
scripts/
  phase1_fetch.py                    # 行情監控入口
src/etf_monitor/
  collectors/twse.py                 # TWSE MIS 資料擷取
  analytics/premium.py               # 折溢價計算
  analytics/data_quality.py          # 日期與時效檢查
  analytics/correlation.py           # 日報酬率、皮爾森相關係數
  storage/database.py                # SQLite 寫入及去重
tests/                                # 單元測試
.github/workflows/tests.yml           # 自動化測試
```

## 執行方式

建立 Python 虛擬環境並安裝套件：

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pip install pytest
```

執行測試：

```bash
python -m pytest tests/ -v
```

執行行情監控：

```bash
python scripts/phase1_fetch.py
```

**目前限制：** 執行行情腳本前，需要先建立 `data/etf_monitor.db` 中的 `etf_prices` 資料表及 `(code, source_time)` 唯一索引；初始化尚未整理成一鍵安裝流程。

## 開發進度

- [x] 四檔 ETF 基本行情擷取
- [x] 折溢價計算與基本溢價提示
- [x] 資料時效檢查
- [x] SQLite 儲存與去重
- [x] pytest 與 GitHub Actions CI
- [x] 日報酬率與皮爾森相關係數計算函式及單元測試
- [x] 配息現金流網頁原型（手動輸入／月曆／試算）
- [ ] 官方配息紀錄／實際發放日擷取及每月現金流分析
- [ ] 歷史價格擷取、共同交易日對齊及 ETF 相關性報告
- [ ] **成分股重疊分析：** 本機已開發計算函式，正在整理投信持股資料來源；尚未合併到此 GitHub 版本
- [ ] 自動抓取 00878／00919 成分股及權重，建立日期與來源驗證
- [ ] 動態再平衡與風險規則
- [ ] LLM API／AI Agent：以工具呼叫讀取分析結果、輸出結構化摘要，尚未實作
- [ ] Paper Trading（模擬交易）
- [ ] Streamlit 互動式儀表板

## 已知限制

- TWSE MIS 介面可能調整，資料也可能延遲或缺漏；目前沒有獨立 TPEx 備援來源。
- 時效驗證使用一般週一至週五交易時段，尚未整合台股國定休市日曆，也尚未完整驗證市價與估計淨值的時間同步性。
- 尚未實作歷史回測、交易成本計算、正式再平衡策略或實際下單功能。
- LLM 仍在規劃階段，**目前沒有接入模型，也沒有 AI 自動投資決策**。

## 免責聲明

本工具僅供個人 ETF 資料研究與監控，不構成投資建議。實際投資風險由使用者自行承擔。
