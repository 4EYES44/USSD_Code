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
import { ussdTelUrl } from './dial';
import { digitsOnly, recipientJustCompleted, validateTransfer } from './validation';

const appName = 'USSD Code';

const ink = '#1C1917';
const muted = '#6B7280';
const line = '#E6E8EC';
const card = '#FFFFFF';
const canvas = '#F3F4F6';
const errorColor = '#9B2C2C';
const placeholderColor = '#9CA3AF';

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
  const amountRef = useRef<TextInputInstance>(null);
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
      clearPin();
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
                  onPress={() => selectWallet(item.id)}
                  style={[styles.walletCard, selected && selectedStyle(item.color)]}
                >
                  <Text style={[styles.walletName, selected && styles.walletNameSelected]}>
                    {item.name}
                  </Text>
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
                maxLength={10}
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
                  markTouched('recipient');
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
                accessibilityState={{ disabled: true }}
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
                  markTouched('amount');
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
                  markTouched('pin');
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
                <Text style={styles.balanceLabel}>الرصيد</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="المفضلة"
              accessibilityState={{ disabled: true }}
              style={styles.listButton}
            >
              <Text style={styles.listLabel}>المفضلة</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="الأخيرة"
              accessibilityState={{ disabled: true }}
              style={styles.listButton}
            >
              <Text style={styles.listLabel}>الأخيرة</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function selectedStyle(color: string) {
  return { backgroundColor: color, borderColor: color };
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
function Icon({ name }: { name: IconName }) {
  return (
    <Ionicons
      name={name}
      size={iconSize}
      color={muted}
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
    gap: 10,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletName: {
    fontSize: 16,
    fontWeight: '600',
    color: ink,
    writingDirection: 'rtl',
  },
  walletNameSelected: {
    color: card,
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
