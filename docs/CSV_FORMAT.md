# Monitry CSV & Backup Format Guide

Monitry supports importing **both** its native CSV format and direct **MyMoney (`com.raha.app.mymoney.free`)** exports without manual conversion, plus a standalone Python CLI converter in `scripts/convert_mymoney_csv.py`.

---

## 1. Monitry Standard CSV Format

Header row:
```csv
date,time,type,category,note,amount,account,to_account
```

### Column Specification

| Column | Required | Format / Allowed Values | Example |
|---|---|---|---|
| `date` | Yes | `YYYY-MM-DD` (also accepts `DD/MM/YYYY` or `MMM DD, YYYY`) | `2026-12-16` |
| `time` | No | 24-hour `HH:MM` (optional, blank allowed) | `15:19` |
| `type` | Yes | `expense`, `income`, or `transfer` (also accepts `e`, `i`, `t`) | `expense` |
| `category` | Yes* | Category name (`Transfer` or blank for transfers) | `Food` |
| `note` | No | Free text note (quoted if containing commas/newlines) | `"Lunch with team"` |
| `amount` | Yes | Positive number (decimal allowed, no sign needed) | `240.50` |
| `account` | Yes | Source account name (`Cash`, `SBI`, `Savings`, etc.) | `SBI` |
| `to_account` | Transfers only | Destination account name (blank for expense/income) | `Savings` |

### Minimal Valid Example
```csv
date,time,type,category,note,amount,account,to_account
2026-12-16,13:15,expense,Food,"Lunch",180,Cash,
2026-12-15,10:00,income,Salary,"Monthly salary",65000,SBI,
2026-12-13,16:35,transfer,Transfer,"ATM withdrawal",500,SBI,Cash
```

---

## 2. Direct MyMoney (`export_*.csv`) Support

Monitry also reads your MyMoney CSV directly (`Settings → Import, export & backup → Import CSV`):

| MyMoney Column | Monitry Mapping |
|---|---|
| `TIME` (`"Jan 30, 2026 3:19 PM"`) | `date = "2026-01-30"`, `time = "15:19"` |
| `TYPE` (`"(-) Expense"`, `"(+) Income"`, `"(*) Transfer"`) | `expense`, `income`, `transfer` |
| `AMOUNT` (`"20000.00"`) | `amount = 20000` |
| `CATEGORY` (`"Food"`, `"  -  "` on transfers) | `category = "Food"` (or `"Transfer"`) |
| `ACCOUNT` (`"SBI"`, `"SBI->Savings"`) | `account = "SBI"`, `to_account = "Savings"` |
| `NOTES ` | `note` (whitespace trimmed) |

---

## 3. Optional CLI Converter

If you prefer converting a MyMoney CSV into Monitry CSV from your terminal:

```bash
python3 scripts/convert_mymoney_csv.py export_16_12_26_1117.csv monitry_ready.csv
```
