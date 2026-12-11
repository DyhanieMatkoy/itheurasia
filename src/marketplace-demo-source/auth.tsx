"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DEMO_USERS } from "./data";
import { Role } from "./types";

type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string;
};

interface AuthCtx {
  user: SessionUser | null;
  ready: boolean;
  pendingEmail: string | null;
  loginEmail: (email: string, password: string) => { ok: boolean; error?: string };
  loginAs: (role: Role) => void;
  loginGoogle: () => void;
  register: (
    name: string,
    email: string,
    password: string,
    confirm: string,
    role: Role
  ) => { ok: boolean; error?: string };
  verifyCode: (code: string) => { ok: boolean; error?: string };
  logout: () => void;
  setPendingEmail: (e: string | null) => void;
}

const Ctx = createContext<AuthCtx | null>(null);

const STORAGE_KEY = "eurasia-session";
const PENDING_KEY = "eurasia-pending-email";

// Read session synchronously to avoid redirect-before-init race in AppGuard.
function readSession(): SessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

function readPending(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(PENDING_KEY);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  const [pendingEmail, setPendingEmailState] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    setUser(readSession());
    setPendingEmailState(readPending());
    setReady(true);
  }, []);

  function persist(u: SessionUser | null) {
    if (typeof window === "undefined") return;
    if (u) localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    else localStorage.removeItem(STORAGE_KEY);
  }

  function persistPending(e: string | null) {
    if (typeof window === "undefined") return;
    if (e) localStorage.setItem(PENDING_KEY, e);
    else localStorage.removeItem(PENDING_KEY);
  }

  function loginEmail(email: string, password: string) {
    const u = DEMO_USERS.find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (!u || password.length < 4) {
      return { ok: false, error: "invalidCreds" };
    }
    const sess: SessionUser = {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      avatar: u.avatar,
    };
    setUser(sess);
    persist(sess);
    return { ok: true };
  }

  function loginAs(role: Role) {
    const u = DEMO_USERS.find((x) => x.role === role)!;
    const sess: SessionUser = {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      avatar: u.avatar,
    };
    setUser(sess);
    persist(sess);
  }

  function loginGoogle() {
    const u = DEMO_USERS[0];
    const sess: SessionUser = {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      avatar: u.avatar,
    };
    setUser(sess);
    persist(sess);
  }

  function register(
    name: string,
    email: string,
    password: string,
    confirm: string,
    role: Role
  ) {
    if (DEMO_USERS.find((x) => x.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: "accountExists" };
    }
    if (password !== confirm) {
      return { ok: false, error: "passwordMismatch" };
    }
    setPendingEmailState(email);
    persistPending(email);
    return { ok: true };
  }

  function verifyCode(code: string) {
    if (code.length !== 6) {
      return { ok: false, error: "invalidCode" };
    }
    const email = pendingEmail ?? "new.user@eurasia.io";
    const sess: SessionUser = {
      id: `u-new-${Date.now()}`,
      name: email.split("@")[0],
      email,
      role: "investor",
      avatar: `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(email)}&backgroundColor=7cf5c4`,
    };
    setUser(sess);
    persist(sess);
    persistPending(null);
    setPendingEmailState(null);
    return { ok: true };
  }

  function logout() {
    setUser(null);
    persist(null);
    router.push("/");
  }

  function setPendingEmail(e: string | null) {
    setPendingEmailState(e);
    persistPending(e);
  }

  return (
    <Ctx.Provider
      value={{
        user,
        ready,
        pendingEmail,
        loginEmail,
        loginAs,
        loginGoogle,
        register,
        verifyCode,
        logout,
        setPendingEmail,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
