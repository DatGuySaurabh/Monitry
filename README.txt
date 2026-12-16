SPENDLY - build the Android app (APK) on your own computer
===========================================================

ONE-TIME SETUP
1. Install Node.js (LTS) from nodejs.org
2. Install Android Studio from developer.android.com/studio
   Open it once and let it download the Android SDK.
3. On your phone: Settings > About phone > tap "Build number" 7 times,
   then Settings > Developer options > turn on "USB debugging".

BUILD AND RUN ON YOUR PHONE
Open a terminal in this folder (spendly-mobile) and run:
   npm install
   npx cap add android
   npx cap sync
   npx cap open android

In Android Studio: wait for Gradle sync to finish, connect your phone by USB,
accept the "Allow USB debugging" prompt, pick your phone at the top, press Run.

GET A SHAREABLE APK
Android Studio > Build > Build App Bundle(s) / APK(s) > Build APK(s).
File: android/app/build/outputs/apk/debug/app-debug.apk
Copy it to the phone and tap it to install (allow "install unknown apps").

CHANGING THE APP LATER
Edit www/index.html, then run:  npx cap sync
and press Run again in Android Studio.

DATA
Data is stored inside the app on the phone. Uninstalling deletes it.
Use More > Backup and restore regularly. The same backup text moves your data
between the web version and the installed app.