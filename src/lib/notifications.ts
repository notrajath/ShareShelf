export function getReadNotificationsStorageKey(userId: string): string {
  return `shareshelf-read-notifs-${userId}`;
}

export function loadReadNotificationKeys(userId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(
      localStorage.getItem(getReadNotificationsStorageKey(userId)) || "[]"
    );
  } catch {
    return [];
  }
}

export function saveReadNotificationKeys(userId: string, keys: string[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    getReadNotificationsStorageKey(userId),
    JSON.stringify(keys.slice(-200))
  );
  window.dispatchEvent(new CustomEvent("shareshelf-notifs-updated"));
}

export function markNotificationKeysRead(userId: string, newKeys: string[]) {
  if (typeof window === "undefined" || newKeys.length === 0) return;
  const existing = loadReadNotificationKeys(userId);
  const existingSet = new Set(existing);
  let changed = false;
  for (const key of newKeys) {
    if (!existingSet.has(key)) {
      existingSet.add(key);
      changed = true;
    }
  }
  if (changed) {
    saveReadNotificationKeys(userId, Array.from(existingSet));
  }
}
