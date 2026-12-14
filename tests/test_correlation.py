import pytest
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from etf_monitor.analytics.correlation import daily_returns, pearson_correlation


def test_daily_returns():
    assert daily_returns([100, 110, 99]) == pytest.approx([0.1, -0.1])


def test_same_direction():
    assert pearson_correlation([1, 2, 3], [2, 4, 6]) == pytest.approx(1.0)


def test_opposite_direction():
    assert pearson_correlation([1, 2, 3], [6, 4, 2]) == pytest.approx(-1.0)


def test_invalid_prices():
    with pytest.raises(ValueError):
        daily_returns([100, 0, 90])


def test_constant_returns():
    with pytest.raises(ValueError):
        pearson_correlation([1, 1, 1], [1, 2, 3])


def test_unequal_lengths():
    with pytest.raises(ValueError):
        pearson_correlation([1, 2], [1, 2, 3])
