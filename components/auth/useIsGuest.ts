"use client";

// components/auth/useIsGuest.ts
// True once the session check has finished and nobody is signed in.

import { useAuth } from "./AuthProvider";

export function useIsGuest(): boolean {
  const { user, loading } = useAuth();
  return !loading && !user;
}
