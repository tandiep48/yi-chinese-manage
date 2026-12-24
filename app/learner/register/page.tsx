"use client";

// app/learner/register/page.tsx
// Learner sign-up — posts to /api/auth/register via useAuth(), which creates
// the account and immediately signs the caller in (same as the old Jinja
// register flow's follow-up login, but in one step).

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useT } from "@/components/i18n/I18nProvider";
import { AuthField } from "@/components/page/learner/auth/AuthField";
import { GoogleSignIn } from "@/components/page/learner/auth/GoogleSignIn";
import { Button } from "@/components/shared/customer_ui/Button/Button";
import { hasErrors, validateRegister, type FieldErrors } from "@/lib/auth/credentials";

export default function RegisterPage() {
  const { t } = useT();
  const { register } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<FieldErrors<"username" | "email" | "password">>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const invalid = validateRegister({ username, email, password });
    setErrors(invalid);
    if (hasErrors(invalid)) return;

    setSubmitting(true);
    try {
      await register(username.trim(), email.trim(), password);
      router.push("/learner");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("flash.database_error"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-black/5 bg-white p-8 shadow-[0_8px_32px_rgba(0,0,0,0.06)]">
        <h1 className="mb-6 text-center text-2xl font-extrabold text-[var(--learner-text)]">
          {t("auth.register_heading")}
        </h1>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <AuthField
            id="register-username"
            label={t("auth.username_label")}
            value={username}
            onValueChange={setUsername}
            error={errors.username}
            autoComplete="username"
          />

          <AuthField
            id="register-email"
            type="email"
            label={t("auth.email_label")}
            value={email}
            onValueChange={setEmail}
            error={errors.email}
            autoComplete="email"
          />

          <AuthField
            id="register-password"
            type="password"
            label={t("auth.password_label")}
            value={password}
            onValueChange={setPassword}
            error={errors.password}
            autoComplete="new-password"
          />

          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <Button
            type="submit"
            id="register-submit"
            variant="primary"
            size="md"
            className="w-full justify-center"
            isLoading={submitting}
          >
            {t("auth.register_button")}
          </Button>
        </form>

        <GoogleSignIn />

        <p className="mt-6 text-center text-sm text-[var(--learner-text-muted)]">
          {t("auth.have_account_prompt")}{" "}
          <Link href="/learner/login" className="font-semibold text-[var(--learner-primary)] hover:underline">
            {t("auth.login_here")}
          </Link>
        </p>
      </div>
    </div>
  );
}
