"use client";

// Auth state for every screen: the Sanctum token lives in localStorage (see lib/api.ts),
// the current user is loaded from GET /auth/me.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { api, getToken, setToken, ApiError } from "./api";
import type { Role, User } from "./types";

export interface RegisterInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  password_confirmation: string;
  account_type: "buyer" | "organizer";
  organization_name?: string;
  terms: boolean;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

type TokenResponse = { token: string; user: User };

// Last known user, so an installed app opened without network (the gate scanner) still knows who
// is signed in. Only a fallback for network errors: the API still checks the token on every call.
const USER_KEY = "eventic_user";
function rememberUser(user: User | null) {
  try {
    if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    else window.localStorage.removeItem(USER_KEY);
  } catch {
    /* storage full or blocked */
  }
}
function lastUser(): User | null {
  try {
    return JSON.parse(window.localStorage.getItem(USER_KEY) ?? "null") as User | null;
  } catch {
    return null;
  }
}

/** Where each role lands after login (section 5 routes). */
export function homeForRole(role: Role): string {
  switch (role) {
    case "organizer":
      return "/organizer";
    case "box_office":
      return "/pos";
    case "gate":
      return "/scan";
    case "super_admin":
      return "/admin";
    default:
      return "/account/bookings";
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      rememberUser(null);
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api<{ data: User }>("/auth/me", { locale });
      rememberUser(res.data);
      setUser(res.data);
    } catch (e) {
      if (e instanceof ApiError) {
        // An expired or revoked token: forget it.
        if (e.status === 401) {
          setToken(null);
          rememberUser(null);
        }
        setUser(null);
      } else {
        // No network: keep the token and the last known user (offline scanning).
        setUser(lastUser());
      }
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string, remember = true) => {
      const res = await api<TokenResponse>("/auth/login", { method: "POST", body: { email, password }, locale });
      setToken(res.token, remember);
      rememberUser(res.user);
      setUser(res.user);
      return res.user;
    },
    [locale],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const res = await api<TokenResponse>("/auth/register", { method: "POST", body: { ...input, locale }, locale });
      setToken(res.token);
      rememberUser(res.user);
      setUser(res.user);
      return res.user;
    },
    [locale],
  );

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST", locale });
    } catch {
      // The token is dropped locally either way.
    }
    setToken(null);
    rememberUser(null);
    setUser(null);
  }, [locale]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh }),
    [user, loading, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
