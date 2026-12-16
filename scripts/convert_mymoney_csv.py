#!/usr/bin/env python3
"""Convert MyMoney (com.raha.app.mymoney.free) CSV exports to TallyMint standard CSV."""

import csv
import sys
from datetime import datetime


def parse_mymoney_time(raw: str) -> tuple[str, str]:
    s = raw.strip()
    for fmt in ("%b %d, %Y %I:%M %p", "%B %d, %Y %I:%M %p", "%b %d, %Y"):
        try:
            dt = datetime.strptime(s, fmt)
            tm = dt.strftime("%H:%M") if "%I" in fmt else ""
            return dt.strftime("%Y-%m-%d"), tm
        except ValueError:
            continue
    raise ValueError(f"Unrecognized TIME value: {raw!r}")


def map_type(raw: str) -> str:
    low = raw.strip().lower()
    if "income" in low or "(+)" in low:
        return "income"
    if "transfer" in low or "(*)" in low:
        return "transfer"
    return "expense"


def convert(input_path: str, output_path: str) -> tuple[int, int]:
    rows_out = []
    skipped = 0

    with open(input_path, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if not reader.fieldnames:
            raise ValueError("Empty CSV file")
        col_map = {name.strip().lower(): name for name in reader.fieldnames}

        for row in reader:
            norm = {k: (row[orig] or "").strip() for k, orig in col_map.items()}
            try:
                date_str, time_str = parse_mymoney_time(norm.get("time", ""))
                amt = abs(float(norm.get("amount", "0").replace(",", "")))
                if amt <= 0:
                    skipped += 1
                    continue
            except ValueError:
                skipped += 1
                continue

            tx_type = map_type(norm.get("type", ""))
            cat = norm.get("category", "").strip()
            if cat in ("-", "–", ""):
                cat = "Transfer" if tx_type == "transfer" else "Other"
            elif tx_type == "transfer":
                cat = "Transfer"

            acc = norm.get("account", "Cash")
            to_acc = ""
            if tx_type == "transfer" and "->" in acc:
                left, right = acc.split("->", 1)
                acc = left.strip() or "Cash"
                to_acc = right.strip()

            note = " ".join(norm.get("notes", norm.get("note", "")).split())
            rows_out.append([date_str, time_str, tx_type, cat, note, f"{amt:g}", acc, to_acc])

    with open(output_path, "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["date", "time", "type", "category", "note", "amount", "account", "to_account"])
        writer.writerows(rows_out)

    return len(rows_out), skipped


def main() -> int:
    if len(sys.argv) != 3:
        print("Usage: python3 scripts/convert_mymoney_csv.py <input.csv> <output.csv>", file=sys.stderr)
        return 1
    converted, skipped = convert(sys.argv[1], sys.argv[2])
    print(f"Converted {converted} rows (skipped {skipped}) -> {sys.argv[2]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
