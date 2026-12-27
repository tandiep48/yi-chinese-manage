// lib/i18n/storage.ts
// The language chosen in this browser. Kept apart from lib/i18n/index.ts so the API
// client can read it without pulling in the translation files.

export const LANG_STORAGE_KEY = "ui_language";

export function storedLang(): string | null {
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY);
  } catch {
    return null; // storage unavailable, or on the server
  }
}
