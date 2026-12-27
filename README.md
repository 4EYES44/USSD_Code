# USSD Code

تطبيق أندرويد أصلي من شاشة واحدة، بواجهة عربية من اليمين إلى اليسار، يبني رموز USSD لتحويل الرصيد وفحصه في المحافظ الفلسطينية ويفتح الرمز جاهزاً في لوحة الاتصال. لا يُنفَّذ التحويل من داخل التطبيق: المستخدم يراجع الرمز ثم يضغط اتصال بنفسه.

التطبيق مكتوب بلغة Java على واجهات Android SDK فقط، بلا React Native ولا Expo ولا مكتبات خارجية وقت التشغيل. هذا ما يجعل ملف APK النهائي حوالي **0.2 ميغابايت** بدلاً من عشرات الميغابايت، مع الحفاظ على الوظائف نفسها. الإصدار `1.0.0`، اسم الحزمة `com.ussdcode.app`، و`versionCode` هو `1`.

## العربية

### الميزات

- تبديل المحفظة من بطاقات تعرض الشعار، ولون العلامة التجارية للمحفظة المختارة هو لون التمييز الوحيد.
- اختيار نوع المستلم: صديق أو تاجر.
- التحقق من الإدخال: رقم المستلم 10 أرقام ويبدأ بـ `05` (مثل `059xxxxxxx` أو `056xxxxxxx`)، والمبلغ عدد صحيح أكبر من صفر. الحقول تقبل الأرقام فقط، والأرقام العربية الهندية `٠–٩` تُحوَّل إلى `0–9`. الأخطاء تظهر بالعربية تحت الحقول، وزر الإرسال يبقى معطلاً حتى يصبح الإدخال صالحاً. اكتمال رقم المستلم ينقل التركيز إلى المبلغ.
- معاينة الرمز. الرقم السري يظهر فيها دائماً كـ `****`، وزر العين يظهر/يخفي ما يُكتب في حقل الرقم السري فقط.
- فحص الرصيد لجوال باي.
- اختيار رقم من جهات الاتصال على أندرويد بدون أي صلاحية، عبر منتقي أرقام الهاتف في النظام. الأرقام التي تبدأ بـ `+970` أو `+972` أو `00970` أو `00972` تُطبَّع إلى `05xxxxxxxx`، ويكتمل التركيز إلى حقل المبلغ بعد الاختيار.
- الأخيرة: آخر 10 حوالات بُدئ طلبها، محفوظة على الجهاز. الضغط على عنصر يعيد تعبئة النموذج ويترك الرقم السري فارغاً. يمكن حذف عنصر، أو مسح الكل بعد تأكيد، أو تمييز عنصر بنجمة لإضافته إلى المفضلة.
- المفضلة: مستلمون بأسماء، يُضافون من النموذج أو من جهات الاتصال أو من نجمة في الأخيرة. الضغط يعبئ رقم المستلم فقط. الضغط المطوّل يعدّل أو يحذف بعد تأكيد. الرقم المكرر يعرض تعديل السجل الموجود.

### المحافظ والرموز

`{type}` هو `1` للصديق و`2` للتاجر. `{recipient}` رقم المستلم، و`{amount}` المبلغ، و`{PIN}` الرقم السري.

| المحفظة | العملية | الرمز |
| --- | --- | --- |
| جوال باي | تحويل | `*110*{type}*{recipient}*{amount}*{PIN}#` |
| جوال باي | فحص الرصيد | `*110*3#` |
| بال باي | تحويل | `*370*{type}*1*{recipient}*{amount}#` |

جوال باي يطلب الرقم السري داخل الرمز. بال باي لا يعرض حقل رقم سري وليس له رمز فحص رصيد. قائمة المحافظ تُبنى من `android/app/src/main/java/com/ussdcode/app/domain/Catalogue.java`.

### الأمان والخصوصية

- الرقم السري لا يُخزَّن. يبقى في الذاكرة أثناء الكتابة فقط، والتعبئة التلقائية معطلة على حقله، والمعاينة تعرض `****`، وآخر الحوالات لا تحفظه، ويُمسح فور فتح لوحة الاتصال أو عند تبديل المحفظة.
- التطبيق لا ينفّذ رمز USSD ولا يرسل مالاً. يفتح لوحة الاتصال عبر `ACTION_DIAL` بعد ترميز `#` كـ `%23`، والمستخدم يضغط اتصال.
- الأخيرة والمفضلة تُحفظان على الجهاز فقط في `SharedPreferences`، و`android:allowBackup="false"` حتى لا ينسخ أندرويد هذه البيانات إلى Google Drive.
- لا صلاحيات خطرة: لا يُطلب `CALL_PHONE` ولا `READ_CONTACTS` ولا `INTERNET`. اختيار جهة الاتصال يستخدم منتقي النظام لمرة واحدة.

### البناء والاختبار

المطلوب: JDK 17 أو أحدث، وAndroid SDK مع `ANDROID_HOME` ومتغير `JAVA_HOME` عند الحاجة.

```bash
cd android
./gradlew testDebugUnitTest
./gradlew verifyReleaseSize
```

`verifyReleaseSize` يبني APK الإصدار ويتحقق من أن حجمه أقل من 10 ميغابايت. الملف الناتج:

`android/app/build/outputs/apk/release/app-release.apk`

للتثبيت على هاتف أو محاكي:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

بناء الإصدار موقّع بمفتاح التطوير المحلي حتى يمكن تثبيته مباشرة. للنشر على Google Play أضف إعداد توقيع الإصدار الخاص بك في `android/app/build.gradle.kts`.

### بنية المشروع

- `android/app/src/main/java/com/ussdcode/app/MainActivity.java`: الشاشة واللوحات السفلية والتخزين والتفاعل مع منتقي الجهات ولوحة الاتصال.
- `android/app/src/main/java/com/ussdcode/app/domain/`: منطق التحقق من الإدخال، تطبيع الأرقام، المحافظ، والرموز، والتخزين والتسلسل، بلا اعتماد على Android.
- `android/app/src/test/java/com/ussdcode/app/domain/`: اختبارات JUnit لمنطق المجال.
- `android/app/src/main/res/`: الأيقونات والشعارات والأنماط.
- `docs/adr/0001-native-android-under-10mb.md`: سبب الاستبدال وحدود الحجم.

---

## English

A one-screen, Arabic, right-to-left native Android app that builds USSD transfer and balance-enquiry codes for Palestinian mobile wallets and opens the code in the phone dialer. The app does not send the transfer. The user reviews the code and presses Call.

The app is written in Java against Android framework APIs only, with no React Native, Expo, or third-party runtime libraries. That keeps the release APK around **0.2 MB** instead of tens of megabytes while preserving the same behaviour. Version `1.0.0`, Android package `com.ussdcode.app`, `versionCode` `1`.

### Features

- Wallet cards show logos. The selected wallet's brand colour is the only accent.
- Friend or merchant recipient type.
- Validation: the recipient is 10 digits starting with `05` (`059xxxxxxx` or `056xxxxxxx`), and the amount is a whole number greater than 0. Fields accept digits only, and Arabic-Indic digits `٠–٩` are converted to `0–9`. Errors appear inline in Arabic, and Send stays disabled until the input is valid. Completing the recipient moves focus to the amount.
- A code preview. A PIN is always shown as `****`; the eye button reveals or hides only the PIN field.
- JawwalPay balance enquiry.
- An Android phone-number picker that asks for no permission, using the system phone-number picker. Numbers beginning with `+970`, `+972`, `00970`, or `00972` are normalised to `05xxxxxxxx`, and the amount field is focused after picking.
- Recent transfers (الأخيرة): the last 10 transfers the user started, stored on the device. A tap refills the form and leaves the PIN empty. Items can be deleted, the list can be cleared after confirmation, and a star adds the recipient to Favourites.
- Favourites (المفضلة): named recipients, added from the form, from contacts, or by starring a recent transfer. A tap fills only the recipient number. A long-press edits or deletes after confirmation. A duplicate number offers to edit the existing entry.

### Wallets and USSD codes

`{type}` is `1` for a friend and `2` for a merchant. `{recipient}` is the phone number, `{amount}` is the amount, and `{PIN}` is the PIN.

| Wallet | Action | Code |
| --- | --- | --- |
| JawwalPay (جوال باي) | Transfer | `*110*{type}*{recipient}*{amount}*{PIN}#` |
| JawwalPay (جوال باي) | Balance enquiry | `*110*3#` |
| PalPay (بال باي) | Transfer | `*370*{type}*1*{recipient}*{amount}#` |

JawwalPay puts the PIN in the transfer code. PalPay has no PIN field and no balance-enquiry code. The wallet list lives in `android/app/src/main/java/com/ussdcode/app/domain/Catalogue.java`.

### Security and privacy

- The PIN is never stored. It stays in memory while it is typed, autofill is off on that field, the preview masks it as `****`, Recent transfers do not save it, and it is cleared as soon as the dialer opens or the user switches wallets.
- The app never runs a USSD code and never sends money. It opens the dialer with `ACTION_DIAL` and a `tel:` URI with `#` encoded as `%23`; the user presses Call.
- Recent transfers and Favourites stay on the device in `SharedPreferences`, and `android:allowBackup="false"` keeps them out of Google Drive backups.
- No dangerous permissions: `CALL_PHONE`, `READ_CONTACTS`, and `INTERNET` are not requested. Contact picking uses the one-shot system picker.

### Build and test

Requires JDK 17 or newer and the Android SDK with `ANDROID_HOME` (and `JAVA_HOME` if needed).

```bash
cd android
./gradlew testDebugUnitTest
./gradlew verifyReleaseSize
```

`verifyReleaseSize` builds the release APK and fails if it is 10 MB or larger. The APK is written to:

`android/app/build/outputs/apk/release/app-release.apk`

Install it on a phone or emulator:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

The release build is signed with the local debug key so it can be installed directly. Configure your own release signing in `android/app/build.gradle.kts` before publishing to Google Play.

### Project layout

- `android/app/src/main/java/com/ussdcode/app/MainActivity.java`: screen, bottom sheets, storage, and contact-picker/dialer intents.
- `android/app/src/main/java/com/ussdcode/app/domain/`: pure-Java validation, phone normalisation, wallets/codes, and list persistence.
- `android/app/src/test/java/com/ussdcode/app/domain/`: JUnit tests for the domain logic.
- `android/app/src/main/res/`: launcher icons, wallet logos, colours, and styles.
- `docs/adr/0001-native-android-under-10mb.md`: why the runtime was replaced and the size constraint.
