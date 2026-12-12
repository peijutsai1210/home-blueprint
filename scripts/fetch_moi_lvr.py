#!/usr/bin/env python3
"""
Home Blueprint — Official MOI Real-Price Open Data (內政部實價登錄) Offline Update Module

Purpose:
  Because static browser-based HTML cannot bypass CORS to fetch live government
  ZIP/CSV files directly from plvr.land.moi.gov.tw, this standalone Python CLI
  downloads or processes official MOI A-class (成屋) / B-class (預售屋) CSV files
  and outputs a clean, filtered CSV directly importable into Home Blueprint (Tab 03).

Official Data Portal:
  https://plvr.land.moi.gov.tw/DownloadOpenData

Usage:
  1. Download official CSV (e.g., h_lvr_land_a.csv for Taoyuan City) from MOI Open Data.
  2. Run:
       python3 scripts/fetch_moi_lvr.py --input h_lvr_land_a.csv --district 桃園區 --keyword 正光路 --output taoyuan_comps.csv
  3. Open Home Blueprint -> 03 房價研究 -> 點選「匯入內政部／標準 CSV」選擇 taoyuan_comps.csv。
"""

import argparse
import csv
import datetime as dt
import sys
from pathlib import Path

SQM_TO_PING = 0.3025
SPECIAL_KEYWORDS = (
    "親友", "員工", "共有人", "特殊關係", "增建", "未登記", "急買", "急賣",
    "瑕疵", "毛胚", "法拍", "二親等", "政府機關", "合建"
)


def roc_to_iso_month(raw: str) -> str:
    digits = "".join(ch for ch in (raw or "") if ch.isdigit())
    if len(digits) >= 5:
        year = int(digits[:3]) + 1911
        month = digits[3:5]
        return f"{year:04d}-{month}"
    return dt.date.today().strftime("%Y-%m")


def safe_float(val: str) -> float:
    try:
        return float((val or "").replace(",", "").strip())
    except ValueError:
        return 0.0


def process_moi_csv(input_path: Path, output_path: Path, district: str = "", keyword: str = "", same_comm: str = ""):
    rows_out = []
    skipped = 0

    with input_path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            # Skip MOI second English schema row
            dist = (row.get("鄉鎮市區") or "").strip()
            if dist in ("district", ""):
                continue
            if district and district not in dist:
                continue

            addr = (row.get("土地位置建物門牌") or "").strip()
            if keyword and keyword not in addr:
                continue

            usage = (row.get("主要用途") or "").strip()
            if usage and not any(k in usage for k in ("住", "國民住宅", "集合住宅")):
                skipped += 1
                continue

            total_sqm = safe_float(row.get("建物移轉總面積平方公尺", ""))
            total_ntd = safe_float(row.get("總價元", ""))
            total_ping = round(total_sqm * SQM_TO_PING, 2)
            total_wan = round(total_ntd / 10000.0, 1)

            if total_ping < 8 or total_wan < 150:
                skipped += 1
                continue

            park_sqm = safe_float(row.get("車位移轉總面積平方公尺", ""))
            park_ntd = safe_float(row.get("車位總價元", ""))
            park_ping = round(park_sqm * SQM_TO_PING, 2)
            park_wan = round(park_ntd / 10000.0, 1)

            tx_date = roc_to_iso_month(row.get("交易年月日", ""))
            build_date = roc_to_iso_month(row.get("建築完成年月", ""))
            try:
                age = max(0, int(tx_date[:4]) - int(build_date[:4]))
            except ValueError:
                age = 0

            note = (row.get("備註") or "").strip()
            is_same = "是" if (same_comm and same_comm in addr) else "否"

            rows_out.append({
                "成交年月": tx_date,
                "行政區": dist,
                "社區或門牌": addr,
                "是否同社區": is_same,
                "房屋類型": (row.get("建物型態") or "住宅大樓").strip(),
                "屋齡": age,
                "樓層": (row.get("移轉層次") or "").strip(),
                "總樓層": (row.get("總樓層數") or "").strip(),
                "權狀坪數": total_ping,
                "車位坪數": park_ping,
                "成交總價(萬)": total_wan,
                "車位總價(萬)": park_wan,
                "備註": note,
            })

    fieldnames = [
        "成交年月", "行政區", "社區或門牌", "是否同社區", "房屋類型",
        "屋齡", "樓層", "總樓層", "權狀坪數", "車位坪數", "成交總價(萬)", "車位總價(萬)", "備註"
    ]
    with output_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows_out)

    print(f"Processed {len(rows_out)} residential records -> {output_path} (skipped {skipped} non-residential/invalid rows)")


def main():
    parser = argparse.ArgumentParser(description="Convert official MOI LVR CSV for Home Blueprint import.")
    parser.add_argument("--input", required=True, type=Path, help="Path to official MOI LVR CSV (e.g. h_lvr_land_a.csv)")
    parser.add_argument("--output", required=True, type=Path, help="Output CSV path for Home Blueprint")
    parser.add_argument("--district", default="", help="Optional filter by district (e.g. 桃園區)")
    parser.add_argument("--keyword", default="", help="Optional filter by road/address keyword (e.g. 正光路)")
    parser.add_argument("--same-community", default="", help="Keyword to mark same-community comps")
    args = parser.parse_args()

    if not args.input.exists():
        print(f"Error: Input file not found: {args.input}", file=sys.stderr)
        sys.exit(1)

    process_moi_csv(args.input, args.output, args.district, args.keyword, args.same_community)


if __name__ == "__main__":
    main()
