
import time
import httpx

# 證交所 ETF 公開資料來源
ETF_URL = "https://mis.twse.com.tw/stock/data/all_etf.txt"

HEADERS = {
    "User-Agent": "Mozilla/5.0",
    "Accept": "application/json, text/plain, */*",
    "Referer": "https://mis.twse.com.tw/",
}


def fetch_etf_data():
    """取得 ETF 原始 JSON 資料。"""

    for attempt in range(3):
        try:
            with httpx.Client(
                headers=HEADERS,
                timeout=15.0,
                follow_redirects=True,
            ) as client:

                response = client.get(ETF_URL)
                response.raise_for_status()

                data = response.json()

                if not isinstance(data, dict):
                    raise ValueError("回傳資料不是 JSON 物件")

                if not isinstance(data.get("a1"), list):
                    raise ValueError("找不到 ETF 資料清單 a1")

                return data

        except (httpx.HTTPError, ValueError) as error:
            print(f"第 {attempt + 1} 次抓取失敗：{error}")

            if attempt < 2:
                time.sleep(5 * (attempt + 1))

    return None
