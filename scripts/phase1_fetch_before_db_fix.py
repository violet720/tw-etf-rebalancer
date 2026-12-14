
import sys
from pathlib import Path

# 將 src 加入 Python 模組搜尋路徑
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
    print("AI 台股 ETF 折溢價監控系統")
    print("=" * 45)

    data = fetch_etf_data()

    if data is None:
        print("資料抓取失敗")
        return

    found = set()

    for group in data["a1"]:
        for etf in group.get("msgArray", []):
            code = str(etf.get("a", "")).strip()

            if code not in TARGET_ETFS:
                continue

            found.add(code)

            print("\nETF：", code, TARGET_ETFS[code])

            try:
                price = float(str(etf["e"]).replace(",", ""))
                nav = float(str(etf["f"]).replace(",", ""))

                if price <= 0 or nav <= 0:
                    print("價格或淨值無效")
                    continue

                premium = calculate_premium(price, nav)

                print(f"市場價格：{price:.4f}")
                print(f"估計淨值：{nav:.4f}")
                                if premium is not None:
                    print(f"折溢價率：{premium:+.3f}%")
                else:
                    print("折溢價率：無法計算")
                # 此版本尚未驗證報價時間
                
            # 驗證 ETF 資料的日期與時間
            is_fresh, source_time, status = check_data_time(etf)

            if source_time is not None:
                print(
                    "資料時間：",
                    source_time.strftime("%Y-%m-%d %H:%M:%S")
                )

            print("資料狀態：", status)
            from etf_monitor.storage.database import save_etf_price

            if not is_fresh:
                print("⚠️ 資料不可用於即時交易警示")
            elif premium is not None and premium > 1.0:
                print("⚠️ 溢價超過 1%")
            else:
                print("✅ 未觸發溢價警示")


            except (ValueError, TypeError, KeyError):
                print("價格或淨值資料缺失")

    print("\n" + "=" * 45)
    print(f"成功找到 {len(found)}/4 檔 ETF")
    print("目前不執行任何交易")


if __name__ == "__main__":
    main()
