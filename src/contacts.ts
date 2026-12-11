import { requireOptionalNativeModule } from 'expo';
import { presentContactPickerAsync } from 'expo-contacts/legacy';
import { Alert, AppState, Platform } from 'react-native';

import { normalisePhone } from './phone';

// The local module in modules/phone-picker. Android only.
const phonePicker = requireOptionalNativeModule<{
  pickPhoneNumber(): Promise<string | null>;
}>('PhonePicker');

// Opens the phone's own contact picker and resolves to the picked number, normalised.
// Resolves to null, leaving the caller's field alone, when nothing was picked.
// `focusTimeout` is how long Android waits for the window focus. With a Modal open the
// focus returns to the modal's window and no event comes, so such callers pass less.
export async function pickContactNumber(focusTimeout = 3000): Promise<string | null> {
  try {
    if (Platform.OS === 'android') {
      return await pickFromPhoneList(focusTimeout);
    }
    return await pickFromContact();
  } catch {
    // Neither picker needs a permission; this covers a refused read or no contacts app.
    Alert.alert('تعذر فتح جهات الاتصال', 'لم نتمكن من الوصول إلى جهات الاتصال. حاول مرة أخرى.');
    return null;
  }
}

// Android's picker lists phone numbers, so the user has already chosen one of several.
async function pickFromPhoneList(focusTimeout: number): Promise<string | null> {
  // The result arrives before the app's window has focus back, and Android opens no
  // keyboard for a field the caller focuses that early. So listen from before the
  // picker opens, and wait. The timeout covers a focus event that never comes.
  let onFocus = () => {};
  const focused = new Promise<void>((resolve) => {
    onFocus = resolve;
  });
  const subscription = AppState.addEventListener('focus', () => onFocus());
  try {
    const number = await phonePicker!.pickPhoneNumber();
    if (number === null) {
      return null;
    }
    await Promise.race([focused, new Promise((resolve) => setTimeout(resolve, focusTimeout))]);
    return normalisePhone(number);
  } finally {
    subscription.remove();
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
