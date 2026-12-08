import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Linking from 'expo-linking';
import { SafeAreaView } from 'react-native-safe-area-context';

import { buildUssdCode, jawwalPay, type RecipientType } from './catalogue';

const choices: readonly { type: RecipientType; label: string }[] = [
  { type: 'friend', label: 'صديق' },
  { type: 'merchant', label: 'تاجر' },
];

export default function TransferScreen() {
  const [recipientType, setRecipientType] = useState<RecipientType>('friend');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');

  const preview = buildUssdCode(jawwalPay, {
    recipient,
    amount,
    pin: '****',
    recipientType,
  });

  async function sendTransfer(): Promise<void> {
    const code = buildUssdCode(jawwalPay, {
      recipient,
      amount,
      pin,
      recipientType,
    });
    // Android drops everything after a raw # in a tel: URL.
    const url = `tel:${code.replaceAll('#', '%23')}`;

    try {
      await Linking.openURL(url);
    } catch {
      // openURL rejects with an unspecified error, and the message may echo the PIN.
      Alert.alert('تعذر فتح الاتصال', 'لم نتمكن من فتح لوحة الاتصال. حاول مرة أخرى.');
      return;
    }

    setPin('');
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
          <Text style={styles.wallet}>{jawwalPay.name}</Text>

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
                  style={[styles.choice, selected && styles.choiceSelected]}
                >
                  <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>
                    {choice.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <NumericField
            label="رقم المستلم"
            value={recipient}
            onChangeText={setRecipient}
            placeholder="0599123456"
          />
          <NumericField label="المبلغ" value={amount} onChangeText={setAmount} placeholder="50" />
          <NumericField
            label="الرقم السري"
            value={pin}
            onChangeText={setPin}
            placeholder="••••"
            secureTextEntry
          />
        </ScrollView>

        {/* Footer stays above the keyboard so the code and send button are always visible. */}
        <View style={styles.footer}>
          <Text selectable accessibilityLabel="الرمز" style={styles.preview}>
            {`\u2066${preview}\u2069`}
          </Text>
          <Pressable accessibilityRole="button" onPress={sendTransfer} style={styles.send}>
            <Text style={styles.sendLabel}>إرسال</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function NumericField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  secureTextEntry?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8A8378"
        keyboardType="number-pad"
        secureTextEntry={secureTextEntry}
        autoComplete={secureTextEntry ? 'off' : undefined}
        textContentType={secureTextEntry ? 'none' : undefined}
        importantForAutofill={secureTextEntry ? 'no' : 'auto'}
        autoCorrect={false}
      />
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
  wallet: {
    fontSize: 18,
    color: '#5E584F',
    marginBottom: 20,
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
  choiceSelected: {
    backgroundColor: '#146C43',
    borderColor: '#146C43',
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
  send: {
    minHeight: 56,
    borderRadius: 14,
    backgroundColor: '#146C43',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendLabel: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    writingDirection: 'rtl',
  },
});
