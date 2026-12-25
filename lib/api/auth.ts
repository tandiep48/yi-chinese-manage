import type { AuthUser } from "@/lib/types/user";
import { apiFetch, legacyApiFetch, UnauthenticatedError } from "./client";

export function login(username: string, password: string): Promise<AuthUser> {
  return apiFetch<AuthUser>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export function register(
  username: string,
  email: string,
  password: string
): Promise<AuthUser> {
  return apiFetch<AuthUser>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ username, email, password }),
  });
}

// The Google client id lives in the API's .env only; null means the feature is off.
export function fetchAuthConfig(): Promise<{ google_client_id: string | null }> {
  return apiFetch("/api/auth/config");
}

export function loginWithGoogle(credential: string): Promise<AuthUser> {
  return apiFetch<AuthUser>("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
}

export function sendVerificationCode(): Promise<{ email: string }> {
  return apiFetch("/api/auth/verify-email/send", { method: "POST" });
}

export function confirmVerificationCode(code: string): Promise<{ email_verified: true }> {
  return apiFetch("/api/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export async function logout(): Promise<void> {
  try {
    await legacyApiFetch("/api/auth/logout", { method: "POST" });
  } catch (err) {
    // An expired session is already signed out.
    if (!(err instanceof UnauthenticatedError)) throw err;
  }
}

export function fetchCurrentUser(): Promise<AuthUser> {
  return apiFetch<AuthUser>("/api/auth/me");
}
