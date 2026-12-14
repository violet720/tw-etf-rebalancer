import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from etf_monitor.collectors.twse import fetch_etf_data
from etf_monitor.analytics.premium import calculate_premium
from etf_monitor.analytics.data_quality import check_data_time
from etf_monitor.storage.database import save_etf_price


TARGET_ETFS = {
    "0050": "元大台灣50",
    "00878": "國泰永續高股息",
    "00919": "群益台灣精選高息",
    "00937B": "群益ESG投等債20+",
}


def main():
    print("=" * 45)
    print("AI 台股 ETF 折溢價監控系統")
    print("=" * 45)

    data = fetch_etf_data()

    if data is None:
        print("ETF 資料抓取失敗")
        return

    found = set()
    saved_count = 0

    for group in data["a1"]:
        if not isinstance(group, dict):
            continue

        for etf in group.get("msgArray", []):
            if not isinstance(etf, dict):
                continue

            code = str(etf.get("a", "")).strip()

            if code not in TARGET_ETFS:
                continue

            if code in found:
                continue

            found.add(code)

            print("\n" + "-" * 45)
            print(f"ETF：{code} {TARGET_ETFS[code]}")

            try:
                price = float(
                    str(etf["e"]).replace(",", "")
                )
                nav = float(
                    str(etf["f"]).replace(",", "")
                )
            except (ValueError, TypeError, KeyError):
                print("價格或淨值資料缺失")
                continue

            premium = calculate_premium(price, nav)

            if premium is None:
                print("價格或淨值無效")
                continue

            print(f"市場價格：{price:.4f}")
            print(f"估計淨值：{nav:.4f}")
            print(f"折溢價率：{premium:+.3f}%")

            # 資料時間驗證
            is_fresh, source_time, status = check_data_time(etf)

            if source_time is not None:
                print(
                    "資料時間：",
                    source_time.strftime("%Y-%m-%d %H:%M:%S")
                )

            print(f"資料狀態：{status}")

            # 寫入 SQLite
            saved = save_etf_price(
                code=code,
                market_price=price,
                estimated_nav=nav,
                premium_pct=premium,
                source_time=source_time,
                data_status=status,
            )

            if saved:
                saved_count += 1
                print("SQLite：寫入成功")
            else:
                print("SQLite：寫入失敗或已略過")

            # 只有通過時間驗證才允許發出警示
            if not is_fresh:
                print("警示：資料非即時，不觸發交易警示")
            elif premium > 1.0:
                print("警示：ETF 溢價超過 1%")
            else:
                print("警示：未超過門檻")

    print("\n" + "=" * 45)
    print(f"成功找到 {len(found)}/4 檔 ETF")
    print(f"SQLite 成功寫入：{saved_count} 筆")
    print("目前不執行任何交易")
    print("=" * 45)


if __name__ == "__main__":
    main()
