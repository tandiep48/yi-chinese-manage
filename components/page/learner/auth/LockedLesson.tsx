"use client";

// components/page/learner/auth/LockedLesson.tsx
// Shown to a visitor in place of a lesson that needs an account.

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLock } from "@fortawesome/free-solid-svg-icons";
import { useT } from "@/components/i18n/I18nProvider";
import { FREE_LESSONS_PER_LEVEL } from "@/lib/lessons/freeLessons";

export function LockedLesson() {
  const { t } = useT();
  return (
    <section
      aria-labelledby="locked-lesson-title"
      className="m-auto w-full max-w-md px-4 pb-6 pt-[var(--hamburger-safe)] text-center text-[var(--learner-text)]"
    >
      <div className="rounded-2xl bg-white p-8 shadow-md">
        <FontAwesomeIcon icon={faLock} className="mb-4 text-3xl text-[var(--learner-nav)]" aria-hidden />
        <h1 id="locked-lesson-title" className="mb-2 text-xl font-extrabold">
          {t("guest.locked_title")}
        </h1>
        <p className="mb-6 text-sm">{t("guest.locked_body", { count: FREE_LESSONS_PER_LEVEL })}</p>
        <Link
          href="/learner/register"
          className="block rounded-xl bg-[var(--learner-nav)] px-4 py-3 text-sm font-bold text-white hover:brightness-110"
        >
          {t("guest.create_account")}
        </Link>
        <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold">
          <Link href="/learner/login" className="hover:underline">
            {t("nav.login")}
          </Link>
          <Link href="/learner/hsk" className="hover:underline">
            {t("guest.back_to_free")}
          </Link>
        </div>
      </div>
    </section>
  );
}
