import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { wallets, type RecipientType } from './catalogue';
import { type RecentTransfer } from './recent';

const ink = '#1C1917';
const muted = '#6B7280';
const line = '#E6E8EC';
const card = '#FFFFFF';
const errorColor = '#9B2C2C';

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
  onFavourite,
}: {
  visible: boolean;
  recent: readonly RecentTransfer[];
  onSelect: (entry: RecentTransfer) => void;
  onRemove: (entry: RecentTransfer) => void;
  onClear: () => void;
  onClose: () => void;
  /** Hook for favourites (#16). The ☆ stays hidden until this is passed. */
  onFavourite?: (entry: RecentTransfer) => void;
}) {
  const insets = useSafeAreaInsets();

  function confirmClear(): void {
    Alert.alert('مسح الكل', 'هل تريد مسح كل الحوالات الأخيرة؟', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'مسح', style: 'destructive', onPress: onClear },
    ]);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      {/* A modal is its own window, so it sets the direction again. */}
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="إغلاق"
          onPress={onClose}
          style={styles.backdrop}
        />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              الأخيرة
            </Text>
            {recent.length > 0 ? (
              <Pressable accessibilityRole="button" onPress={confirmClear} style={styles.clear}>
                <Text style={styles.clearLabel}>مسح الكل</Text>
              </Pressable>
            ) : null}
          </View>

          {recent.length === 0 ? (
            <Text style={styles.empty}>لا توجد حوالات أخيرة بعد</Text>
          ) : (
            <ScrollView style={styles.list}>
              {recent.map((entry) => (
                <Entry
                  key={JSON.stringify(entry)}
                  entry={entry}
                  onSelect={onSelect}
                  onRemove={onRemove}
                  onFavourite={onFavourite}
                />
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

function Entry({
  entry,
  onSelect,
  onRemove,
  onFavourite,
}: {
  entry: RecentTransfer;
  onSelect: (entry: RecentTransfer) => void;
  onRemove: (entry: RecentTransfer) => void;
  onFavourite?: (entry: RecentTransfer) => void;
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
      {onFavourite ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="إضافة إلى المفضلة"
          onPress={() => onFavourite(entry)}
          style={styles.action}
        >
          <Ionicons name="star-outline" size={20} color={muted} />
        </Pressable>
      ) : null}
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
  root: {
    flex: 1,
    justifyContent: 'flex-end',
    direction: 'rtl',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  sheet: {
    maxHeight: '75%',
    backgroundColor: card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  header: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: ink,
    writingDirection: 'rtl',
  },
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
  empty: {
    paddingVertical: 32,
    textAlign: 'center',
    fontSize: 15,
    color: muted,
    writingDirection: 'rtl',
  },
  list: {
    flexGrow: 0,
    flexShrink: 1,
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
