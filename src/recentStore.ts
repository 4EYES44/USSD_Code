import { addRecent, clearRecent, parseRecent, removeRecent, type RecentTransfer } from './recent';
import { useStoredList } from './storedList';

/** The recent transfers, kept on the device. */
export function useRecentTransfers() {
  const [recent, setRecent] = useStoredList('recent-transfers', parseRecent);

  return {
    recent,
    record: (transfer: RecentTransfer) => setRecent((list) => addRecent(list, transfer)),
    remove: (transfer: RecentTransfer) => setRecent((list) => removeRecent(list, transfer)),
    clear: () => setRecent(clearRecent()),
  };
}
