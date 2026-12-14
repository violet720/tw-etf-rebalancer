
import math


def calculate_premium(price, nav):
    """
    計算 ETF 折溢價率。

    正數：溢價
    負數：折價
    零：平價
    """

    if price is None or nav is None:
        return None

    try:
        price = float(price)
        nav = float(nav)
    except (ValueError, TypeError):
        return None

    if not math.isfinite(price) or not math.isfinite(nav):
        return None

    if price <= 0 or nav <= 0:
        return None

    return (price - nav) / nav * 100
