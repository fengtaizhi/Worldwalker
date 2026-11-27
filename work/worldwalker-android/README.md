# Worldwalker Android player preview

Godot 4.7 hosts the current offline mobile web player in Android System WebView. This is **not a native GDScript rewrite**. All cards, AI, campaign, tutorial, rendering and touch controls remain in the web player. The original web build is preserved.

## Install
Install Worldwalker-Android-0.1.4-Chapter1.apk on Android 7.0+ with an up-to-date Android System WebView. ARM64 phones and x86_64 emulators are included. This build contains Chapter One, achievements, relics and Journey Echoes. It uses the same package name and signing certificate as 0.1.3-mobile, so Android can upgrade it in place. First launch defaults to English and Start enters the tutorial. Existing Android app saves persist across updates; browser saves are separate. The game is offline and requests no network/storage permission in the release APK.

Turn 30 seconds; battle 300 seconds; breaker deployment 30 seconds. Landscape orientation, immersive display, cutout-safe bounds. Android Back opens/closes Settings during play; at the main menu it asks before exiting. Backgrounding pauses play through Settings; the player resumes manually. Existing campaign checkpoint saving is retained; forcibly killing the app does not preserve the exact mid-battle moment.

## Build
Install Godot 4.7 Android export templates and Android SDK/JDK 17, configure their paths in Godot. Install Android build template in this project. Run `python native/prepare.py`, then export the Android preset. The source ZIP uses portable default template paths and debug signing; use Export With Debug for a locally installable test build, or configure your own release key. Keep the signing key for future upgrades.

From the workspace root, regenerate the Chapter One player with `python work/desktop-dev/build.py --pages-only` followed by `node work/player/build.cjs --chapter-one`. Then run `python work/worldwalker-android/native/prepare.py`. With the original 0.1.3-mobile release and its signing key, `native/repack.py` can update the offline web asset and version metadata while reusing the previously compiled native host.

native/player.html is the exact source mobile web player. prepare.py copies it as bytes and adds only native/android-host.js. Native Android source is native/WorldwalkerWeb.java. The preparer registers the Godot plugin and keeps the web assets outside Godot's cleared export asset directory.

## Validation and limits
APK archive integrity, signature, Android manifest, both ABI libraries, Godot project resources and byte-identical web payload checked. Desktop Chromium mobile simulation checked first English tutorial, return/settings, suspend, stored language and native exit bridge. Existing web mobile drag/full tutorial tests cover the unchanged game payload. APK startup and touch/audio behavior on a physical Android device are **not verified**: local adb could not create its user connection directory. Display/cutout handling and Android lifecycle still need device testing.
