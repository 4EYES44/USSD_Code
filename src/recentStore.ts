import { useEffect, useState } from 'react';
import Storage from 'expo-sqlite/kv-store';

import { addRecent, clearRecent, parseRecent, removeRecent, type RecentTransfer } from './recent';

const key = 'recent-transfers';

// Reading and writing never throw: losing the history must not get in the way of a transfer.
function load(): RecentTransfer[] {
  try {
    return parseRecent(Storage.getItemSync(key));
  } catch {
    return [];
  }
}

function save(list: readonly RecentTransfer[]): void {
  try {
    Storage.setItemSync(key, JSON.stringify(list));
  } catch {
    // The list stays usable until the app closes.
  }
}

/** The recent transfers, kept in an on-device database across app restarts. */
export function useRecentTransfers() {
  const [recent, setRecent] = useState(load);

  useEffect(() => {
    save(recent);
  }, [recent]);

  return {
    recent,
    record: (transfer: RecentTransfer) => setRecent((list) => addRecent(list, transfer)),
    remove: (transfer: RecentTransfer) => setRecent((list) => removeRecent(list, transfer)),
    clear: () => setRecent(clearRecent()),
  };
}
