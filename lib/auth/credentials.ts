// lib/auth/credentials.ts
// Client-side checks for the sign-in and sign-up forms, shared by /learner and
// /manage. They mirror the Flask rules (entity/user/service.py), which stay the
// authority: this only gives faster, per-field feedback. Each check returns an
// i18n key under "auth.", or null when the value is fine.

export const USERNAME_MAX = 50;
export const EMAIL_MAX = 254;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 255;

export type CredentialError =
  | "auth.error_username_required"
  | "auth.error_username_spaces"
  | "auth.error_username_too_long"
  | "auth.error_email_required"
  | "auth.error_email_invalid"
  | "auth.error_password_required"
  | "auth.error_password_spaces"
  | "auth.error_password_too_short"
  | "auth.error_password_too_long";

export type FieldErrors<F extends string> = Partial<Record<F, CredentialError>>;

// Whitespace, plus control and zero-width characters that look like nothing at all.
const FORBIDDEN = /[\s\p{C}]/u;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Spaces around a username are trimmed on submit (phone keyboards add them after an
// autocomplete), so only inner ones are an error.
export function usernameError(value: string): CredentialError | null {
  const name = value.trim();
  if (!name) return "auth.error_username_required";
  if (FORBIDDEN.test(name)) return "auth.error_username_spaces";
  if (name.length > USERNAME_MAX) return "auth.error_username_too_long";
  return null;
}

export function emailError(value: string): CredentialError | null {
  const email = value.trim();
  if (!email) return "auth.error_email_required";
  if (email.length > EMAIL_MAX || !EMAIL.test(email)) return "auth.error_email_invalid";
  return null;
}

// An existing password may contain spaces, so sign-in only refuses a blank one.
export function currentPasswordError(value: string): CredentialError | null {
  if (!value.trim()) return "auth.error_password_required";
  if (value.length > PASSWORD_MAX) return "auth.error_password_too_long";
  return null;
}

export function newPasswordError(value: string): CredentialError | null {
  if (!value.trim()) return "auth.error_password_required";
  if (FORBIDDEN.test(value)) return "auth.error_password_spaces";
  if (value.length < PASSWORD_MIN) return "auth.error_password_too_short";
  if (value.length > PASSWORD_MAX) return "auth.error_password_too_long";
  return null;
}

// Drops the passing fields, so an empty result means the form can be submitted.
function collect<F extends string>(checks: Record<F, CredentialError | null>): FieldErrors<F> {
  return Object.fromEntries(
    Object.entries(checks).filter(([, error]) => error !== null),
  ) as FieldErrors<F>;
}

export function validateLogin(values: { username: string; password: string }) {
  return collect({
    username: usernameError(values.username),
    password: currentPasswordError(values.password),
  });
}

export function validateRegister(values: { username: string; email: string; password: string }) {
  return collect({
    username: usernameError(values.username),
    email: emailError(values.email),
    password: newPasswordError(values.password),
  });
}

export function hasErrors(errors: FieldErrors<string>): boolean {
  return Object.keys(errors).length > 0;
}
