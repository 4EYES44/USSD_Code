import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { card, ink, muted } from './theme';

export default function BottomSheet({
  visible,
  onClose,
  onBack = onClose,
  children,
}: {
  visible: boolean;
  /** Tapping outside the sheet. */
  onClose: () => void;
  /** The system back button. */
  onBack?: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onBack}
      statusBarTranslucent
      navigationBarTranslucent
    >
      {/* A modal is its own window, so it sets the direction again, and lifts itself
          above the keyboard. */}
      <KeyboardAvoidingView style={styles.root} behavior="padding">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="إغلاق"
          onPress={onClose}
          style={styles.backdrop}
        />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SheetHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export const sheetStyles = StyleSheet.create({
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
});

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
});
