import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import BottomSheet, { SheetHeader, sheetStyles } from './BottomSheet';
import { wallets, type RecipientType } from './catalogue';
import FavouriteForm, { editDraft, offerEdit, type FavouriteDraft } from './FavouriteForm';
import { findFavourite } from './favourites';
import { type Favourites } from './favouriteStore';
import { type RecentTransfer } from './recent';
import { errorColor, ink, line, muted } from './theme';

const typeLabels: Record<RecipientType, string> = {
  friend: 'صديق',
  merchant: 'تاجر',
};

export default function RecentSheet({
  visible,
  recent,
  onSelect,
  onRemove,
  onClear,
  onClose,
  favourites,
}: {
  visible: boolean;
  recent: readonly RecentTransfer[];
  onSelect: (entry: RecentTransfer) => void;
  onRemove: (entry: RecentTransfer) => void;
  onClear: () => void;
  onClose: () => void;
  /** Where ☆ saves a recipient. */
  favourites: Favourites;
}) {
  // Set while ☆ is asking for a name, in place of the list.
  const [draft, setDraft] = useState<FavouriteDraft | null>(null);
  const showList = () => setDraft(null);

  function close(): void {
    showList();
    onClose();
  }

  function favourite({ recipient }: RecentTransfer): void {
    const existing = findFavourite(favourites.list, recipient);
    if (existing) {
      offerEdit(existing, () => setDraft(editDraft(existing)));
    } else {
      setDraft({ name: '', recipient });
    }
  }

  function confirmClear(): void {
    Alert.alert('مسح الكل', 'هل تريد مسح كل الحوالات الأخيرة؟', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'مسح', style: 'destructive', onPress: onClear },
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
          <SheetHeader title="الأخيرة">
            {recent.length > 0 ? (
              <Pressable accessibilityRole="button" onPress={confirmClear} style={styles.clear}>
                <Text style={styles.clearLabel}>مسح الكل</Text>
              </Pressable>
            ) : null}
          </SheetHeader>

          {recent.length === 0 ? (
            <Text style={sheetStyles.empty}>لا توجد حوالات أخيرة بعد</Text>
          ) : (
            <ScrollView style={sheetStyles.list}>
              {recent.map((entry) => (
                <Entry
                  key={JSON.stringify(entry)}
                  entry={entry}
                  saved={findFavourite(favourites.list, entry.recipient) !== undefined}
                  onSelect={onSelect}
                  onRemove={onRemove}
                  onFavourite={favourite}
                />
              ))}
            </ScrollView>
          )}
        </>
      )}
    </BottomSheet>
  );
}

function Entry({
  entry,
  saved,
  onSelect,
  onRemove,
  onFavourite,
}: {
  entry: RecentTransfer;
  /** The recipient is already a favourite. */
  saved: boolean;
  onSelect: (entry: RecentTransfer) => void;
  onRemove: (entry: RecentTransfer) => void;
  onFavourite: (entry: RecentTransfer) => void;
}) {
  const wallet = wallets.find((item) => item.id === entry.walletId);
  const type = entry.recipientType ? typeLabels[entry.recipientType] : undefined;

  return (
    <View style={styles.entry}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[entry.recipient, entry.amount, wallet?.name, type]
          .filter(Boolean)
          .join('، ')}
        onPress={() => onSelect(entry)}
        style={styles.entryMain}
      >
        {wallet ? (
          <Image source={wallet.logo} resizeMode="contain" style={styles.logo} />
        ) : null}
        <View style={styles.details}>
          <Text style={styles.recipient}>{entry.recipient}</Text>
          <Text style={styles.summary}>
            {[`المبلغ: ${entry.amount}`, type].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={saved ? 'محفوظ في المفضلة' : 'إضافة إلى المفضلة'}
        onPress={() => onFavourite(entry)}
        style={styles.action}
      >
        <Ionicons name={saved ? 'star' : 'star-outline'} size={20} color={muted} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`حذف ${entry.recipient}`}
        onPress={() => onRemove(entry)}
        style={styles.action}
      >
        <Ionicons name="trash-outline" size={20} color={muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  clear: {
    height: 48,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  clearLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: errorColor,
    writingDirection: 'rtl',
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: line,
  },
  entryMain: {
    flex: 1,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 64,
    height: 28,
  },
  details: {
    flex: 1,
    alignItems: 'flex-start',
  },
  recipient: {
    fontSize: 16,
    fontWeight: '600',
    color: ink,
    writingDirection: 'ltr',
    fontVariant: ['tabular-nums'],
  },
  summary: {
    fontSize: 13,
    color: muted,
    writingDirection: 'rtl',
  },
  action: {
    width: 44,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
