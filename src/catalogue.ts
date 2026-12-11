import type { ImageSourcePropType } from 'react-native';

export type RecipientType = 'friend' | 'merchant';

export type Transfer = {
  recipient: string;
  amount: string;
  pin?: string;
  recipientType?: RecipientType;
};

export type Wallet = {
  id: string;
  /** Accessibility label of the wallet card, which shows only the logo. */
  name: string;
  /** Shown on the wallet card, so it needs to read on white. */
  logo: ImageSourcePropType;
  needsPin: boolean;
  hasRecipientType: boolean;
  /** Brand colour used for the selected state and the send button. */
  color: string;
  pattern: string;
  /** Static balance-enquiry code. Omitted when the wallet has no balance check. */
  balancePattern?: string;
};

export const jawwalPay: Wallet = {
  id: 'jawwalpay',
  name: 'جوال باي',
  logo: require('../assets/wallets/jawwalpay.png'),
  needsPin: true,
  hasRecipientType: true,
  color: '#146C43',
  pattern: '*110*{type}*{recipient}*{amount}*{PIN}#',
  balancePattern: '*110*3#',
};

export const palPay: Wallet = {
  id: 'palpay',
  name: 'بال باي',
  logo: require('../assets/wallets/palpay.png'),
  needsPin: false,
  hasRecipientType: true,
  color: '#6A2C91',
  pattern: '*370*{type}*1*{recipient}*{amount}#',
};

export const wallets: readonly Wallet[] = [jawwalPay, palPay];

const recipientTypeCode: Record<RecipientType, string> = {
  friend: '1',
  merchant: '2',
};

export function buildBalanceCode(wallet: Wallet): string | undefined {
  return wallet.balancePattern;
}

export function buildUssdCode(wallet: Wallet, transfer: Transfer): string {
  const type = transfer.recipientType ? recipientTypeCode[transfer.recipientType] : '';

  return wallet.pattern
    .replaceAll('{type}', type)
    .replaceAll('{recipient}', transfer.recipient)
    .replaceAll('{amount}', transfer.amount)
    .replaceAll('{PIN}', transfer.pin ?? '');
}
