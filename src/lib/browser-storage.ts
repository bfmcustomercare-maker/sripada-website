export type BrowserStorageKind = "local" | "session";

function getBrowserStorage(kind: BrowserStorageKind): Storage {
  return kind === "session" ? window.sessionStorage : window.localStorage;
}

export function readBrowserStorage(kind: BrowserStorageKind, key: string): string | null {
  try {
    return typeof window === "undefined" ? null : getBrowserStorage(kind).getItem(key);
  } catch {
    return null;
  }
}

export function writeBrowserStorage(kind: BrowserStorageKind, key: string, value: string): boolean {
  try {
    if (typeof window === "undefined") return false;
    getBrowserStorage(kind).setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeBrowserStorage(kind: BrowserStorageKind, key: string): boolean {
  try {
    if (typeof window === "undefined") return false;
    getBrowserStorage(kind).removeItem(key);
    return true;
  } catch {
    return false;
  }
}
