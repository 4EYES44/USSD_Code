import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import BottomSheet, { SheetHeader, sheetStyles } from './BottomSheet';
import FavouriteForm, { editDraft, type FavouriteDraft } from './FavouriteForm';
import { type Favourite } from './favourites';
import { type Favourites } from './favouriteStore';
import { ink, line, muted } from './theme';

export default function FavouritesSheet({
  visible,
  favourites,
  onSelect,
  onClose,
}: {
  visible: boolean;
  favourites: Favourites;
  onSelect: (favourite: Favourite) => void;
  onClose: () => void;
}) {
  // null shows the list.
  const [draft, setDraft] = useState<FavouriteDraft | null>(null);
  const showList = () => setDraft(null);

  function close(): void {
    showList();
    onClose();
  }

  function showActions(favourite: Favourite): void {
    Alert.alert(
      favourite.name,
      favourite.recipient,
      [
        { text: 'إلغاء', style: 'cancel' },
        { text: 'حذف', style: 'destructive', onPress: () => confirmRemove(favourite) },
        { text: 'تعديل', onPress: () => setDraft(editDraft(favourite)) },
      ],
      { cancelable: true },
    );
  }

  function confirmRemove(favourite: Favourite): void {
    Alert.alert('حذف من المفضلة', `هل تريد حذف «${favourite.name}»؟`, [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => favourites.remove(favourite.recipient),
      },
    ]);
  }

  return (
    <BottomSheet visible={visible} onClose={close} onBack={draft ? showList : close}>
      {draft ? (
        <FavouriteForm
          key={draft.editing ?? ''}
          draft={draft}
          favourites={favourites}
          onEditExisting={(existing) => setDraft(editDraft(existing))}
          onDone={showList}
        />
      ) : (
        <>
          <SheetHeader title="المفضلة">
            <Pressable
              accessibilityRole="button"
              onPress={() => setDraft({ name: '', recipient: '' })}
              style={styles.add}
            >
              <Text style={styles.addLabel}>إضافة</Text>
            </Pressable>
          </SheetHeader>
          {favourites.list.length === 0 ? (
            <Text style={sheetStyles.empty}>
              لا توجد مفضلة بعد. اضغط «إضافة»، أو ☆ بجانب حوالة في «الأخيرة».
            </Text>
          ) : (
            <ScrollView style={sheetStyles.list}>
              {favourites.list.map((favourite) => (
                <Pressable
                  key={favourite.recipient}
                  accessibilityRole="button"
                  accessibilityLabel={`${favourite.name}، ${favourite.recipient}`}
                  accessibilityHint="اضغط مطولاً للتعديل أو الحذف"
                  onPress={() => onSelect(favourite)}
                  onLongPress={() => showActions(favourite)}
                  style={styles.entry}
                >
                  <Text numberOfLines={1} style={styles.name}>
                    {favourite.name}
                  </Text>
                  <Text style={styles.recipient}>{favourite.recipient}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  add: {
    height: 48,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  addLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: ink,
    writingDirection: 'rtl',
  },
  entry: {
    minHeight: 56,
    paddingVertical: 6,
    alignItems: 'flex-start',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: line,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: ink,
  },
  recipient: {
    fontSize: 13,
    color: muted,
    writingDirection: 'ltr',
    fontVariant: ['tabular-nums'],
  },
});
