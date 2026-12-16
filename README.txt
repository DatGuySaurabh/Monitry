SPENDLY – Expense Tracker (Web / PWA + Android APK)
=====================================================

OPTION A: RUN IMMEDIATELY IN YOUR BROWSER OR ON YOUR PHONE (NO ANDROID STUDIO NEEDED)
-------------------------------------------------------------------------------------
1. Open a terminal in this folder (spendly-mobile) and start a local web server:
      python3 -m http.server 8080 --bind 0.0.0.0 --directory www

2. Test on this computer:
      Open http://localhost:8080 in your browser.

3. Test on your Android phone (same Wi-Fi network):
   a) Find your computer's local IP address by running:
         hostname -I
      (For example: 192.168.1.25)
   b) On your phone in Chrome, open:
         http://<YOUR-COMPUTER-IP>:8080
   c) To put Spendly on your phone's Home Screen (looks & feels like an app):
      In Chrome tap the 3-dot menu > "Add to Home screen" (or "Install app").


OPTION B: BUILD & INSTALL AS A NATIVE ANDROID APP (APK)
-------------------------------------------------------
ONE-TIME SETUP (on your computer)
1. Install Node.js (LTS, v20+):
   - Ubuntu/Debian/Linux: https://nodejs.org or via nvm
2. Install Android Studio:
   - https://developer.android.com/studio
   - Open it once and finish the SDK Setup Wizard (downloads Android SDK + platform-tools).
   - Add Android SDK to your environment if needed (~/.bashrc):
       export ANDROID_HOME="$HOME/Android/Sdk"
       export PATH="$PATH:$ANDROID_HOME/platform-tools"
3. On your Android phone:
   - Settings > About phone > tap "Build number" 7 times to unlock Developer options.
   - Settings > System > Developer options > enable "USB debugging".

BUILD AND RUN DIRECTLY ON YOUR PHONE
Open a terminal in this folder (spendly-mobile) and run:
   npm install
   npx cap add android
   npx cap sync
   npx cap open android

In Android Studio:
1. Wait for Gradle sync to finish (bottom status bar).
2. Plug your phone in via USB and accept "Allow USB debugging" on your phone.
3. Select your phone in the device dropdown at the top, then click Run (▶).

GENERATE AN INSTALLABLE APK FILE (NO CABLE NEEDED AFTERWARDS)
- In Android Studio: Build > Build App Bundle(s) / APK(s) > Build APK(s)
  (Or via terminal inside android/:  ./gradlew assembleDebug)
- Output APK: android/app/build/outputs/apk/debug/app-debug.apk
- Copy the APK to your phone and tap it to install ("Install unknown apps").

UPDATING THE ANDROID APP AFTER EDITING www/
Run:
   npx cap sync android
Then press Run (▶) again in Android Studio (or rebuild the APK).

DATA, BACKUP & MONEY MANAGER MIGRATION
--------------------------------------
- Your data stays 100% on your device (localStorage). Uninstalling the app deletes it.
- Use More > Backup & restore (JSON) regularly to download or copy a backup.
- Coming from Money Manager (com.raha.app.mymoney.free)?
  Export CSV from Money Manager, then open Spendly > More > Import Money Manager CSV.
