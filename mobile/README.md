# ManaTenali for Android

A native Android app that shows the live website, https://mana-self-chi.vercel.app. It has no copy of the site
inside: when the website is deployed, the app shows the new version by itself. The app needs a new APK only when
something here or in `android/` changes.

- `capacitor.config.ts`: name, package ID, the website's address
- `www/offline.html`: the "no connection" page, the only page inside the app
- `../android/`: the Android project. `MainActivity.java` handles Back, the keyboard, the splash screen and downloads;
  `WebsitePlugin.java` gives the site Android's share sheet
- `../android/app/google-services.json`: from the Firebase console (Android app `com.manatenali.selfchi`). Git ignores it;
  without it the app builds, but push notifications do not work
- This folder has its own packages, so the website's builds on Vercel and Render never install them

## Build

Needs Node 22+, Java 21 and the Android SDK (platform 36). The script finds Java in `JAVA_HOME` or `~/.jdks`.

```
cd mobile
npm install
npm run apk
```

The APK is `android/app/build/outputs/apk/debug/app-debug.apk`. Before each version you give out, raise
`versionCode` (and `versionName`) in `android/app/build.gradle`; otherwise phones refuse the update.

## Install on a phone

Turn on Developer options > USB debugging, connect the phone, then:

```
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Or send the file to the phone, open it, and allow installing from that app.

## Push notifications

`adb logcat -s ManaPush` says what happens on the phone: the token, a message that came while the app was open, and
whether it was shown. The server's log says which phones registered and what Firebase answered.

## Release APK

Needed for the Play Store and for giving the app to the public. Make a key once, outside the project, and back it up:
an app signed with a lost key can never be updated.

```
keytool -genkeypair -v -keystore mana-release.jks -alias mana -keyalg RSA -keysize 4096 -validity 10000
```

Create `android/keystore.properties` (git ignores it):

```
storeFile=C:/safe/place/mana-release.jks
storePassword=...
keyAlias=mana
keyPassword=...
```

`npm run apk:release` then makes `android/app/build/outputs/apk/release/app-release.apk`. Without the key it makes
`app-release-unsigned.apk`, which phones do not install. For the Play Store run
`npm run aab`: it makes `android/app/build/outputs/bundle/release/app-release.aab`, which needs the same key.

## Test

`test/live.mjs` checks a normal build on a connected phone or emulator, and creates nothing on the live site.

`test/app.mjs` signs up, posts and taps through every page. It needs a build that opens the throwaway sample server:

```
npm run build                                       # in the main folder, then in server/:
PORT=4195 APP_ORIGIN=http://localhost:4195 SITE_DIR=<path>/client/dist node dev/sampleServer.js
MANA_APP_URL=http://localhost:4195 npm run apk      # in mobile/, then install the APK
node test/app.mjs
```

Afterwards run `npm run apk` again without `MANA_APP_URL`: a test build does not open the live website.
