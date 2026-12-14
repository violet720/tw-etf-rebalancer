
import sys
from pathlib import Path
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from unittest.mock import patch

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from etf_monitor.analytics.data_quality import check_data_time

TW_TZ = ZoneInfo("Asia/Taipei")


def make_etf(timestamp):
    return {
        "i": timestamp.strftime("%Y%m%d"),
        "j": timestamp.strftime("%H:%M:%S"),
    }


def test_fresh_data():
    """交易時段內，近期資料應通過驗證。"""
    now = datetime(2026, 12, 15, 10, 0, tzinfo=TW_TZ)
    etf = make_etf(now - timedelta(minutes=2))

    with patch(
        "etf_monitor.analytics.data_quality.datetime"
    ) as mock_datetime:
        mock_datetime.now.return_value = now
        mock_datetime.strptime.side_effect = datetime.strptime

        is_fresh, _, status = check_data_time(etf)

    assert is_fresh is True
    assert status == "資料時間有效"


def test_stale_data():
    """超過 10 分鐘的資料不可用於即時警示。"""
    now = datetime(2026, 12, 15, 10, 0, tzinfo=TW_TZ)
    etf = make_etf(now - timedelta(minutes=30))

    with patch(
        "etf_monitor.analytics.data_quality.datetime"
    ) as mock_datetime:
        mock_datetime.now.return_value = now
        mock_datetime.strptime.side_effect = datetime.strptime

        is_fresh, _, status = check_data_time(etf)

    assert is_fresh is False
    assert status == "資料已過期"


def test_invalid_timestamp():
    """錯誤的日期格式應被拒絕。"""
    etf = {"i": "invalid", "j": "invalid"}

    is_fresh, source_time, status = check_data_time(etf)

    assert is_fresh is False
    assert source_time is None
    assert status == "無法解析資料時間"
