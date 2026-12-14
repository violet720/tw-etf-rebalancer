import sqlite3
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DB_PATH = PROJECT_ROOT / "data" / "etf_monitor.db"

TAIWAN_TZ = ZoneInfo("Asia/Taipei")


def save_etf_price(
    code,
    market_price,
    estimated_nav,
    premium_pct,
    source_time,
    data_status,
):
    """儲存 ETF 行情，重複資料自動略過。"""

    if source_time is None:
        print(f"略過 {code}：缺少資料時間")
        return False

    collected_at = datetime.now(TAIWAN_TZ).isoformat()

    try:
        DB_PATH.parent.mkdir(parents=True, exist_ok=True)

        with sqlite3.connect(DB_PATH) as conn:
            cursor = conn.execute(
                """
                INSERT INTO etf_prices (
                    code,
                    market_price,
                    estimated_nav,
                    premium_pct,
                    source_time,
                    collected_at,
                    data_status
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(code, source_time) DO NOTHING
                """,
                (
                    code,
                    market_price,
                    estimated_nav,
                    premium_pct,
                    source_time.isoformat(),
                    collected_at,
                    data_status,
                ),
            )

            conn.commit()
            return cursor.rowcount == 1

    except sqlite3.Error as error:
        print(f"資料庫寫入失敗：{error}")
        return False
