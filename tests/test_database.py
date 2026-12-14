
import sys
import sqlite3
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from unittest.mock import patch

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from etf_monitor.storage import database


def test_duplicate_etf_data(tmp_path):
    """同一檔 ETF、同一行情時間不能重複儲存。"""

    test_db = tmp_path / "test_etf.db"

    # 使用獨立的測試資料庫
    with sqlite3.connect(test_db) as conn:
        conn.execute("""
            CREATE TABLE etf_prices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT NOT NULL,
                market_price REAL NOT NULL,
                estimated_nav REAL NOT NULL,
                premium_pct REAL NOT NULL,
                source_time TEXT NOT NULL,
                collected_at TEXT NOT NULL,
                data_status TEXT NOT NULL,
                UNIQUE(code, source_time)
            )
        """)

    source_time = datetime(
        2026, 12, 15, 10, 0,
        tzinfo=ZoneInfo("Asia/Taipei")
    )

    data = {
        "code": "0050",
        "market_price": 87.05,
        "estimated_nav": 86.97,
        "premium_pct": 0.092,
        "source_time": source_time,
        "data_status": "資料時間有效",
    }

    # 暫時改用測試資料庫，不碰正式資料
    with patch.object(database, "DB_PATH", test_db):
        first = database.save_etf_price(**data)
        second = database.save_etf_price(**data)

    with sqlite3.connect(test_db) as conn:
        count = conn.execute(
            "SELECT COUNT(*) FROM etf_prices"
        ).fetchone()[0]

    assert first is True
    assert second is False
    assert count == 1
