"use client";

// components/auth/AuthProvider.tsx
// Client-side auth context for the learner-facing app. Backed by the Flask
// session cookie (see Learning/web_app/routes/auth/auth_routes.py's
// /api/auth/* endpoints) — there is no token to store here, just the
// current user mirrored from GET /api/auth/me on mount.

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type { AuthUser } from "@/lib/types/user";
import {
  login as loginApi,
  loginWithGoogle as loginWithGoogleApi,
  register as registerApi,
  logout as logoutApi,
  fetchCurrentUser,
} from "@/lib/api/auth";
import { clearReadCache } from "@/lib/api/readCache";

// Written on logout; other open tabs hear about it through the storage event.
const SIGNED_OUT_KEY = "signedOutAt";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<AuthUser>;
  loginWithGoogle: (credential: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  // Merge server-confirmed fields into the cached user, so a change made on one page
  // shows everywhere at once — the profile page's avatar upload updating the nav
  // avatar is the legacy updateNavAvatar(), without the DOM surgery.
  patchUser: (patch: Partial<AuthUser>) => void;
}

const AuthCtx = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => {
    throw new Error("AuthProvider is missing");
  },
  loginWithGoogle: async () => {},
  register: async () => {},
  logout: async () => {},
  patchUser: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, ask the backend whether the session cookie (if any) is still
  // valid. A 401 here just means "signed out" — not an error to surface.
  useEffect(() => {
    let cancelled = false;
    fetchCurrentUser()
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // The session is shared by every tab, and the browser can bring back a page exactly as
  // it was left (Back button). Reload in both cases, so neither shows an account that has
  // signed out.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SIGNED_OUT_KEY && e.newValue) window.location.reload();
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const u = await loginApi(username, password);
    setUser(u);
    return u;
  }, []);

  const loginWithGoogle = useCallback(async (credential: string) => {
    setUser(await loginWithGoogleApi(credential));
  }, []);

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      const u = await registerApi(username, email, password);
      setUser(u);
    },
    []
  );

  const logout = useCallback(async () => {
    await logoutApi();
    // The dashboard's TTL read cache (current lesson, review pages) is user-scoped,
    // so drop it here — otherwise the next viewer, or the signed-out dashboard, keeps
    // serving the previous session's data.
    clearReadCache();
    try {
      sessionStorage.clear(); // word selections and trainer hand-offs
      localStorage.setItem(SIGNED_OUT_KEY, new Date().toISOString());
    } catch {
      /* storage unavailable */
    }
    setUser(null);
  }, []);

  const patchUser = useCallback((patch: Partial<AuthUser>) => {
    setUser((u) => (u ? { ...u, ...patch } : u));
  }, []);

  return (
    <AuthCtx.Provider value={{ user, loading, login, loginWithGoogle, register, logout, patchUser }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthCtx);
}
