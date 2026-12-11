# USSD Code

[العربية](#العربية) · [English](#english)

## العربية

تطبيق أندرويد من شاشة واحدة، بواجهة عربية من اليمين إلى اليسار، يبني رموز USSD لتحويل الرصيد وفحصه في المحافظ الفلسطينية ويفتح الرمز جاهزاً في لوحة الاتصال. لا يُنفَّذ التحويل من داخل التطبيق: المستخدم يراجع الرمز ثم يضغط اتصال بنفسه.

الإصدار `1.0.0`. اسم الحزمة `com.ussdcode.app` و`versionCode` هو `1`.

### الميزات

- تبديل المحفظة من بطاقات تعرض الشعار، ولون العلامة التجارية للمحفظة المختارة هو لون التمييز الوحيد.
- اختيار نوع المستلم: صديق أو تاجر.
- التحقق من الإدخال: رقم المستلم 10 أرقام ويبدأ بـ `05` (مثل `059xxxxxxx` أو `056xxxxxxx`)، والمبلغ عدد صحيح أكبر من صفر. حقل المبلغ يُبقي الأرقام فقط، فلا يمكن إدخال فاصلة عشرية؛ لوحة الاتصال في أندرويد تحذف `.` أصلاً. الأرقام العربية الهندية `٠–٩` تُحوَّل إلى `0–9`. الأخطاء تظهر بالعربية، وزر الإرسال يبقى معطلاً حتى يصبح الإدخال صالحاً. اكتمال رقم المستلم ينقل التركيز إلى المبلغ.
- معاينة الرمز. الرقم السري يظهر فيها دائماً كـ `****`.
- فحص الرصيد لجوال باي.
- اختيار رقم من جهات الاتصال على أندرويد بدون أي صلاحية. الأرقام التي تبدأ بـ `+970` أو `+972` أو `00970` أو `00972` تُطبَّع إلى `05xxxxxxxx`.
- الأخيرة: آخر 10 حوالات بُدئ طلبها، محفوظة على الجهاز. الضغط على عنصر يعيد تعبئة النموذج ويترك الرقم السري فارغاً. يمكن حذف عنصر، أو مسح الكل بعد تأكيد، أو تمييز عنصر بنجمة لإضافته إلى المفضلة.
- المفضلة: مستلمون بأسماء، يُضافون من النموذج أو من جهات الاتصال أو من نجمة في الأخيرة. الضغط يعبئ رقم المستلم فقط. الضغط المطوّل يعدّل أو يحذف بعد تأكيد. الرقم المكرر يعرض تعديل السجل الموجود.

### المحافظ والرموز

`{type}` هو `1` للصديق و`2` للتاجر. `{recipient}` رقم المستلم، و`{amount}` المبلغ، و`{PIN}` الرقم السري.

| المحفظة | العملية | الرمز |
| --- | --- | --- |
| جوال باي | تحويل | `*110*{type}*{recipient}*{amount}*{PIN}#` |
| جوال باي | فحص الرصيد | `*110*3#` |
| بال باي | تحويل | `*370*{type}*1*{recipient}*{amount}#` |

جوال باي يطلب الرقم السري داخل الرمز. بال باي لا يعرض حقل رقم سري وليس له رمز فحص رصيد. فحص الرصيد لجوال باي لا يضع الرقم السري في الرمز؛ المحفظة تطلبه بعد الاتصال.

بنك فلسطين غير ظاهر حتى يُعرف نمط رمزه. قائمة المحافظ تُبنى من `src/catalogue.ts`، فإضافة محفظة تعني إضافة عنصر واحد هناك مع شعاره في `assets/wallets/` دون تعديل الشاشة.

### الأمان والخصوصية

- الرقم السري لا يُخزَّن. يبقى في الذاكرة أثناء الكتابة فقط، والتعبئة التلقائية معطلة على حقله، والمعاينة تعرض `****`، وآخر الحوالات لا تحفظه، ويُمسح فور فتح لوحة الاتصال أو عند تبديل المحفظة.
- التطبيق لا ينفّذ رمز USSD ولا يرسل مالاً. يفتح لوحة الاتصال عبر رابط `tel:` بعد ترميز `#` كـ `%23`، والمستخدم يضغط اتصال.
- الأخيرة والمفضلة تُحفظان على الجهاز فقط عبر `expo-sqlite/kv-store`. `android.allowBackup` مضبوط على `false` حتى لا ينسخ أندرويد هذه البيانات إلى Google Drive.
- لا صلاحيات خطرة: لا يُطلب `CALL_PHONE`. `READ_CONTACTS` و`WRITE_CONTACTS` محظورتان في `app.json`. اختيار جهة الاتصال على أندرويد يمر عبر منتقي النظام لمرة واحدة في `modules/phone-picker`.

### أندرويد وExpo Go

التطبيق لأندرويد لأن iOS يمنع `*` و`#` في روابط `tel:`، فلا يمكن طلب رمز USSD من هناك.

Expo Go لا يشغّل التطبيق كاملاً. منتقي الأرقام وحدة Kotlin محلية في `modules/phone-picker` ليست ضمن Expo Go، وبناء التطبيق يطبّق أيضاً `expo-localization` مع `forcesRTL` و`expo-sqlite`. ابنِ ملف APK عبر EAS Build أو Gradle محلياً.

### بناء ملف APK وتثبيته

#### EAS Build

لا يحتاج Android SDK. `eas.json` يطلب EAS CLI الإصدار `16.0.0` أو أحدث، ويبني APK لملفي `preview` (توزيع داخلي) و`production`.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

للملف الإنتاجي استبدل `preview` بـ `production`. بعد انتهاء البناء نزّل الـ APK وثبّته، أو استخدم `adb install`.

#### بناء محلي

يحتاج Node.js، وJDK 17 أو 21، وAndroid SDK مع المتغير `ANDROID_HOME`. لا يحتاج حساب Expo.

```bash
npm install
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

الملف الناتج:

`android/app/build/outputs/apk/release/app-release.apk`

مجلدا `android/` و`ios/` يُولَّدان ولا يُضافان إلى Git.

#### التثبيت على هاتف أندرويد

انقل ملف APK إلى الهاتف واسمح بالتثبيت من مصادر غير معروفة، أو:

```bash
adb install path/to/app-release.apk
```

### التطوير والاختبار

```bash
npm install
npm test
npx expo lint
npx tsc --noEmit
```

## English

A one-screen, Arabic, right-to-left Android app that builds USSD transfer and balance-enquiry codes for Palestinian mobile wallets and opens the code in the phone dialer. The app does not send the transfer. The user reviews the code and presses Call.

Version `1.0.0`. Android package `com.ussdcode.app`, `versionCode` `1`. Display name `USSD Code`, slug `ussd-app`.

### Features

- Wallet cards show logos. The selected wallet's brand colour is the only accent.
- Friend or merchant recipient type.
- Validation: the recipient is 10 digits starting with `05` (`059xxxxxxx` or `056xxxxxxx`), and the amount is a whole number greater than 0. The amount field keeps digits only, so a decimal point cannot be entered; Android's dialer would strip `.` anyway. Arabic-Indic digits `٠–٩` are converted to `0–9`. Errors are inline Arabic, and Send stays disabled until the input is valid. Completing the recipient moves focus to the amount.
- A code preview. A PIN is always shown as `****`.
- JawwalPay balance enquiry.
- An Android contacts picker that asks for no permission. Numbers beginning with `+970`, `+972`, `00970`, or `00972` are normalised to `05xxxxxxxx`.
- Recent transfers (الأخيرة): the last 10 transfers the user started, stored on the device. A tap refills the form and leaves the PIN empty. Items can be deleted, the list can be cleared after confirmation, and a star adds the recipient to Favourites.
- Favourites (المفضلة): named recipients, added from the form, from contacts, or by starring a recent transfer. A tap fills only the recipient number. A long-press edits or deletes after confirmation. A duplicate number offers to edit the existing entry.

### Wallets and USSD codes

`{type}` is `1` for a friend and `2` for a merchant. `{recipient}` is the phone number, `{amount}` is the amount, and `{PIN}` is the PIN.

| Wallet | Action | Code |
| --- | --- | --- |
| JawwalPay (جوال باي) | Transfer | `*110*{type}*{recipient}*{amount}*{PIN}#` |
| JawwalPay (جوال باي) | Balance enquiry | `*110*3#` |
| PalPay (بال باي) | Transfer | `*370*{type}*1*{recipient}*{amount}#` |

JawwalPay puts the PIN in the transfer code. PalPay has no PIN field and no balance-enquiry code. The JawwalPay balance code is `*110*3#` and does not include a PIN; the wallet asks for it after the call is placed.

Bank of Palestine stays hidden until its USSD pattern is known. The wallet list is generated from `src/catalogue.ts`. Adding a wallet is one entry in that file plus a logo in `assets/wallets/`. The screen does not need a change.

### Security and privacy

- The PIN is never stored. It stays in memory while it is typed, autofill is off on that field, the preview masks it as `****`, Recent transfers do not save it, and it is cleared as soon as the dialer opens or the user switches wallets.
- The app never runs a USSD code and never sends money. It opens the dialer with a `tel:` URL, with `#` encoded as `%23`. The user presses Call.
- Recent transfers and Favourites stay on the device in `expo-sqlite/kv-store`. `android.allowBackup` is `false`, so Android does not back them up to Google Drive.
- No dangerous permissions. `CALL_PHONE` is not requested. `READ_CONTACTS` and `WRITE_CONTACTS` are blocked in `app.json`. The Android picker is the system phone-number picker, opened once by `modules/phone-picker`.

### Android only, and Expo Go

The app targets Android because iOS blocks `*` and `#` in `tel:` URLs, so a USSD code cannot be opened there.

Expo Go cannot run the full app. The phone picker is a local Kotlin module, `modules/phone-picker`, which Expo Go does not include. The native build also applies `expo-localization` (`forcesRTL: true`) and `expo-sqlite`. Build an APK with EAS Build or with Gradle.

### Build and install the APK

#### EAS Build

No Android SDK is required. `eas.json` requires EAS CLI `>= 16.0.0` and produces an APK for both `preview` (internal distribution) and `production`. There is no development-client profile: `expo-dev-client` is not a dependency.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

Use `--profile production` for the production profile. Download the APK and install it, or pass it to `adb install`.

#### Local build

Requires Node.js, JDK 17 or 21, and the Android SDK with `ANDROID_HOME` set. No Expo account is required.

```bash
npm install
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

The APK is written to:

`android/app/build/outputs/apk/release/app-release.apk`

The `android/` and `ios/` directories are generated and are not committed.

#### Install on an Android phone

Copy the APK to the phone and allow installs from unknown sources, or:

```bash
adb install path/to/app-release.apk
```

### Development and testing

```bash
npm install
npm test
npx expo lint
npx tsc --noEmit
```
