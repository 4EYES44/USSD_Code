import { useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { SheetHeader, sheetStyles } from './BottomSheet';
import { pickContactNumber } from './contacts';
import { findFavourite, validateFavourite, type Favourite } from './favourites';
import { type Favourites } from './favouriteStore';
import { card, errorColor, ink, line, muted, placeholderColor } from './theme';
import { digitsOnly } from './validation';

/** What the form starts with. `editing` is the saved number of the favourite changed. */
export type FavouriteDraft = Favourite & { editing?: string };

export function editDraft(favourite: Favourite): FavouriteDraft {
  return { ...favourite, editing: favourite.recipient };
}

/** Add or edit one favourite. Give it a new `key` to start over from another draft. */
export default function FavouriteForm({
  draft,
  favourites,
  onEditExisting,
  onDone,
}: {
  draft: FavouriteDraft;
  favourites: Favourites;
  /** The number typed is already saved, and the user chose to edit that favourite. */
  onEditExisting: (existing: Favourite) => void;
  onDone: () => void;
}) {
  const [name, setName] = useState(draft.name);
  const [recipient, setRecipient] = useState(draft.recipient);
  const [submitted, setSubmitted] = useState(false);
  const nameRef = useRef<TextInputInstance>(null);
  const validation = validateFavourite({ name, recipient });
  const nameError = submitted ? validation.name : undefined;
  const recipientError = submitted ? validation.recipient : undefined;

  function save(): void {
    setSubmitted(true);
    if (!validation.valid) {
      return;
    }
    const existing = findFavourite(favourites.list, recipient);
    if (existing && recipient !== draft.editing) {
      offerEdit(existing, () => onEditExisting(existing));
      return;
    }
    if (draft.editing === undefined) {
      favourites.add({ name, recipient });
    } else {
      favourites.update(draft.editing, { name, recipient });
    }
    onDone();
  }

  async function pickNumber(): Promise<void> {
    const number = await pickContactNumber(500);
    if (number === null) {
      return;
    }
    setRecipient(number);
    if (name.trim() === '') {
      // It may still count as focused, with no keyboard: focus it afresh.
      nameRef.current?.blur();
      nameRef.current?.focus();
    }
  }

  return (
    <ScrollView
      style={sheetStyles.list}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <SheetHeader title={draft.editing === undefined ? 'إضافة مفضلة' : 'تعديل المفضلة'} />
      <View style={styles.form}>
        <View>
          <View style={[styles.field, nameError !== undefined && styles.invalid]}>
            <TextInput
              ref={nameRef}
              accessibilityLabel="الاسم"
              placeholder="الاسم"
              placeholderTextColor={placeholderColor}
              style={[styles.input, styles.nameInput]}
              value={name}
              onChangeText={setName}
              autoFocus={draft.name === ''}
              maxLength={40}
              returnKeyType="done"
              onSubmitEditing={save}
            />
          </View>
          {nameError ? <Text style={styles.error}>{nameError}</Text> : null}
        </View>

        <View>
          <View style={styles.row}>
            <View style={[styles.field, recipientError !== undefined && styles.invalid]}>
              <TextInput
                accessibilityLabel="رقم الجوال"
                placeholder="رقم الجوال"
                placeholderTextColor={placeholderColor}
                style={[styles.input, styles.numberInput]}
                value={recipient}
                onChangeText={(text) => setRecipient(digitsOnly(text))}
                keyboardType="number-pad"
                // A picked contact number may be too long: show all of it.
                maxLength={Math.max(10, recipient.length)}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="جهات الاتصال"
              onPress={pickNumber}
              style={styles.contacts}
            >
              <Ionicons name="person-outline" size={20} color={muted} />
            </Pressable>
          </View>
          {recipientError ? <Text style={styles.error}>{recipientError}</Text> : null}
        </View>

        <View style={styles.row}>
          <Pressable accessibilityRole="button" onPress={save} style={styles.save}>
            <Text style={styles.saveLabel}>حفظ</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onDone} style={styles.cancel}>
            <Text style={styles.cancelLabel}>إلغاء</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

/** Tells the user the number is already saved and offers to edit that favourite. */
export function offerEdit(existing: Favourite, onEdit: () => void): void {
  Alert.alert('الرقم محفوظ', `هذا الرقم محفوظ باسم «${existing.name}». هل تريد تعديله؟`, [
    { text: 'إلغاء', style: 'cancel' },
    { text: 'تعديل', onPress: onEdit },
  ]);
}

const styles = StyleSheet.create({
  form: {
    gap: 9,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  field: {
    flexGrow: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: line,
  },
  invalid: {
    borderColor: errorColor,
  },
  input: {
    flex: 1,
    height: 46,
    paddingVertical: 0,
    fontSize: 16,
    color: ink,
    textAlign: 'right',
  },
  nameInput: {
    writingDirection: 'rtl',
  },
  numberInput: {
    writingDirection: 'ltr',
  },
  error: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
    color: errorColor,
    writingDirection: 'rtl',
  },
  contacts: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  save: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    backgroundColor: ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveLabel: {
    color: card,
    fontSize: 16,
    fontWeight: '700',
    writingDirection: 'rtl',
  },
  cancel: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelLabel: {
    color: ink,
    fontSize: 16,
    fontWeight: '600',
    writingDirection: 'rtl',
  },
});
