"use client";

export interface RecentAccount {
  inGameId: string;
  name?: string;
  lastUsedAt: string;
}

const STORAGE_KEY = "wos_recent_accounts";
const CHANGE_EVENT = "wos-recent-accounts-changed";

let cachedRaw: string | null = null;
let cachedParsed: RecentAccount[] = [];
const EMPTY_LIST: RecentAccount[] = [];

export function getRecentAccountsSnapshot(): RecentAccount[] {
  if (typeof window === "undefined") {
    return EMPTY_LIST;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_LIST;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_LIST;
      return cachedParsed;
    }
    cachedParsed = parsed.filter(
      (item): item is RecentAccount =>
        Boolean(item) &&
        typeof item.inGameId === "string" &&
        item.inGameId.trim().length > 0
    );
    return cachedParsed;
  } catch {
    return EMPTY_LIST;
  }
}

export function getRecentAccountsServerSnapshot(): RecentAccount[] {
  return EMPTY_LIST;
}

export function subscribeRecentAccounts(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(CHANGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(CHANGE_EVENT, handler);
  };
}

export function saveRecentAccount(input: {
  inGameId: string;
  name?: string | null;
}) {
  if (typeof window === "undefined") return;
  const trimmedId = input.inGameId.trim();
  if (!trimmedId) return;

  try {
    const existing = getRecentAccountsSnapshot();
    const filtered = existing.filter(
      (item) => item.inGameId.toLowerCase() !== trimmedId.toLowerCase()
    );
    const updated: RecentAccount[] = [
      {
        inGameId: trimmedId,
        name: input.name?.trim() || undefined,
        lastUsedAt: new Date().toISOString(),
      },
      ...filtered,
    ].slice(0, 8);

    const serialized = JSON.stringify(updated);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = updated;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function removeRecentAccount(inGameId: string) {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentAccountsSnapshot();
    const updated = existing.filter(
      (item) => item.inGameId.toLowerCase() !== inGameId.toLowerCase()
    );
    const serialized = JSON.stringify(updated);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = updated;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Ignore storage errors
  }
}

interface PasswordCredentialConstructor {
  new (data: { id: string; password: string; name?: string }): Credential;
}

export async function storeBrowserCredential(input: {
  inGameId: string;
  password: string;
  name?: string | null;
}) {
  if (typeof window === "undefined") return;
  try {
    const win = window as unknown as {
      PasswordCredential?: PasswordCredentialConstructor;
    };
    if (win.PasswordCredential && navigator.credentials?.store) {
      const cred = new win.PasswordCredential({
        id: input.inGameId.trim(),
        password: input.password,
        name: input.name?.trim() || input.inGameId.trim(),
      });
      await navigator.credentials.store(cred);
    }
  } catch {
    // Browser may decline credential storage or API not supported
  }
}
