TALLYMINT – Expense Tracker (Web / PWA + Android APK)
=======================================================

PROJECT STRUCTURE
-----------------
spendly-mobile/
├── capacitor.config.json          # Capacitor Android app config (webDir: "www")
├── package.json                   # Preview, test, and Capacitor CLI scripts
├── README.txt                     # Setup, build, and run guide
├── docs/
│   └── CSV_FORMAT.md              # TallyMint CSV & MyMoney CSV specification
├── scripts/
│   └── convert_mymoney_csv.py     # Optional CLI converter (MyMoney -> TallyMint CSV)
├── tests/
│   ├── spendly.test.mjs           # Core logic & CSV import/export tests
│   └── ui.test.mjs                # Modular UI flow & Theme Studio tests
└── www/
    ├── index.html                 # App shell & native <dialog> containers
    ├── manifest.json              # PWA manifest
    ├── sw.js                      # Offline Service Worker (for web/PWA)
    ├── icons/                     # SVG + 192px/512px PNG app icons
    ├── css/
    │   ├── themes.css             # 10 Light & Dark palettes (incl. Theme Studio)
    │   ├── base.css               # Reset, typography, cards, forms
    │   └── components.css         # Calendar, charts, dialogs, dropdowns, PIN pad
    └── js/
        ├── constants.js           # Themes, default categories, account types
        ├── icons.js               # 38 minimal geometric SVG icons & resolvers
        ├── graphics.js            # Avatars, budget rings, empty state art
        ├── dates.js               # Pure calendar & time helpers
        ├── store.js               # Balances, carry-over, budgets, goals, PIN
        ├── csv.js                 # TallyMint + MyMoney CSV parser/importer/exporter
        ├── charts.js              # Interactive SVG charts
        ├── views/                 # Home, Calendar, Insights, Accounts, More
        ├── dialogs.js             # Modals, Theme Studio, Split Bill, Import, PIN
        └── main.js                # Boot & delegated event controller


OPTION A: RUN IMMEDIATELY IN YOUR BROWSER OR ON YOUR PHONE (NO ANDROID STUDIO NEEDED)
-------------------------------------------------------------------------------------
1. Open a terminal in this folder (spendly-mobile) and start a local web server:
      python3 -m http.server 8080 --bind 0.0.0.0 --directory www

2. Test on this computer:
      Open http://localhost:8080 in your browser.

3. Test on your Android phone (same Wi-Fi network):
   a) Find your computer's local IP address by running:
         hostname -I
   b) On your phone in Chrome, open:
         http://<YOUR-COMPUTER-IP>:8080
   c) To install TallyMint on your phone's Home Screen:
      In Chrome tap the 3-dot menu > "Add to Home screen" (or "Install app").


OPTION B: BUILD & INSTALL AS A NATIVE ANDROID APP (APK)
-------------------------------------------------------
ONE-TIME SETUP
1. Install Node.js (LTS, v20+) from https://nodejs.org
2. Install Android Studio from https://developer.android.com/studio
   Open it once and finish the SDK Setup Wizard.
3. On your Android phone:
   Settings > About phone > tap "Build number" 7 times,
   then Settings > System > Developer options > enable "USB debugging".

BUILD AND RUN ON YOUR PHONE
   npm install
   npx cap add android
   npx cap sync
   npx cap open android

In Android Studio: wait for Gradle sync, connect your phone via USB, accept
"Allow USB debugging", select your device, and click Run.
To build an installable APK: Build > Build App Bundle(s) / APK(s) > Build APK(s)
(Output: android/app/build/outputs/apk/debug/app-debug.apk).


MIGRATING FROM MYMONEY (export_*.csv)
-------------------------------------
You can import your MyMoney CSV file directly in TallyMint:
  More > Import CSV (MyMoney / TallyMint) > pick your CSV > Preview > Import.
See docs/CSV_FORMAT.md for the TallyMint CSV specification and optional CLI converter.
