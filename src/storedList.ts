import { useEffect, useState } from 'react';
import Storage from 'expo-sqlite/kv-store';

// Reading and writing never throw: losing a list must not get in the way of a transfer.
function load<T>(key: string, parse: (json: string | null) => T[]): T[] {
  try {
    return parse(Storage.getItemSync(key));
  } catch {
    return parse(null);
  }
}

function save(key: string, list: readonly unknown[]): void {
  try {
    Storage.setItemSync(key, JSON.stringify(list));
  } catch {
    // The list stays usable until the app closes.
  }
}

/** A list kept in an on-device database across app restarts. */
export function useStoredList<T>(key: string, parse: (json: string | null) => T[]) {
  const [initial] = useState(() => load(key, parse));
  const [list, setList] = useState(initial);

  // Only changes are written, so a failed read can't empty what is saved.
  useEffect(() => {
    if (list !== initial) {
      save(key, list);
    }
  }, [key, list, initial]);

  return [list, setList] as const;
}
