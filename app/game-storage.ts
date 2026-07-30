export interface StorageAdapter {
  read<T>(key: string): T | null;
  write<T>(key: string, value: T): boolean;
  remove(key: string): boolean;
}

class LocalStorageAdapter implements StorageAdapter {
  read<T>(key: string): T | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  write<T>(key: string, value: T): boolean {
    if (typeof window === "undefined") return false;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  remove(key: string): boolean {
    if (typeof window === "undefined") return false;
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }
}

// Swapping this adapter is the only change required for a future Supabase
// repository. UI components never access browser storage directly.
export const gameStorage: StorageAdapter = new LocalStorageAdapter();
