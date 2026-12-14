
from datetime import datetime
from zoneinfo import ZoneInfo

TAIWAN_TZ = ZoneInfo("Asia/Taipei")

MAX_DATA_AGE = 600  # 10 分鐘


def check_data_time(etf):
    """檢查 ETF 資料是否過期。"""

    date_text = str(etf.get("i", "")).strip()
    time_text = str(etf.get("j", "")).strip()

    try:
        source_time = datetime.strptime(
            f"{date_text} {time_text}",
            "%Y%m%d %H:%M:%S"
        ).replace(tzinfo=TAIWAN_TZ)

    except ValueError:
        return False, None, "無法解析資料時間"

    now = datetime.now(TAIWAN_TZ)
    age = (now - source_time).total_seconds()

    if age < -60:
        return False, source_time, "資料時間異常"

    if age > MAX_DATA_AGE:
        return False, source_time, "資料已過期"

    # 台股一般交易時段（尚未納入國定休市日）
    if now.weekday() >= 5:
        return False, source_time, "非一般交易日"

    if not (
        (9 <= now.hour < 13)
        or (now.hour == 13 and now.minute <= 30)
    ):
        return False, source_time, "非一般交易時段"

    return True, source_time, "資料時間有效"
