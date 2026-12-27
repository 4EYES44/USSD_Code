# Native Android app

This is a native Android application written in Java against Android SDK framework APIs only. Do not reintroduce Expo, React Native, Node tooling, AndroidX, or third-party runtime libraries without measuring the release APK: the app must stay under 10 MB, and it is currently around 0.2 MB because it has no bundled runtime.

## Commands

Run from the repository root unless noted. The `android/` directory is the tracked Gradle project (not generated).

```bash
cd android
./gradlew testDebugUnitTest        # JUnit tests for domain logic
./gradlew assembleDebug            # debug APK
./gradlew verifyReleaseSize        # release APK + fails if >= 10 MB
./gradlew lintDebug                # Android lint
```

The release APK is `android/app/build/outputs/apk/release/app-release.apk`.

Run tests and `verifyReleaseSize` before declaring work done. For UI changes, install the APK and verify the actual screen, sheets, keyboard/insets, and dialogs on an emulator or device.

## Rules

- Keep all UI Arabic and RTL (`supportsRtl`, activity layout direction RTL). The app title is `USSD Code`; the wallet/logo/error strings match the original Expo app.
- Keep feature logic in `com.ussdcode.app.domain` as pure Java (no Android APIs) and keep JUnit tests in sync. This code is the parity contract for validation, phone normalisation, USSD codes, and stored-list parsing.
- Do not add permissions. Contacts use `ACTION_PICK` on `Phone.CONTENT_URI` (one-shot read, no `READ_CONTACTS`). Dialing uses `ACTION_DIAL` (never `CALL_PHONE` or `ACTION_CALL`).
- The PIN must never be stored, logged, or included in Recent transfers. Clear it when the dialer opens or the wallet changes. Preview always masks it as `****`.
- Storage is local `SharedPreferences` (`ussd_store`: keys `favourites` and `recent-transfers`) and `allowBackup` stays `false`. Parsing must keep dropping invalid/duplicate entries as tested.
- Build output must stay below 10 MB. Prefer framework APIs and vector drawables; check `verifyReleaseSize` after any dependency or asset change.
- The release build uses the local debug signing config for direct installation. Keep production signing out of the repository.
