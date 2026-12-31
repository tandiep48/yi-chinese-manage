"use client";

// components/page/learner/pinyin/PinyinGuideLayout.tsx
// Shared chrome for the two pinyin guides (HSK 1 Lesson 1): heading and the Basic /
// Advanced tabs. Each tab is a route, styled like the learning-page tab bar.

import Link from "next/link";
import { useT } from "@/components/i18n/I18nProvider";
import "@/components/page/learner/picker/learning-tabs.css";
import "./pinyin-guide.css";

const TABS = ["basic", "advanced"] as const;

export function PinyinGuideLayout({
  active,
  children,
}: {
  active: (typeof TABS)[number];
  children: React.ReactNode;
}) {
  const { t } = useT();

  return (
    <div className="pinyin-guide">
      <h2 className="pinyin-heading">{t("pinyin.lesson_heading")}</h2>
      <div className="learning-tabs" role="tablist">
        {TABS.map((tab) => (
          <Link
            key={tab}
            href={`/learner/lesson/${tab}-pinyin`}
            role="tab"
            aria-selected={tab === active}
            className={`learning-tab${tab === active ? " active" : ""}`}
          >
            {t(`pinyin.${tab}`)}
          </Link>
        ))}
      </div>
      {children}
    </div>
  );
}
