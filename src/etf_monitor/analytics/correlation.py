"""ETF 日報酬率與皮爾森相關係數（純 Python，不需額外依賴）。"""

from math import isfinite, sqrt


def daily_returns(prices):
    """由舊到新的價格序列，計算各期簡單報酬率。"""
    values = [float(p) for p in prices]
    if len(values) < 2:
        raise ValueError("至少需要兩筆價格")
    if any(not isfinite(p) or p <= 0 for p in values):
        raise ValueError("價格必須是大於 0 的有限數字")
    return [values[i] / values[i - 1] - 1 for i in range(1, len(values))]


def pearson_correlation(returns_a, returns_b):
    """比較已按相同日期對齊的兩個報酬率序列。"""
    a = [float(x) for x in returns_a]
    b = [float(x) for x in returns_b]
    if len(a) != len(b) or len(a) < 2:
        raise ValueError("兩組資料長度必須相同，且各至少兩筆")
    if any(not isfinite(x) for x in a + b):
        raise ValueError("報酬率必須是有限數字")

    mean_a = sum(a) / len(a)
    mean_b = sum(b) / len(b)
    centered_a = [x - mean_a for x in a]
    centered_b = [x - mean_b for x in b]
    numerator = sum(x * y for x, y in zip(centered_a, centered_b))
    denominator = sqrt(sum(x * x for x in centered_a) * sum(y * y for y in centered_b))
    if denominator == 0:
        raise ValueError("至少一組報酬率沒有波動，無法計算相關係數")
    return max(-1.0, min(1.0, numerator / denominator))
