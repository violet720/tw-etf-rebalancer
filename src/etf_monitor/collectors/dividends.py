"""Parse published TWSE ETF distribution rows without inferring payment dates."""
import re
from datetime import date
from decimal import Decimal, InvalidOperation

from bs4 import BeautifulSoup

SOURCE = "https://www.twse.com.tw/zh/ETFortune/dividendList"
TARGETS = {"0050", "00878", "00919", "00937B"}


def roc_date(value):
    match = re.fullmatch(r"(\d{2,3})年(\d{1,2})月(\d{1,2})日", value.strip())
    if not match:
        raise ValueError("Invalid ROC date")
    year, month, day = map(int, match.groups())
    return date(year + 1911, month, day)


def parse_distributions(html):
    """Only accept explicit dates and numeric amounts; omit incomplete announcements."""
    soup = BeautifulSoup(html, "html.parser")
    records = {}
    for table in soup.find_all("table"):
        for tr in table.find_all("tr"):
            cells = [td.get_text(" ", strip=True) for td in tr.find_all("td", recursive=False)]
            if len(cells) < 6 or cells[0] not in TARGETS:
                continue
            code, name, ex, record, payment, amount = cells[:6]
            try:
                ex, record, payment = map(roc_date, (ex, record, payment))
                amount = Decimal(amount.replace(",", ""))
                if not amount.is_finite() or amount <= 0 or not ex <= record <= payment:
                    continue
            except (ValueError, InvalidOperation):
                continue
            key = (code, ex.isoformat(), payment.isoformat())
            item = {"code": code, "name": name, "ex_date": ex.isoformat(),
                    "record_date": record.isoformat(), "payment_date": payment.isoformat(),
                    "amount_per_share": str(amount), "source": SOURCE}
            if key in records and records[key] != item:
                raise ValueError(f"Conflicting distribution records: {key}")
            records[key] = item
    return sorted(records.values(), key=lambda r: (r["code"], r["payment_date"]))
