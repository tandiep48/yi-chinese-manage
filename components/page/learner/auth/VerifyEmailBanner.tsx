"use client";

// components/page/learner/auth/VerifyEmailBanner.tsx
// Reminds a signed-in learner to confirm their email with the code sent to it. It stays
// until they do, but steps aside while a learning activity is running.

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useT } from "@/components/i18n/I18nProvider";
import { useLearnerSession } from "@/components/layout/LearnerSessionContext";
import { confirmVerificationCode, sendVerificationCode } from "@/lib/api/auth";
import "./verify-email-banner.css";

const CODE_LENGTH = 6;

export function VerifyEmailBanner() {
  const { t } = useT();
  const { user, patchUser } = useAuth();
  const { active } = useLearnerSession();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });

  if (!user?.verification_required || active) return null;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage({ text: "", isError: false });
    try {
      await action();
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : t("verify_email.failed"),
        isError: true,
      });
    } finally {
      setBusy(false);
    }
  };

  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await confirmVerificationCode(code);
      patchUser({ email_verified: true, verification_required: false });
    });
  };

  const resend = () =>
    void run(async () => {
      await sendVerificationCode();
      setMessage({ text: t("verify_email.sent"), isError: false });
    });

  return (
    <section className="verify-email" aria-label={t("verify_email.title")}>
      <p className="verify-email-text">
        <strong>{t("verify_email.title")}</strong> {t("verify_email.prompt", { email: user.email })}
      </p>
      <form className="verify-email-form" onSubmit={confirm}>
        <input
          aria-label={t("verify_email.code_label")}
          placeholder={t("verify_email.code_label")}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        />
        <button type="submit" disabled={busy || code.length !== CODE_LENGTH}>
          {t("verify_email.confirm")}
        </button>
        <button type="button" className="verify-email-resend" disabled={busy} onClick={resend}>
          {t("verify_email.resend")}
        </button>
      </form>
      <p role="status" className={message.isError ? "verify-email-status is-error" : "verify-email-status"}>
        {message.text}
      </p>
    </section>
  );
}
