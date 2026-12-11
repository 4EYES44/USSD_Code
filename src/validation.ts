import type { Wallet } from './catalogue';

export type TransferFields = {
  recipient: string;
  amount: string;
  pin: string;
};

export type TransferValidation = {
  recipient?: string;
  amount?: string;
  pin?: string;
  valid: boolean;
};

const recipientRequired = 'رقم المستلم مطلوب';
const recipientFormat = 'يجب أن يتكون من 10 أرقام ويبدأ بـ 05';
const amountRequired = 'المبلغ مطلوب';
const amountInvalid = 'يجب أن يكون المبلغ أكبر من صفر';
const pinRequired = 'الرقم السري مطلوب';

const recipientPattern = /^05\d{8}$/;
const amountPattern = /^\d+$/;
const arabicIndicZero = 0x0660;

function westernDigit(char: string): string | undefined {
  const code = char.charCodeAt(0);
  if (code >= arabicIndicZero && code <= arabicIndicZero + 9) {
    return String(code - arabicIndicZero);
  }
  if (code >= 48 && code <= 57) {
    return char;
  }
  return undefined;
}

export function recipientJustCompleted(previous: string, next: string): boolean {
  return !recipientPattern.test(previous) && recipientPattern.test(next);
}

export function digitsOnly(text: string): string {
  let digits = '';
  for (const char of text) {
    const digit = westernDigit(char);
    if (digit !== undefined) {
      digits += digit;
    }
  }
  return digits;
}

export function recipientError(recipient: string): string | undefined {
  if (recipient === '') {
    return recipientRequired;
  }
  if (!recipientPattern.test(recipient)) {
    return recipientFormat;
  }
  return undefined;
}

function amountError(amount: string): string | undefined {
  if (amount === '') {
    return amountRequired;
  }
  if (!amountPattern.test(amount) || Number(amount) <= 0) {
    return amountInvalid;
  }
  return undefined;
}

function pinError(pin: string): string | undefined {
  if (pin === '') {
    return pinRequired;
  }
  return undefined;
}

export function validateTransfer(wallet: Wallet, fields: TransferFields): TransferValidation {
  const recipient = recipientError(fields.recipient);
  const amount = amountError(fields.amount);
  const pin = wallet.needsPin ? pinError(fields.pin) : undefined;

  return {
    ...(recipient !== undefined ? { recipient } : {}),
    ...(amount !== undefined ? { amount } : {}),
    ...(pin !== undefined ? { pin } : {}),
    valid: recipient === undefined && amount === undefined && pin === undefined,
  };
}
