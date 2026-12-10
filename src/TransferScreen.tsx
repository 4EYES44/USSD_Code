import { useRef, useState, type Ref } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import * as Linking from 'expo-linking';
import { SafeAreaView } from 'react-native-safe-area-context';

import { buildBalanceCode, buildUssdCode, wallets, type RecipientType } from './catalogue';
import { ussdTelUrl } from './dial';
import { digitsOnly, recipientJustCompleted, validateTransfer } from './validation';

const choices: readonly { type: RecipientType; label: string }[] = [
  { type: 'friend', label: 'صديق' },
  { type: 'merchant', label: 'تاجر' },
];

export default function TransferScreen() {
  const [walletId, setWalletId] = useState(wallets[0].id);
  const [recipientType, setRecipientType] = useState<RecipientType>('friend');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [touched, setTouched] = useState({ recipient: false, amount: false, pin: false });
  const amountRef = useRef<TextInputInstance>(null);

  const wallet = wallets.find((item) => item.id === walletId) ?? wallets[0];

  function markTouched(field: keyof typeof touched): void {
    setTouched((current) => (current[field] ? current : { ...current, [field]: true }));
  }

  function clearPin(): void {
    setPin('');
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
    <SafeAreaView style={styles.screen}>
      {/* SDK 58 draws edge-to-edge, so Android no longer resizes the window for the
          keyboard; 'padding' lifts the footer above it on both platforms. */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>تحويل سريع</Text>

          <Text style={styles.label}>المحفظة</Text>
          <View style={styles.choices}>
            {wallets.map((item) => {
              const selected = item.id === wallet.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => selectWallet(item.id)}
                  style={[styles.choice, selected && selectedStyle(item.color)]}
                >
                  <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>
                    {item.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {wallet.hasRecipientType ? (
            <>
              <Text style={styles.label}>نوع التحويل</Text>
              <View style={styles.choices}>
                {choices.map((choice) => {
                  const selected = choice.type === recipientType;
                  return (
                    <Pressable
                      key={choice.type}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setRecipientType(choice.type)}
                      style={[styles.choice, selected && selectedStyle(wallet.color)]}
                    >
                      <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>
                        {choice.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          <NumericField
            label="رقم المستلم"
            value={recipient}
            maxLength={10}
            onChangeText={(text) => {
              setRecipient(text);
              markTouched('recipient');
              if (recipientJustCompleted(recipient, text)) {
                amountRef.current?.focus();
              }
            }}
            onBlur={() => markTouched('recipient')}
            placeholder="0599123456"
            error={touched.recipient ? validation.recipient : undefined}
          />
          <NumericField
            label="المبلغ"
            value={amount}
            inputRef={amountRef}
            onChangeText={(text) => {
              setAmount(text);
              markTouched('amount');
            }}
            onBlur={() => markTouched('amount')}
            placeholder="50"
            error={touched.amount ? validation.amount : undefined}
          />
          {wallet.needsPin ? (
            <NumericField
              label="الرقم السري"
              value={pin}
              onChangeText={(text) => {
                setPin(text);
                markTouched('pin');
              }}
              onBlur={() => markTouched('pin')}
              placeholder="••••"
              secureTextEntry
              error={touched.pin ? validation.pin : undefined}
            />
          ) : null}
        </ScrollView>

        {/* Footer stays above the keyboard so the code and send button are always visible. */}
        <View style={styles.footer}>
          <Text selectable accessibilityLabel="الرمز" style={styles.preview}>
            {`\u2066${preview}\u2069`}
          </Text>
          {balanceCode ? (
            <Pressable
              accessibilityRole="button"
              onPress={checkBalance}
              style={[styles.balance, { borderColor: wallet.color }]}
            >
              <Text style={[styles.balanceLabel, { color: wallet.color }]}>الاستعلام عن الرصيد</Text>
            </Pressable>
          ) : null}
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
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function selectedStyle(color: string) {
  return { backgroundColor: color, borderColor: color };
}

function NumericField({
  label,
  value,
  onChangeText,
  onBlur,
  placeholder,
  secureTextEntry = false,
  error,
  inputRef,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur?: () => void;
  placeholder: string;
  secureTextEntry?: boolean;
  error?: string;
  inputRef?: Ref<TextInputInstance>;
  maxLength?: number;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={inputRef}
        style={[styles.input, error ? styles.inputError : null]}
        value={value}
        onChangeText={(text) => onChangeText(digitsOnly(text))}
        onBlur={onBlur}
        placeholder={placeholder}
        placeholderTextColor="#8A8378"
        keyboardType="number-pad"
        maxLength={maxLength}
        secureTextEntry={secureTextEntry}
        autoComplete={secureTextEntry ? 'off' : undefined}
        textContentType={secureTextEntry ? 'none' : undefined}
        importantForAutofill={secureTextEntry ? 'no' : 'auto'}
        autoCorrect={false}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F1EA',
    direction: 'rtl',
  },
  flex: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#E4DDD2',
    backgroundColor: '#F4F1EA',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1C1915',
  },
  label: {
    fontSize: 15,
    color: '#5E584F',
    marginTop: 12,
    marginBottom: 8,
  },
  choices: {
    flexDirection: 'row',
    gap: 10,
  },
  choice: {
    flex: 1,
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E4DDD2',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceLabel: {
    fontSize: 18,
    color: '#1C1915',
    writingDirection: 'rtl',
  },
  choiceLabelSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  field: {
    marginTop: 4,
  },
  input: {
    minHeight: 56,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E4DDD2',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    fontSize: 20,
    color: '#1C1915',
    textAlign: 'right',
    writingDirection: 'ltr',
  },
  inputError: {
    borderColor: '#9B2C2C',
  },
  error: {
    marginTop: 6,
    fontSize: 14,
    color: '#9B2C2C',
    writingDirection: 'rtl',
  },
  preview: {
    minHeight: 56,
    borderRadius: 14,
    backgroundColor: '#1C1915',
    color: '#F4F1EA',
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 18,
    textAlign: 'center',
  },
  balance: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceLabel: {
    fontSize: 18,
    fontWeight: '600',
    writingDirection: 'rtl',
  },
  send: {
    minHeight: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.4,
  },
  sendLabel: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    writingDirection: 'rtl',
  },
});
