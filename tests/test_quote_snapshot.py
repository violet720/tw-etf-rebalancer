from datetime import datetime
from zoneinfo import ZoneInfo
from scripts.build_quotes import build_snapshot

NOW = datetime(2026, 12, 15, 16, tzinfo=ZoneInfo("Asia/Taipei"))

def row(code="0050", price="85.2", date="20261215", time="13:30:00"):
    return {"a": code, "e": price, "i": date, "j": time}

def raw(*rows):
    return {"a1": [{"msgArray": list(rows)}]}

def test_valid_dated_quote():
    assert build_snapshot(raw(row()), NOW)["0050"]["price"] == 85.2

def test_reject_invalid_prices_and_unknown_code():
    assert build_snapshot(raw(row(price="NaN"), row(price="0"), row(code="9999")), NOW) == {}

def test_reject_future_and_old_quotes():
    assert build_snapshot(raw(row(time="17:00:00"), row(date="20261201")), NOW) == {}

def test_newest_duplicate_wins():
    assert build_snapshot(raw(row(price="86"), row(price="85", time="13:00:00")), NOW)["0050"]["price"] == 86

def test_unavailable():
    assert build_snapshot(None, NOW) == {}
