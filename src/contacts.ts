import { requireOptionalNativeModule } from 'expo';
import { presentContactPickerAsync } from 'expo-contacts/legacy';
import { Alert, Platform } from 'react-native';

import { normalisePhone } from './phone';

// The local module in modules/phone-picker. Android only.
const phonePicker = requireOptionalNativeModule<{
  pickPhoneNumber(): Promise<string | null>;
}>('PhonePicker');

// Opens the phone's own contact picker and resolves to the picked number, normalised.
// Resolves to null, leaving the caller's field alone, when nothing was picked.
export async function pickContactNumber(): Promise<string | null> {
  try {
    if (Platform.OS === 'android') {
      // This picker lists phone numbers, so the user has already chosen one of several.
      const number = await phonePicker!.pickPhoneNumber();
      return number === null ? null : normalisePhone(number);
    }
    return await pickFromContact();
  } catch {
    Alert.alert('تعذر الوصول إلى جهات الاتصال', 'تحقق من إذن جهات الاتصال ثم حاول مرة أخرى.');
    return null;
  }
}

// iOS picks a whole contact (no permission needed), which may hold several numbers.
async function pickFromContact(): Promise<string | null> {
  const contact = await presentContactPickerAsync();
  if (!contact) {
    return null;
  }

  const numbers = [
    ...new Set(
      (contact.phoneNumbers ?? []).flatMap(({ number }) =>
        number ? [normalisePhone(number)] : [],
      ),
    ),
  ];
  if (numbers.length === 0) {
    Alert.alert('لا يوجد رقم', 'جهة الاتصال لا تحتوي على رقم هاتف.');
    return null;
  }
  return numbers.length === 1 ? numbers[0] : chooseNumber(numbers);
}

function chooseNumber(numbers: readonly string[]): Promise<string | null> {
  return new Promise((resolve) => {
    Alert.alert('اختر الرقم', undefined, [
      ...numbers.map((number) => ({ text: number, onPress: () => resolve(number) })),
      { text: 'إلغاء', style: 'cancel' as const, onPress: () => resolve(null) },
    ]);
  });
}
