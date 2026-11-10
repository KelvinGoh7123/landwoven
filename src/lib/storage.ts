/**
 * Safe localStorage access. Storage can be missing or throw (private browsing, blocked
 * site data, quota, sandboxed iframes), so every call is wrapped and failures fall back
 * to "nothing stored". Persistence is a convenience, never a requirement.
 */

function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readStorage(key: string): string | null {
  try {
    return getStorage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Returns true when the value was written. */
export function writeStorage(key: string, value: string): boolean {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
