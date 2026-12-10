import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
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

const fieldHeight = 40;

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
                glyph="phone"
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
                <Glyph name="person" />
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
                glyph="amount"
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
                glyph="lock"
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
                    hitSlop={8}
                    onPress={() => setPinVisible((current) => !current)}
                    style={styles.eye}
                  >
                    <Glyph name={pinVisible ? 'eyeOff' : 'eye'} />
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
  glyph,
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
  glyph: GlyphName;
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
      <Glyph name={glyph} />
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

type GlyphName = 'phone' | 'amount' | 'lock' | 'person' | 'eye' | 'eyeOff';

function Glyph({ name }: { name: GlyphName }) {
  if (name === 'phone') {
    return (
      <View style={styles.glyph}>
        <View style={styles.phone}>
          <View style={styles.phoneEar} />
        </View>
      </View>
    );
  }
  if (name === 'amount') {
    return (
      <View style={styles.glyph}>
        <View style={styles.note}>
          <View style={styles.noteHole} />
        </View>
      </View>
    );
  }
  if (name === 'lock') {
    return (
      <View style={styles.glyph}>
        <View style={styles.lock}>
          <View style={styles.shackle} />
          <View style={styles.lockBody} />
        </View>
      </View>
    );
  }
  if (name === 'person') {
    return (
      <View style={styles.glyph}>
        <View style={styles.head} />
        <View style={styles.shoulders} />
      </View>
    );
  }
  return (
    <View style={styles.glyph}>
      <View style={styles.eyeShape}>
        <View style={styles.pupil} />
      </View>
      {name === 'eyeOff' ? <View style={styles.eyeSlash} /> : null}
    </View>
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
    gap: 6,
  },
  header: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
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
    fontSize: 15,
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
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: card,
  },
  input: {
    flex: 1,
    height: fieldHeight,
    paddingVertical: 0,
    fontSize: 15,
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
    fontSize: 13,
    color: ink,
    writingDirection: 'rtl',
  },
  segmentLabelSelected: {
    color: card,
    fontWeight: '700',
  },
  eye: {
    width: 28,
    height: fieldHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: line,
    backgroundColor: card,
    color: ink,
    paddingHorizontal: 8,
    paddingVertical: 0,
    fontSize: 13,
    lineHeight: 26,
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
    fontSize: 16,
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
    fontSize: 15,
    fontWeight: '600',
    color: ink,
    writingDirection: 'rtl',
  },
  listButton: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: line,
    backgroundColor: card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: ink,
    writingDirection: 'rtl',
  },
  glyph: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phone: {
    width: 11,
    height: 16,
    borderRadius: 2.5,
    borderWidth: 1.5,
    borderColor: muted,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 1.5,
  },
  phoneEar: {
    width: 4,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: muted,
  },
  note: {
    width: 16,
    height: 11,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteHole: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    borderWidth: 1.5,
    borderColor: muted,
  },
  lock: {
    alignItems: 'center',
  },
  shackle: {
    width: 8,
    height: 5,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    borderColor: muted,
  },
  lockBody: {
    width: 12,
    height: 8,
    borderRadius: 2,
    backgroundColor: muted,
    marginTop: -1,
  },
  head: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: muted,
  },
  shoulders: {
    width: 12,
    height: 5,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    backgroundColor: muted,
    marginTop: 1,
  },
  eyeShape: {
    width: 16,
    height: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pupil: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: muted,
  },
  eyeSlash: {
    position: 'absolute',
    width: 16,
    height: 1.5,
    backgroundColor: muted,
    transform: [{ rotate: '-32deg' }],
  },
});
