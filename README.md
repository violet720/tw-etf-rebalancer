
# AI 台股 ETF 動態再平衡與折溢價監控系統

AI-Powered Taiwan ETF Monitoring & Rebalancing System

A Python-based FinTech project focused on Taiwan ETF market data collection, premium/discount analysis, data validation, and quantitative portfolio management.

## Project Overview

本專案以台灣 ETF 為研究對象，建立具備資料擷取、品質驗證、歷史儲存及自動化測試的金融資料分析系統。

專案採用模組化架構，逐步導入資產配置、AI 決策輔助與模擬交易功能。

目前以資料可靠性及工程品質為主要開發目標，不涉及真實交易。

## Target ETFs

| Symbol | ETF | Market | Target Weight |
|--------|-----|--------|---------------|
| 0050 | 元大台灣50 | TWSE | 40% |
| 00878 | 國泰永續高股息 | TWSE | 20% |
| 00919 | 群益台灣精選高息 | TWSE | 20% |
| 00937B | 群益ESG投等債20+ | TPEx | 20% |

Target weights are configuration goals, not implemented trading recommendations.

## Features

### Implemented

- ETF market data collection through TWSE MIS
- Premium/discount calculation
- Market data timestamp validation
- SQLite historical data storage
- Duplicate data prevention
- Python unit testing
- GitHub Actions CI configuration

### Planned

- ETF holdings overlap analysis
- Dynamic portfolio rebalancing
- Macroeconomic indicator integration
- LLM-assisted financial analysis
- Paper trading engine
- Streamlit dashboard
- Portfolio risk management

## Tech Stack

- Python
- httpx
- SQLite
- pytest
- GitHub Actions

Planned integrations:

- OpenAI / Gemini
- yfinance
- Streamlit
- Shioaji paper trading interface

## Project Structure

```text
ai-tw-etf-rebalancer/
├── scripts/
│   └── phase1_fetch.py
├── src/
│   └── etf_monitor/
│       ├── collectors/
│       │   └── twse.py
│       ├── analytics/
│       │   ├── premium.py
│       │   └── data_quality.py
│       └── storage/
│           └── database.py
├── tests/
│   ├── test_premium.py
│   ├── test_data_quality.py
│   └── test_database.py
├── .github/
│   └── workflows/
│       └── tests.yml
├── requirements.txt
└── README.md
```

## Installation

Clone the repository:

```bash
git clone <YOUR_REPOSITORY_URL>
cd ai-tw-etf-rebalancer
```

Create a virtual environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
pip install pytest
```

## Usage

Run the ETF monitor:

```bash
python scripts/phase1_fetch.py
```

The program retrieves ETF market data, calculates premium/discount percentages, validates timestamps, and stores valid numeric observations in SQLite.

Initialize the database schema before the first run.

## Testing

Run all unit tests:

```bash
python -m pytest tests/ -v
```

Current test coverage includes:

- Premium calculation
- Discount calculation
- Invalid market data
- Timestamp validation
- SQLite duplicate prevention

## Premium / Discount Formula

Premium (%) = (Market Price - Estimated NAV) / Estimated NAV × 100

Positive values indicate a premium.

Negative values indicate a discount.

Data quality checks are required before generating alerts.

## Data Sources

- Taiwan Stock Exchange (TWSE MIS)
- Taiwan ETF market disclosure data

The TWSE MIS endpoint currently provides records covering both TWSE-listed and TPEx-listed ETFs.

The project does not yet implement an independent TPEx fallback collector.

## Engineering Principles

1. Modular architecture
2. Data quality validation
3. Separation of analysis and execution
4. Reproducible testing
5. Risk-aware system design
6. Traceable financial data

## Development Roadmap

- [x] Phase 1: ETF data collection
- [x] Premium/discount calculation
- [x] Basic timestamp validation
- [x] SQLite integration
- [x] Duplicate prevention
- [x] Unit tests
- [ ] Production-grade data validation
- [ ] ETF holdings overlap analysis
- [ ] Portfolio rebalancing engine
- [ ] LLM decision support
- [ ] Paper trading
- [ ] Interactive dashboard

## Disclaimer

This project is intended for educational, research, and software engineering portfolio purposes.

It does not provide personalized investment advice or execute real financial transactions.

Market data may be delayed, incomplete, or unavailable.
