export type RecipientType = 'friend' | 'merchant';

export type Transfer = {
  recipient: string;
  amount: string;
  pin?: string;
  recipientType?: RecipientType;
};

export type Wallet = {
  id: string;
  name: string;
  needsPin: boolean;
  hasRecipientType: boolean;
  pattern: string;
};

export const jawwalPay: Wallet = {
  id: 'jawwalpay',
  name: 'جوال باي',
  needsPin: true,
  hasRecipientType: true,
  pattern: '*110*{type}*{recipient}*{amount}*{PIN}#',
};

export const palPay: Wallet = {
  id: 'palpay',
  name: 'بال باي',
  needsPin: false,
  hasRecipientType: true,
  pattern: '*370*{type}*1*{recipient}*{amount}#',
};

export const wallets: readonly Wallet[] = [jawwalPay, palPay];

const recipientTypeCode: Record<RecipientType, string> = {
  friend: '1',
  merchant: '2',
};

export function buildUssdCode(wallet: Wallet, transfer: Transfer): string {
  const type = transfer.recipientType ? recipientTypeCode[transfer.recipientType] : '';

  return wallet.pattern
    .replaceAll('{type}', type)
    .replaceAll('{recipient}', transfer.recipient)
    .replaceAll('{amount}', transfer.amount)
    .replaceAll('{PIN}', transfer.pin ?? '');
}
