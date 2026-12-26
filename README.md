# Monitry

An offline-first personal expense tracker for **Web / PWA** and **Android (Capacitor)** — built with plain HTML, CSS, and vanilla JavaScript, with all data stored locally on your device.

- **Version:** `3.5.0` (`package.json`) · **Service Worker Cache:** `monitry-v3.9.10`
- **Currencies:** `₹` INR, `$` USD, `€` EUR
- **Storage:** 100% local (`localStorage` — no backend, no account signup, no analytics)

---

## Features

### Home & Interactive Money Pot
- Opens on **Day (Today)** by default, with smooth period navigation (`Day`, `Week`, `Month`, `Year`, `All`, `Custom`) and a clickable month/year picker.
- **Interactive Coin-Filled Money Pot**: Shows balance, period net, and a compact Spent/Income glance strip (tap either stat to filter) when collapsed. Tap the pot to expand live stats (savings-rate gauge, Deposited / Withdrawn / Net flow, inflow vs. outflow bar, daily average, top spend, biggest expense) and quick actions (`Deposit`, `Withdraw`, `Transfer`). Adding a new income or expense triggers a full-screen pot animation with **BUB** dropping or pulling coins out.
- **Monthly Budget Strip**: Slim progress bar showing exact usage percentage (including `>100%` over-budget states), remaining amount or overshoot, daily allowance, and optional carry-over.
- **Inline Search & Filters**: Search icon sits inline on the right of the **Transactions** row beside compact type/account filter pills, expanding a search bar directly beneath (supporting text, category, account, and amount operators like `>500` or `<=1000`), plus privacy balance masking (`••••••`).

### BUB — Local Penguin Assistant
- Sits beside the heading on **Home**, **Calendar**, **Insights**, **Accounts**, and **Settings**.
- **Time-of-Day Badge**: Shows a matching sun/moon indicator across all tabs — **Morning** sunrise (`05:00–11:59`), **Afternoon** sun (`12:00–16:59`), **Evening** sunset (`17:00–20:59`), and **Night** crescent moon (`21:00–04:59`).
- **Wake → Greet → Rest**: Stands upright waving with a time-based greeting for 5 seconds when the app opens, curls down to sleep when idle, wakes when tapped, and waves `See ya!` for 2.6 seconds after closing before resting again.
- **Assistant Sheet** (100% local, zero network calls):
  - **Ask BUB** input & quick chips (`Today`, `Safe spend`, `Bills`, `Streak`) answering questions about spending, categories, merchant notes, budgets, bills due, goals, streak, and `sleep`/`wake`.
  - **Overview**: Greeting, rotating insights, `Your money update` card, and monthly snapshot.
  - **Safe spend**: Daily safe-to-spend estimate, budget bar, today's totals, estimated month-end spend, and remaining/deficit.
  - **Bills & goals**: Upcoming credit card bills with 1-tap `Pay`, plus savings goals progress.
  - **Streak**: Consecutive logging streak, total entries, biggest spend, top merchant, and tips.
  - Header `Nap`/`Wake` toggle, privacy toggle, and quick buttons for Expense, Income, Transfer, Calendar, and Insights.

### Transaction Entry & In-App Keypad
- Supports **Expense**, **Income**, and **Transfer** entries with collapsible searchable category & account dropdowns and note suggestions.
- **Built-in Money Keypad**: The amount field uses `inputmode="none" readonly` so tapping it opens the in-app calculator keypad instead of the phone's soft keyboard. Includes quick-add pills (`+50`, `+100`, `+500`, `+1,000`), `C`, `⌫`, `÷`, `×`, `−`, `+`, `=`, `00`, `0`, `.`, `Done`, and a live expression preview (e.g., `120+45` → `= ₹165`).
- **Split Bills & Repeating Entries**: Split an expense across two categories or schedule daily, weekly, monthly, or yearly recurring transactions.
- **Payment Screenshot Autofill**: Tap **Scan** in the transaction sheet to pick a **G Pay**, **PhonePe**, **BHIM**, or **Paytm** screenshot and auto-fill amount, type, category, account, payee/remark, date, and time. Uses client-side OCR (lazy-loaded `tesseract.js` cached after first use, with dark-mode/banner contrast preprocessing and number-words fallback) plus an editable text box for corrections or offline paste from Google Lens / Live Text.
- **Voice Entry**: Tap the small floating **Mic** icon on Home (above the bottom dock on the right) or **Voice** inside the transaction sheet and speak naturally (e.g., *"Transferred 8000 from Current account to Savings"*, *"Transfer money 500 note rent"*, *"I transferred 500 from Bank to Rahul for food"*, *"Paid 250 from Cash note office lunch"*). Extracts explicit `note` / `remark` / `memo` clauses, reliably classifies transfers vs. expenses paid to a person, handles spoken numbers/shorthand (`5k`, `five hundred`) and relative dates/times, and includes an editable transcript fallback when the Web Speech API isn't available.
- **Merchant Memory & Undo**: Remembers prior category/account choices by note text and shows an undo toast after deleting a transaction.

### Calendar
- Monthly grid with daily income/expense amounts and **blended gradient intensity** (green for income-dominant days, red for expense-dominant days, proportional blend for mixed days) with deeper tones for higher spend.
- Tap any date to inspect its transactions, jump to Day view on Home, or add an entry for that date.

### Insights
- Independently defaults to **Month** (while Home remains on **Day**), with per-account filter chips.
- KPI cards (daily average spend, biggest expense, spending & income deltas vs. previous period, savings rate, transaction count).
- Interactive SVG charts: grouped cash flow bars, running balance line with carry-over, expense & income category donuts with drill-down sheets, weekday spending bars, and yearly overview.
- Lists for frequent items/merchants, spending by account, top expenses, and per-category monthly budgets.

### Accounts & Savings Goals
- **Bank Storage Vault Hero**: Expandable breakdown of Cash & Bank, Savings Vault, Credit Balance, and active accounts, plus Assets/Liabilities summary and quick `Add money` / `Transfer` actions.
- **Visual Account Cards**: Currency-themed SVG artwork (`₹ INR`, `$ USD`, `€ EUR`) for `Cash`, `Current account`, `Savings`, `Credit card` (with utilization bar and due date), and `UPI / Wallet`.
- **Card Detail Sheet**: Tap any card to view the full-width card on top, account summary (type, opening balance, total inflow/outflow, and credit limit/available credit/cycle for credit cards), quick actions, and **all** transactions for that account.
- **Savings Goals**: Track manual goals or link a goal directly to an account balance.

### Settings Hub & Theme Studio
Divided into focused sub-pages:
- **Profile & identity** — 40-avatar picker (geometric marks, 13 animals including Dog, Panda, Bunny, Koala, Frog, Lion, Deer, Duck, Cat, Fox, Owl, Whale, Bear, plus BUB, celestial & lifestyle emblems) and display name. On first launch (when not registered yet), the interactive BUB welcome card opens first and transitions into **Create your profile** after **Get Started / Let's roll!**; once registered, the app opens straight to Home (and **View welcome card** simply shows the card and returns to the app). Borderless 3-vertical-sliders Settings icons sit in the top-right of every main tab (**Home**, **Calendar**, **Insights**, **Accounts**); Home's Profile icon opens a Profile page with a layered gradient hero, Accounts/Entries/Streak KPIs, currency/palette/storage info, **Go to Settings**, **View welcome card**, and an in-place **Edit** mode right on the page.
- **Themes & appearance** — `System`, `Dark`, or `Light` mode plus **Theme Studio** with 10 dual-mode palettes.
- **Currency & calendar** — `INR (₹)`, `USD ($)`, `EUR (€)` and week start (`Monday` / `Sunday`).
- **Budgets & carry over** — Overall monthly budget, per-category budgets, balance carry-over, and budget carry-over toggles.
- **Notifications** — Toggles for credit card due reminders, monthly budget warnings, and repeating transaction updates.
- **Security & PIN lock** — Optional 4-digit PIN lock (SHA-256 hashed via Web Crypto with fallback) and lock-on-open toggle.
- **Categories & repeating** — Custom categories with SVG icon/color picker, preset restore, and recurring rule management.
- **Import, export & backup** — CSV import/export, `.monitry` / `.json` backup & restore, optional sample data loader (fresh installs start clean), an expandable **Data storage format** JSON glimpse (`Show`/`Hide`), and full reset.

<details>
<summary>Included Theme Studio Palettes (10)</summary>

| Palette | Tagline |
|---|---|
| Monitry emerald | Balanced, fresh, focused |
| Midnight cyan | Cool, technical, clean |
| Ink and amber | Warm, editorial, confident |
| Paper and indigo | Quiet, bookish, calm |
| Slate and lime | Fresh, lab, organic |
| Mono and coral | Stark, bold, minimal |
| Navy and sky | Trustworthy, calm, corporate |
| Material sage | Material You tonal green |
| Terracotta clay | Warm clay, expressive |
| Neobank lime | Matte charcoal & acid lime |

</details>

---

## Quick Start

### Option A: Browser / Phone PWA (No Android Studio)

Start a local server in the repository root:

```bash
python3 -m http.server 8080 --bind 0.0.0.0 --directory www
```

- **Desktop:** Open `http://localhost:8080`
- **Phone (same Wi-Fi):** Open `http://<YOUR-COMPUTER-IP>:8080` in Chrome, then tap the menu → **Add to Home screen** / **Install app**.

> Note: `npm run preview` runs the same Python HTTP server command.

### Option B: Native Android App (Capacitor)

**Prerequisites:**
- Node.js (LTS, v20+)
- Android Studio with SDK configured
- Android device with Developer Options & USB debugging enabled (or an emulator)

**Setup & Build:**

```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```

In Android Studio, wait for Gradle sync and click **Run**, or build an APK via **Build → Build App Bundle(s) / APK(s) → Build APK(s)** (`android/app/build/outputs/apk/debug/app-debug.apk`).

---

## CSV Migration & Backups

Monitry imports its own CSV format as well as direct exports from **MyMoney (`export_*.csv`)** and **Realbyte Money Manager** CSV/TSV files:

```
Settings → Import, export & backup → Import CSV → Pick file or paste → Preview → Import
```

- Supports **Add & skip duplicates** (merge) or **Replace current data**.
- See [docs/CSV_FORMAT.md](docs/CSV_FORMAT.md) for column specifications and mapping details.
- Optional Python CLI converter for MyMoney exports:

```bash
python3 scripts/convert_mymoney_csv.py export_16_12_26_1117.csv monitry_ready.csv
```

> Legacy `localStorage` data under `tallymint` or `spendly` keys (including theme and palette preferences) migrates automatically to `monitry` on boot.

---

## Tests

With Node.js installed:

```bash
npm test
```

Runs:
- `tests/spendly.test.mjs` — Core store logic, calculations, and CSV import/export tests.
- `tests/ui.test.mjs` — Simulated-DOM UI flows across Home, BUB assistant, in-app keypad, Calendar, Insights, Accounts/card details, Theme Studio, CSV import, legacy migration, and PIN setup.

---

## Project Structure

```text
Monitry/
├── capacitor.config.json          # Capacitor config (appId: com.saurabh.monitry, webDir: "www")
├── package.json                   # Preview, test, and Capacitor scripts
├── README.md                      # Project overview and setup guide
├── docs/
│   └── CSV_FORMAT.md              # Standard CSV & MyMoney mapping spec
├── scripts/
│   └── convert_mymoney_csv.py     # Optional CLI converter (MyMoney -> CSV)
├── tests/
│   ├── spendly.test.mjs           # Core logic & CSV tests
│   └── ui.test.mjs                # End-to-end UI flow tests
└── www/
    ├── index.html                 # App shell, dock/FAB, and native <dialog> containers
    ├── manifest.json              # PWA manifest
    ├── sw.js                      # Offline Service Worker (monitry-v3.9.10)
    ├── icons/                     # SVG + 192px/512px PNG app icons
    ├── css/
    │   ├── themes.css             # 10 Light & Dark palettes
    │   ├── base.css               # Reset, typography, cards, forms
    │   └── components.css         # Pot, BUB, keypad, calendar, cards, sheets, charts
    └── js/
        ├── constants.js           # App keys, themes, default categories, account types
        ├── icons.js               # Geometric SVG icon library & resolvers
        ├── graphics.js            # Money pot, bank vault, card art, avatars, BUB & sky icons
        ├── dates.js               # Date/time parsing, ranges, and period formatting
        ├── store.js               # Normalization, cent-rounded balances, budgets, merchant memory, PIN
        ├── csv.js                 # CSV/TSV parser, MyMoney mapper, importer & exporter
        ├── receipt.js             # G Pay / PhonePe / BHIM / Paytm screenshot OCR & parser
        ├── voice.js               # Web Speech API voice entry & natural-language parser
        ├── charts.js              # Interactive SVG bar, line, and donut charts
        ├── views/
        │   ├── home.js            # Header, pot hero, BUB brain & Q&A, transactions
        │   ├── calendar.js        # Blended-gradient calendar & day breakdown
        │   ├── insights.js        # Monthly-default KPIs, charts, budgets & breakdowns
        │   ├── accounts.js        # Bank storage vault, visual cards & savings goals
        │   └── more.js            # Settings hub & configuration sub-pages
        ├── dialogs.js             # Transaction keypad sheet, BUB sheet, card details, Theme Studio, PIN
        └── main.js                # Boot, BUB lifecycle timers, persistence & event controller
```

---

## Privacy & Data Storage

Monitry stores your data strictly in browser/WebView `localStorage`:
- `monitry` — Transactions, accounts, categories, budgets, goals, recurring rules, and settings
- `monitry-theme` — `system` / `dark` / `light`
- `monitry-palette` — Active Theme Studio palette ID
- `monitry-unlocked` (`sessionStorage`) — Session unlock state when PIN lock is enabled

Export a `.monitry` or `.json` backup regularly before clearing browser data or uninstalling the Android app.
