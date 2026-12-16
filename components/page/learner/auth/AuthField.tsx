"use client";

// components/page/learner/auth/AuthField.tsx
// One labelled input of the learner sign-in / sign-up forms, with its error below.

import type { InputHTMLAttributes } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import type { CredentialError } from "@/lib/auth/credentials";

const inputCls =
  "w-full rounded-lg border bg-white px-3 py-2.5 text-[15px] " +
  "text-[var(--learner-text)] placeholder:text-[var(--learner-text-muted)] " +
  "focus:outline-none focus:ring-2 transition-all ";
const okCls =
  "border-black/10 focus:border-[var(--learner-primary)] focus:ring-[var(--learner-primary)]/20";
const errorCls = "border-red-400 focus:border-red-500 focus:ring-red-500/20";

interface AuthFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "className"> {
  id: string;
  label: string;
  error?: CredentialError;
  onValueChange: (value: string) => void;
}

export function AuthField({ id, label, error, onValueChange, ...input }: AuthFieldProps) {
  const { t } = useT();
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-[var(--learner-text)] mb-1.5">
        {label}
      </label>
      <input
        {...input}
        id={id}
        onChange={(e) => onValueChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        className={inputCls + (error ? errorCls : okCls)}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-600">
          {t(error)}
        </p>
      )}
    </div>
  );
}
