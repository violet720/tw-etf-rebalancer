
import sys
from pathlib import Path

# 讓測試程式能找到 src 裡面的模組
PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from etf_monitor.analytics.premium import calculate_premium
from etf_monitor.analytics.data_quality import check_data_time


def test_premium():
    """測試 ETF 溢價計算。"""
    result = calculate_premium(105, 100)
    assert result == 5.0


def test_discount():
    """測試 ETF 折價計算。"""
    result = calculate_premium(95, 100)
    assert result == -5.0


def test_fair_value():
    """測試 ETF 平價。"""
    result = calculate_premium(100, 100)
    assert result == 0.0


def test_invalid_nav():
    """淨值為零時，不應進行除法運算。"""
    result = calculate_premium(100, 0)
    assert result is None


def test_missing_data():
    """缺少價格或淨值時，不應產生錯誤結果。"""
    assert calculate_premium(None, 100) is None
    assert calculate_premium(100, None) is None


def test_infinite_value():
    """無限大不是有效金融資料。"""
    assert calculate_premium(float("inf"), 100) is None
