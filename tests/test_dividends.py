import pytest
from etf_monitor.collectors.dividends import parse_distributions, roc_date


def table(*rows):
    return "<table>" + "".join("<tr>" + "".join(f"<td>{v}</td>" for v in row) + "</tr>" for row in rows) + "</table>"


def sample(amount="0.5", payment="116年01月19日"):
    return ["0050", "測試資料", "115年12月23日", "115年12月29日", payment, amount]


def test_payment_year_not_ex_year():
    row = parse_distributions(table(sample()))[0]
    assert row["ex_date"] == "2026-12-23"
    assert row["payment_date"] == "2027-01-19"
    assert row["amount_per_share"] == "0.5"


def test_missing_and_invalid_data():
    assert parse_distributions(table(sample(""), sample("NaN"), sample(payment=""), sample(payment="115年12月01日"))) == []


def test_duplicate_and_conflict():
    assert len(parse_distributions(table(sample(), sample()))) == 1
    with pytest.raises(ValueError):
        parse_distributions(table(sample(), sample("0.6")))


def test_invalid_date():
    with pytest.raises(ValueError):
        roc_date("115年02月30日")
