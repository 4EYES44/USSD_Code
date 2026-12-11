import { wallets, type RecipientType } from './catalogue';

/** A transfer the user started earlier. It has no PIN field, so a PIN cannot be kept. */
export type RecentTransfer = {
  walletId: string;
  recipient: string;
  amount: string;
  recipientType?: RecipientType;
};

export const maxRecent = 10;

export function sameTransfer(a: RecentTransfer, b: RecentTransfer): boolean {
  return (
    a.walletId === b.walletId &&
    a.recipient === b.recipient &&
    a.amount === b.amount &&
    a.recipientType === b.recipientType
  );
}

// Copies the known fields only, so anything else on the object (a PIN) never gets in.
function toEntry({ walletId, recipient, amount, recipientType }: RecentTransfer): RecentTransfer {
  return {
    walletId,
    recipient,
    amount,
    ...(recipientType !== undefined ? { recipientType } : {}),
  };
}

/** Newest first. Sending the same transfer again moves it to the top. */
export function addRecent(
  list: readonly RecentTransfer[],
  transfer: RecentTransfer,
): RecentTransfer[] {
  const entry = toEntry(transfer);
  return [entry, ...removeRecent(list, entry)].slice(0, maxRecent);
}

export function removeRecent(
  list: readonly RecentTransfer[],
  transfer: RecentTransfer,
): RecentTransfer[] {
  return list.filter((item) => !sameTransfer(item, transfer));
}

export function clearRecent(): RecentTransfer[] {
  return [];
}

function isEntry(value: unknown): value is RecentTransfer {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const entry = value as Record<string, unknown>;
  return (
    wallets.some((wallet) => wallet.id === entry.walletId) &&
    typeof entry.recipient === 'string' &&
    typeof entry.amount === 'string' &&
    (entry.recipientType === undefined ||
      entry.recipientType === 'friend' ||
      entry.recipientType === 'merchant')
  );
}

/** Reads a saved list, dropping anything this version of the app cannot use. */
export function parseRecent(json: string | null): RecentTransfer[] {
  let saved: unknown;
  try {
    saved = JSON.parse(json ?? '[]');
  } catch {
    return [];
  }
  return Array.isArray(saved) ? saved.filter(isEntry).map(toEntry).slice(0, maxRecent) : [];
}
