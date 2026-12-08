import {
  generateId,
  notifyStorageChange,
  readCachedJson,
  useLocalStorageValue,
} from "@/lib/localStoreSync";

export type LocalUser = {
  id: string;
  name: string;
  email: string;
};

type StoredAccount = LocalUser & {
  passwordHash: string;
};

const ACCOUNTS_KEY = "shareshelf-accounts";
const CURRENT_USER_KEY = "shareshelf-user";
const EMPTY_ACCOUNTS: StoredAccount[] = [];

async function hashPassword(password: string) {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = new TextEncoder().encode(password);
    const hash = await crypto.subtle.digest("SHA-256", data);

    return Array.from(new Uint8Array(hash))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  // Fallback for non-HTTPS local network demos where crypto.subtle is unavailable
  let acc = 2166136261;
  for (let i = 0; i < password.length; i += 1) {
    acc ^= password.charCodeAt(i);
    acc = Math.imul(acc, 16777619);
  }
  return `demo-${(acc >>> 0).toString(16)}`;
}

export function getAccounts(): StoredAccount[] {
  return readCachedJson<StoredAccount[]>(ACCOUNTS_KEY, EMPTY_ACCOUNTS);
}

export function getCurrentUser(): LocalUser | null {
  return readCachedJson<LocalUser | null>(CURRENT_USER_KEY, null);
}

export function useCurrentUser(): LocalUser | null {
  return useLocalStorageValue<LocalUser | null>(CURRENT_USER_KEY, null);
}

export async function signup(
  name: string,
  email: string,
  password: string
) {
  const accounts = getAccounts();
  const normalizedEmail = email.trim().toLowerCase();

  if (accounts.some((account) => account.email === normalizedEmail)) {
    throw new Error("An account with this email already exists.");
  }

  const account: StoredAccount = {
    id: generateId(),
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: await hashPassword(password),
  };

  localStorage.setItem(
    ACCOUNTS_KEY,
    JSON.stringify([...accounts, account])
  );

  const user: LocalUser = {
    id: account.id,
    name: account.name,
    email: account.email,
  };

  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  notifyStorageChange();

  return user;
}

export async function login(email: string, password: string) {
  const accounts = getAccounts();
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await hashPassword(password);

  const account = accounts.find(
    (a) => a.email === normalizedEmail && a.passwordHash === passwordHash
  );

  if (!account) {
    throw new Error("Incorrect email or password.");
  }

  const user: LocalUser = {
    id: account.id,
    name: account.name,
    email: account.email,
  };

  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  notifyStorageChange();

  return user;
}

export function logout() {
  localStorage.removeItem(CURRENT_USER_KEY);
  notifyStorageChange();
}

export function updateCurrentUser(user: LocalUser) {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  notifyStorageChange();
}