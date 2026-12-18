// tests/lib/auth/credentials.test.ts
import { describe, it, expect } from "vitest";
import { validateLogin, validateRegister } from "@/lib/auth/credentials";
import en from "@/lib/i18n/en.json";
import vi from "@/lib/i18n/vi.json";

const ok = { username: "learner", email: "l@example.com", password: "secret123" };

describe("validateLogin", () => {
  it("accepts valid input, trimming around the username", () => {
    expect(validateLogin({ username: " learner ", password: "pw" })).toEqual({});
  });

  it.each([
    ["", "auth.error_username_required"],
    ["   ", "auth.error_username_required"],
    ["two words", "auth.error_username_spaces"],
    ["tab\tname", "auth.error_username_spaces"],
    ["zero​width", "auth.error_username_spaces"],
    ["a".repeat(51), "auth.error_username_too_long"],
  ])("rejects username %j", (username, error) => {
    expect(validateLogin({ username, password: "pw" })).toEqual({ username: error });
  });

  it("refuses a blank password but allows an existing one with spaces", () => {
    expect(validateLogin({ username: "a", password: "   " })).toEqual({
      password: "auth.error_password_required",
    });
    expect(validateLogin({ username: "a", password: "old pass phrase" })).toEqual({});
  });
});

describe("validateRegister", () => {
  it("accepts valid input", () => {
    expect(validateRegister(ok)).toEqual({});
  });

  it.each([
    [{ password: "secret 123" }, { password: "auth.error_password_spaces" }],
    [{ password: "short" }, { password: "auth.error_password_too_short" }],
    [{ email: "not-an-email" }, { email: "auth.error_email_invalid" }],
    [{ email: "" }, { email: "auth.error_email_required" }],
  ])("rejects %j", (change, errors) => {
    expect(validateRegister({ ...ok, ...change })).toEqual(errors);
  });
});

it("has the same error texts in both languages", () => {
  const keys = (auth: object) => Object.keys(auth).filter((k) => k.startsWith("error_")).sort();
  expect(keys(en.auth)).toHaveLength(9);
  expect(keys(vi.auth)).toEqual(keys(en.auth));
});
