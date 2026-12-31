"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { User } from "firebase/auth";
import { whenIdle } from "./when-idle";

type AuthClient = typeof import("./auth-client");
type AuthActions = Pick<
  AuthClient,
  "loginWithGoogle" | "loginWithEmail" | "signupWithEmail" | "sendMagicLink" | "loginAnonymously" | "logout"
>;
type AuthContextValue = AuthActions & { user: User | null; loading: boolean };

const AuthContext = createContext<AuthContextValue | null>(null);

// The sign-in code is large and most visits never need it, so it is fetched on its own
let client: Promise<AuthClient> | null = null;
const loadClient = () => (client ??= import("./auth-client"));

const actions: AuthActions = {
  loginWithGoogle: async () => (await loadClient()).loginWithGoogle(),
  loginWithEmail: async (...args) => (await loadClient()).loginWithEmail(...args),
  signupWithEmail: async (...args) => (await loadClient()).signupWithEmail(...args),
  sendMagicLink: async (...args) => (await loadClient()).sendMagicLink(...args),
  loginAnonymously: async () => (await loadClient()).loginAnonymously(),
  logout: async () => (await loadClient()).logout(),
};

/** These pages show nothing useful until we know who is signed in, so they do not wait. */
const NEEDS_USER_NOW = /^\/(auth|account|checkout|admin)|[?&]oobCode=/;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let stop = () => {};
    let gone = false;
    const start = () => {
      if (gone) return;
      loadClient()
        .then((auth) => {
          if (gone) return;
          stop = auth.watchUser((next) => {
            setUser(next);
            setLoading(false);
          });
          auth.finishMagicLink();
        })
        .catch(() => setLoading(false));
    };
    if (NEEDS_USER_NOW.test(window.location.pathname + window.location.search)) start();
    else whenIdle(start);
    return () => {
      gone = true;
      stop();
    };
  }, []);

  return <AuthContext.Provider value={{ user, loading, ...actions }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
