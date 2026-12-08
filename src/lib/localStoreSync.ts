import { useSyncExternalStore } from "react";

const STORAGE_EVENT = "shareshelf-storage";
const snapshotCache = new Map<string, { raw: string | null; value: unknown }>();

export function readCachedJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;

  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;

  const cached = snapshotCache.get(key);
  if (cached && cached.raw === raw) {
    return cached.value as T;
  }

  try {
    const parsed = JSON.parse(raw) as T;
    snapshotCache.set(key, { raw, value: parsed });
    return parsed;
  } catch {
    return fallback;
  }
}

export function subscribeLocalStorage(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener("storage", onStoreChange);
  window.addEventListener(STORAGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(STORAGE_EVENT, onStoreChange);
  };
}

export function notifyStorageChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }
}

export function generateId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useLocalStorageValue<T>(key: string, fallback: T): T {
  return useSyncExternalStore(
    subscribeLocalStorage,
    () => readCachedJson(key, fallback),
    () => fallback
  );
}
