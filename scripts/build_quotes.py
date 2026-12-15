"""Build a dated public quote snapshot for the static planner."""
import json
import math
import sys
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from etf_monitor.collectors.twse import ETF_URL, fetch_etf_data

TARGETS = {"0050", "00878", "00919", "00937B"}
TZ = ZoneInfo("Asia/Taipei")


def build_snapshot(raw, now):
    quotes = {}
    if not isinstance(raw, dict):
        return quotes
    for group in raw.get("a1", []):
        if not isinstance(group, dict):
            continue
        for row in group.get("msgArray", []):
            if not isinstance(row, dict):
                continue
            code = str(row.get("a", "")).strip()
            if code not in TARGETS:
                continue
            try:
                price = float(str(row["e"]).replace(",", ""))
                stamp = datetime.strptime(
                    f"{row['i']} {row['j']}", "%Y%m%d %H:%M:%S"
                ).replace(tzinfo=TZ)
            except (KeyError, TypeError, ValueError):
                continue
            if not math.isfinite(price) or price <= 0:
                continue
            if stamp > now + timedelta(minutes=1) or now - stamp > timedelta(days=7):
                continue
            if code in quotes and quotes[code]["source_time"] >= stamp.isoformat():
                continue
            quotes[code] = {"price": price, "source_time": stamp.isoformat()}
    return quotes


def main():
    now = datetime.now(TZ)
    quotes = build_snapshot(fetch_etf_data(), now)
    snapshot = {
        "source": ETF_URL,
        "generated_at": now.isoformat(),
        "quotes": quotes,
        "status": "ok" if len(quotes) == len(TARGETS) else "partial" if quotes else "unavailable",
    }
    destination = ROOT / "docs" / "quotes.json"
    destination.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Snapshot: {snapshot['status']}, {len(quotes)}/{len(TARGETS)} quotes")


if __name__ == "__main__":
    main()
