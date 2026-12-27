# Native Android app to stay under 10 MB

The Expo/React Native build produced a ~77 MB universal APK because every CPU ABI shipped Hermes, the React Native C++ runtime, Expo modules, native SQLite, and the JS bundle. Even a single-ABI, compressed, resource-shrunk React Native release remains above 10 MB, which the user identified as a hard limit.

## Decision

Replace the React Native runtime with a framework-only Java Android application that keeps the same screen, wallets, USSD codes, validation, contact picker, dialer handoff, recent transfers, favourites, and local-only storage. No third-party runtime dependencies and no native libraries are bundled.

## Consequences

- The release APK is around 0.2 MB, far below the 10 MB ceiling, and verified by the `verifyReleaseSize` Gradle task.
- `android/` is now tracked source, not a generated Expo folder. `modules/phone-picker` is no longer needed: `MainActivity` opens the system phone-number picker directly with `ACTION_PICK`.
- The project is Android-only, matching the original product decision (iOS blocks `*` and `#` in `tel:` URIs).
- Feature logic moved from TypeScript to pure Java in `com.ussdcode.app.domain`, with JUnit tests ported from the original Jest tests.
- Storage moved from `expo-sqlite/kv-store` to `SharedPreferences`; the schema (JSON arrays under `favourites` and `recent-transfers`) and parsing rules are preserved.
- Adding Expo/RN or a heavy native dependency again would break the size requirement; `verifyReleaseSize` guards it.
