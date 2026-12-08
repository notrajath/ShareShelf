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

async function hashPassword(password: string) {
  const data = new TextEncoder().encode(password);
  const hash = await crypto.subtle.digest("SHA-256", data);

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function getAccounts(): StoredAccount[] {
  if (typeof window === "undefined") return [];

  return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]");
}

export function getCurrentUser(): LocalUser | null {
  if (typeof window === "undefined") return null;

  const user = localStorage.getItem(CURRENT_USER_KEY);
  return user ? JSON.parse(user) : null;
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
    id: crypto.randomUUID(),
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

  return user;
}

export function logout() {
  localStorage.removeItem(CURRENT_USER_KEY);
}

export function updateCurrentUser(user: LocalUser) {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}