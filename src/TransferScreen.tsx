import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
  type TextInputInstance,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { buildBalanceCode, buildUssdCode, wallets, type RecipientType } from './catalogue';
import { pickContactNumber } from './contacts';
import { ussdTelUrl } from './dial';
import { type Favourite } from './favourites';
import FavouritesSheet from './FavouritesSheet';
import { useFavourites } from './favouriteStore';
import { type RecentTransfer } from './recent';
import RecentSheet from './RecentSheet';
import { useRecentTransfers } from './recentStore';
import { card, errorColor, ink, line, muted, placeholderColor } from './theme';
import { digitsOnly, recipientJustCompleted, validateTransfer } from './validation';

const appName = 'USSD Code';

const canvas = '#F3F4F6';

const fieldHeight = 48;
const iconSize = 20;

const choices: readonly { type: RecipientType; label: string }[] = [
  { type: 'friend', label: 'صديق' },
  { type: 'merchant', label: 'تاجر' },
];

type FieldName = 'recipient' | 'amount' | 'pin';

export default function TransferScreen() {
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [walletId, setWalletId] = useState(wallets[0].id);
  const [recipientType, setRecipientType] = useState<RecipientType>('friend');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [pinVisible, setPinVisible] = useState(false);
  const [touched, setTouched] = useState({ recipient: false, amount: false, pin: false });
  const [focused, setFocused] = useState<FieldName | null>(null);
  const [openSheet, setOpenSheet] = useState<'recent' | 'favourites' | null>(null);
  const recentTransfers = useRecentTransfers();
  const favourites = useFavourites();
  const amountRef = useRef<TextInputInstance>(null);
  // Set while a sheet opens, so the blur it causes doesn't flag an empty field.
  const sheetOpening = useRef(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const fieldOffset = useRef<Partial<Record<FieldName, number>>>({});

  const wallet = wallets.find((item) => item.id === walletId) ?? wallets[0];

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function markTouched(field: keyof typeof touched): void {
    setTouched((current) => (current[field] ? current : { ...current, [field]: true }));
  }

  function blurTouched(field: keyof typeof touched): void {
    if (!sheetOpening.current) {
      markTouched(field);
    }
  }

  function clearPin(): void {
    setPin('');
    setPinVisible(false);
    setTouched((current) => ({ ...current, pin: false }));
  }

  function selectWallet(nextId: string): void {
    if (nextId === wallet.id) {
      return;
    }
    setWalletId(nextId);
    clearPin();
  }

  function transferWith(pinValue: string | undefined) {
    return {
      recipient,
      amount,
      pin: wallet.needsPin ? pinValue : undefined,
      recipientType: wallet.hasRecipientType ? recipientType : undefined,
    };
  }

  const preview = buildUssdCode(wallet, transferWith(wallet.needsPin ? '****' : undefined));
  const validation = validateTransfer(wallet, { recipient, amount, pin });
  const balanceCode = buildBalanceCode(wallet);
  const recipientError = touched.recipient ? validation.recipient : undefined;
  const amountError = touched.amount ? validation.amount : undefined;
  const pinError = touched.pin ? validation.pin : undefined;

  async function openDialer(code: string): Promise<boolean> {
    try {
      await Linking.openURL(ussdTelUrl(code));
      return true;
    } catch {
      // openURL rejects with an unspecified error, and the message may echo the PIN.
      Alert.alert('تعذر فتح الاتصال', 'لم نتمكن من فتح لوحة الاتصال. حاول مرة أخرى.');
      return false;
    }
  }

  async function sendTransfer(): Promise<void> {
    if (!validation.valid) {
      return;
    }

    const opened = await openDialer(buildUssdCode(wallet, transferWith(pin)));
    if (opened) {
      recentTransfers.record({
        walletId: wallet.id,
        recipient,
        amount,
        recipientType: wallet.hasRecipientType ? recipientType : undefined,
      });
      clearPin();
    }
  }

  function showSheet(sheet: 'recent' | 'favourites'): void {
    sheetOpening.current = true;
    Keyboard.dismiss();
    setOpenSheet(sheet);
  }

  function closeSheet(): void {
    sheetOpening.current = false;
    setOpenSheet(null);
  }

  // The PIN is never saved, so a refill always leaves it empty, even on the same wallet.
  function refill(entry: RecentTransfer): void {
    setWalletId(entry.walletId);
    if (entry.recipientType) {
      setRecipientType(entry.recipientType);
    }
    setRecipient(entry.recipient);
    setAmount(entry.amount);
    clearPin();
    setTouched({ recipient: false, amount: false, pin: false });
    closeSheet();
  }

  // A favourite is only a recipient: wallet, amount and type stay as they are.
  function fillRecipient(favourite: Favourite): void {
    setRecipient(favourite.recipient);
    setTouched((current) => ({ ...current, recipient: false }));
    closeSheet();
  }

  async function pickRecipient(): Promise<void> {
    const number = await pickContactNumber();
    if (number === null) {
      return;
    }
    setRecipient(number);
    markTouched('recipient');
    if (recipientJustCompleted('', number)) {
      amountRef.current?.focus();
    }
  }

  async function checkBalance(): Promise<void> {
    if (!balanceCode) {
      return;
    }
    await openDialer(balanceCode);
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {/* SDK 58 draws edge-to-edge, so Android no longer resizes the window for the
          keyboard. 'padding' lifts this column above it. Bottom inset is added only
          while the keyboard is closed so it does not stack on the keyboard height. */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: keyboardOpen ? 4 : Math.max(insets.bottom, 4) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.headerTitle}>
              {appName}
            </Text>
          </View>

          <View style={styles.walletRow}>
            {wallets.map((item) => {
              const selected = item.id === wallet.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={item.name}
                  onPress={() => selectWallet(item.id)}
                  style={[
                    styles.walletCard,
                    selected && [styles.walletCardSelected, { borderColor: item.color }],
                  ]}
                >
                  <Image source={item.logo} resizeMode="contain" style={styles.walletLogo} />
                  {selected ? (
                    <View style={[styles.walletBadge, { backgroundColor: item.color }]}>
                      <Icon name="checkmark" size={12} color={card} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <View
            onLayout={(event) => {
              fieldOffset.current.recipient = event.nativeEvent.layout.y;
            }}
          >
            <View style={styles.row}>
              <IconField
                icon="call-outline"
                accessibilityLabel="رقم الجوال"
                placeholder="رقم الجوال"
                value={recipient}
                // A picked contact number may be too long: show all of it, not a cut-off
                // copy that looks valid.
                maxLength={Math.max(10, recipient.length)}
                accent={wallet.color}
                focused={focused === 'recipient'}
                invalid={recipientError !== undefined}
                onFocus={() => {
                  setFocused('recipient');
                  const y = fieldOffset.current.recipient ?? 0;
                  scrollRef.current?.scrollTo({ y: Math.max(0, y - 4), animated: true });
                }}
                onBlur={() => {
                  setFocused((current) => (current === 'recipient' ? null : current));
                  blurTouched('recipient');
                }}
                onChangeText={(text) => {
                  setRecipient(text);
                  markTouched('recipient');
                  if (recipientJustCompleted(recipient, text)) {
                    amountRef.current?.focus();
                  }
                }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="جهات الاتصال"
                onPress={pickRecipient}
                style={styles.contacts}
              >
                <Icon name="person-outline" />
              </Pressable>
            </View>
            {recipientError ? <Text style={styles.error}>{recipientError}</Text> : null}
          </View>

          <View
            onLayout={(event) => {
              fieldOffset.current.amount = event.nativeEvent.layout.y;
            }}
          >
            <View style={styles.row}>
              <IconField
                icon="cash-outline"
                accessibilityLabel="قيمة الحوالة"
                placeholder="قيمة الحوالة"
                value={amount}
                inputRef={amountRef}
                accent={wallet.color}
                focused={focused === 'amount'}
                invalid={amountError !== undefined}
                onFocus={() => {
                  setFocused('amount');
                  const y = fieldOffset.current.amount ?? 0;
                  scrollRef.current?.scrollTo({ y: Math.max(0, y - 4), animated: true });
                }}
                onBlur={() => {
                  setFocused((current) => (current === 'amount' ? null : current));
                  blurTouched('amount');
                }}
                onChangeText={(text) => {
                  setAmount(text);
                  markTouched('amount');
                }}
              />
              {wallet.hasRecipientType ? (
                <View accessibilityRole="radiogroup" style={styles.toggle}>
                  {choices.map((choice) => {
                    const selected = choice.type === recipientType;
                    return (
                      <Pressable
                        key={choice.type}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => setRecipientType(choice.type)}
                        // Reaches over the toggle's border and padding to a full-height target.
                        hitSlop={{ top: 3, bottom: 3 }}
                        style={[styles.segment, selected && { backgroundColor: wallet.color }]}
                      >
                        <Text style={[styles.segmentLabel, selected && styles.segmentLabelSelected]}>
                          {choice.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>
            {amountError ? <Text style={styles.error}>{amountError}</Text> : null}
          </View>

          {wallet.needsPin ? (
            <View
              onLayout={(event) => {
                fieldOffset.current.pin = event.nativeEvent.layout.y;
              }}
            >
              <IconField
                icon="lock-closed-outline"
                accessibilityLabel="كلمة السر"
                placeholder="كلمة السر"
                value={pin}
                accent={wallet.color}
                focused={focused === 'pin'}
                invalid={pinError !== undefined}
                sensitive
                secureTextEntry={!pinVisible}
                onFocus={() => {
                  setFocused('pin');
                  const y = fieldOffset.current.pin ?? 0;
                  scrollRef.current?.scrollTo({ y: Math.max(0, y - 4), animated: true });
                }}
                onBlur={() => {
                  setFocused((current) => (current === 'pin' ? null : current));
                  blurTouched('pin');
                }}
                onChangeText={(text) => {
                  setPin(text);
                  markTouched('pin');
                }}
                trailing={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={pinVisible ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                    onPress={() => setPinVisible((current) => !current)}
                    style={styles.eye}
                  >
                    <Icon name={pinVisible ? 'eye-off-outline' : 'eye-outline'} />
                  </Pressable>
                }
              />
              {pinError ? <Text style={styles.error}>{pinError}</Text> : null}
            </View>
          ) : null}

          <Text selectable accessibilityLabel="الرمز" numberOfLines={1} style={styles.preview}>
            {`\u2066${preview}\u2069`}
          </Text>

          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !validation.valid }}
              disabled={!validation.valid}
              onPress={sendTransfer}
              style={[
                styles.send,
                { backgroundColor: wallet.color },
                !validation.valid && styles.sendDisabled,
              ]}
            >
              <Text style={styles.sendLabel}>إرسال</Text>
            </Pressable>
            {balanceCode ? (
              <Pressable accessibilityRole="button" onPress={checkBalance} style={styles.balance}>
                <Text style={styles.balanceLabel}>فحص الرصيد</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="المفضلة"
              onPress={() => showSheet('favourites')}
              style={styles.listButton}
            >
              <Text style={styles.listLabel}>المفضلة</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="الأخيرة"
              onPress={() => showSheet('recent')}
              style={styles.listButton}
            >
              <Text style={styles.listLabel}>الأخيرة</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <RecentSheet
        visible={openSheet === 'recent'}
        recent={recentTransfers.recent}
        onSelect={refill}
        onRemove={recentTransfers.remove}
        onClear={recentTransfers.clear}
        onClose={closeSheet}
        favourites={favourites}
      />
      <FavouritesSheet
        visible={openSheet === 'favourites'}
        favourites={favourites}
        onSelect={fillRecipient}
        onClose={closeSheet}
      />
    </SafeAreaView>
  );
}

function IconField({
  icon,
  accessibilityLabel,
  value,
  onChangeText,
  onBlur,
  onFocus,
  placeholder,
  secureTextEntry = false,
  sensitive = false,
  invalid = false,
  focused = false,
  accent,
  inputRef,
  maxLength,
  trailing,
}: {
  icon: IconName;
  accessibilityLabel: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur?: () => void;
  onFocus?: () => void;
  placeholder: string;
  secureTextEntry?: boolean;
  sensitive?: boolean;
  invalid?: boolean;
  focused?: boolean;
  accent: string;
  inputRef?: Ref<TextInputInstance>;
  maxLength?: number;
  trailing?: ReactNode;
}) {
  const borderColor = invalid ? errorColor : focused ? accent : line;

  return (
    <View style={[styles.field, { borderColor }]}>
      <Icon name={icon} />
      <TextInput
        ref={inputRef}
        accessibilityLabel={accessibilityLabel}
        style={styles.input}
        value={value}
        onChangeText={(text) => onChangeText(digitsOnly(text))}
        onBlur={onBlur}
        onFocus={onFocus}
        placeholder={placeholder}
        placeholderTextColor={placeholderColor}
        keyboardType="number-pad"
        maxLength={maxLength}
        secureTextEntry={secureTextEntry}
        cursorColor={accent}
        selectionColor={accent}
        autoComplete={sensitive ? 'off' : undefined}
        textContentType={sensitive ? 'none' : undefined}
        importantForAutofill={sensitive ? 'no' : 'auto'}
        autoCorrect={false}
      />
      {trailing}
    </View>
  );
}

type IconName = ComponentProps<typeof Ionicons>['name'];

// Decorative: the input or button around each icon carries the accessibility label.
function Icon({
  name,
  size = iconSize,
  color = muted,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return (
    <Ionicons
      name={name}
      size={size}
      color={color}
      // The glyph is a private-use character, which a screen reader must not read out.
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: canvas,
    direction: 'rtl',
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 12,
    gap: 9,
  },
  header: {
    height: 44,
    marginBottom: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: ink,
    writingDirection: 'ltr',
  },
  walletRow: {
    flexDirection: 'row',
    gap: 8,
  },
  walletCard: {
    flex: 1,
    height: fieldHeight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: line,
    backgroundColor: card,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // One less padding makes up for the wider border, so the logo keeps its size.
  walletCardSelected: {
    borderWidth: 2,
    paddingHorizontal: 15,
  },
  // 'contain' keeps the aspect ratio: a squarer logo fills the height, a wide one
  // fills the width and ends up shorter, which keeps the two looking balanced.
  walletLogo: {
    width: '100%',
    height: 36,
  },
  // Sits over the corner so it never covers a wide logo.
  walletBadge: {
    position: 'absolute',
    top: -7,
    end: -5,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  field: {
    flex: 1,
    height: fieldHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: card,
  },
  input: {
    flex: 1,
    height: fieldHeight - 2,
    paddingVertical: 0,
    fontSize: 16,
    color: ink,
    textAlign: 'right',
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
    width: fieldHeight,
    height: fieldHeight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: line,
    backgroundColor: card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggle: {
    width: 124,
    height: fieldHeight,
    flexDirection: 'row',
    backgroundColor: card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: line,
    padding: 2,
    gap: 2,
  },
  segment: {
    flex: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: {
    fontSize: 14,
    color: ink,
    writingDirection: 'rtl',
  },
  segmentLabelSelected: {
    color: card,
    fontWeight: '700',
  },
  eye: {
    width: fieldHeight,
    height: fieldHeight - 2,
    // The target takes over the field's end padding.
    marginEnd: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: line,
    backgroundColor: card,
    color: ink,
    paddingHorizontal: 8,
    paddingVertical: 0,
    fontSize: 14,
    lineHeight: 30,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  send: {
    flex: 1,
    height: fieldHeight,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.4,
  },
  sendLabel: {
    color: card,
    fontSize: 17,
    fontWeight: '700',
    writingDirection: 'rtl',
  },
  balance: {
    flex: 1,
    height: fieldHeight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: line,
    backgroundColor: card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: ink,
    writingDirection: 'rtl',
  },
  listButton: {
    flex: 1,
    height: fieldHeight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: line,
    backgroundColor: card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: ink,
    writingDirection: 'rtl',
  },
});
