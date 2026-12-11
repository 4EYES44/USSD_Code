# Our own Android phone picker instead of expo-contacts

Picking a recipient from contacts must not ask for access to the whole address book. On Android, `expo-contacts`' picker returns only a contact id, and reading that contact's numbers needs `READ_CONTACTS`. So Android uses a small local module, `modules/phone-picker`, which opens the system list of phone numbers (`ACTION_PICK` on `Phone.CONTENT_URI`). That grants a one-time read of the single picked number and needs no permission. iOS keeps `expo-contacts`' picker, which needs no permission there.

## Consequences

- `READ_CONTACTS` and `WRITE_CONTACTS` are listed in `android.blockedPermissions` in `app.json`, because the `expo-contacts` config plugin would otherwise add them. Don't remove that block.
- The Kotlin module is ours to maintain across Expo SDK upgrades. If a later `expo-contacts` can pick a single phone number on Android without a permission, switch to it and delete the module.
