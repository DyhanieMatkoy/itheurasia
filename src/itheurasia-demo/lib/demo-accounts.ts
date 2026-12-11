import type { Role } from "./types";

export type DemoRole = Exclude<Role, "admin">;
export type DemoProfile = {
  id: string;
  name: string;
  email: string;
  role: DemoRole;
  avatar: string;
};

type PasswordCheck = { salt: string; digest: string };
export type DemoAccount = { profile: DemoProfile; password: PasswordCheck };

const accountsKey = "itheurasia-demo-registered-v1";
const enrollmentKey = "itheurasia-demo-enrollment-v1";

function read<T>(storage: Storage, key: string, fallback: T): T {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}

export function readDemoAccounts() {
  return read<Record<string, DemoAccount>>(localStorage, accountsKey, {});
}

export function saveDemoAccount(account: DemoAccount) {
  localStorage.setItem(accountsKey, JSON.stringify({
    ...readDemoAccounts(), [account.profile.email]: account,
  }));
}

export function readEnrollment() {
  return read<DemoAccount | null>(sessionStorage, enrollmentKey, null);
}

export function saveEnrollment(account: DemoAccount | null) {
  if (account) sessionStorage.setItem(enrollmentKey, JSON.stringify(account));
  else sessionStorage.removeItem(enrollmentKey);
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function makePasswordCheck(password: string, salt = hex(crypto.getRandomValues(new Uint8Array(16)))): Promise<PasswordCheck> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const digest = await crypto.subtle.deriveBits({
    name: "PBKDF2", hash: "SHA-256", iterations: 210_000, salt: encoder.encode(salt),
  }, key, 256);
  return { salt, digest: hex(new Uint8Array(digest)) };
}
