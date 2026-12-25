"use client";

// app/learner/login/page.tsx
// Learner sign-in — posts to /api/auth/login via useAuth(), which sets the
// Flask-Login session cookie the rest of the learner app relies on.

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useT } from "@/components/i18n/I18nProvider";
import { AuthField } from "@/components/page/learner/auth/AuthField";
import { GoogleSignIn } from "@/components/page/learner/auth/GoogleSignIn";
import { Button } from "@/components/shared/customer_ui/Button/Button";
import { hasErrors, validateLogin, type FieldErrors } from "@/lib/auth/credentials";

export default function LoginPage() {
  const { t } = useT();
  const { login } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<FieldErrors<"username" | "password">>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const invalid = validateLogin({ username, password });
    setErrors(invalid);
    if (hasErrors(invalid)) return;

    setSubmitting(true);
    try {
      await login(username.trim(), password);
      router.push("/learner");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("flash.invalid_login"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-black/5 bg-white p-8 shadow-[0_8px_32px_rgba(0,0,0,0.06)]">
        <h1 className="mb-6 text-center text-2xl font-extrabold text-[var(--learner-text)]">
          {t("auth.login_heading")}
        </h1>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <AuthField
            id="login-username"
            label={t("auth.username_label")}
            value={username}
            onValueChange={setUsername}
            error={errors.username}
            autoComplete="username"
          />

          <AuthField
            id="login-password"
            type="password"
            label={t("auth.password_label")}
            value={password}
            onValueChange={setPassword}
            error={errors.password}
            autoComplete="current-password"
          />

          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <Button
            type="submit"
            id="login-submit"
            variant="primary"
            size="md"
            className="w-full justify-center"
            isLoading={submitting}
          >
            {t("auth.login_button")}
          </Button>
        </form>

        <GoogleSignIn />

        <p className="mt-6 text-center text-sm text-[var(--learner-text-muted)]">
          {t("auth.no_account_prompt")}{" "}
          <Link href="/learner/register" className="font-semibold text-[var(--learner-primary)] hover:underline">
            {t("auth.register_here")}
          </Link>
        </p>
        <p className="mt-2 text-center text-sm">
          <Link href="/learner/hsk" className="font-semibold text-[var(--learner-primary)] hover:underline">
            {t("guest.try_free")}
          </Link>
        </p>
      </div>
    </div>
  );
}
