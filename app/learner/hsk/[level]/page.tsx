"use client";

// app/learner/hsk/[level]/page.tsx
// Step 2 of the lesson flow — pick a lesson within an HSK level.

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGraduationCap, faLock, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { getLevel, filterLessonsByQuery } from "@/lib/lessons/lessons";
import { hskImageUrl, lessonImageUrl } from "@/lib/gcs";
import { GcsImage } from "@/components/shared/customer_ui/GcsImage/GcsImage";
import { useLessonPicker } from "@/hooks/lesson/useLessonPicker";
import { ProgressLines } from "@/components/page/learner/picker/PickerProgress";
import { useT } from "@/components/i18n/I18nProvider";
import { useIsGuest } from "@/components/auth/useIsGuest";
import { FREE_LESSONS_PER_LEVEL, isFreeLessonNumber } from "@/lib/lessons/freeLessons";
import "@/components/page/learner/picker/lesson-picker.css";

export default function LessonPickerPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level } = use(params);
  const { t } = useT();
  const hsk = getLevel(level);
  if (!hsk) notFound();

  const { loading, error, lessons } = useLessonPicker(hsk.key);

  const guest = useIsGuest();
  const [query, setQuery] = useState("");

  // Client-side filter over the lessons already loaded for this level — the search
  // runs in the browser against the loaded list, no extra request.
  const filtered = useMemo(() => filterLessonsByQuery(lessons, query), [lessons, query]);

  return (
    <div className="lesson-picker">
      <div className="picker-wrap">
        <div className="picker-toolbar-section">
          <Link href="/learner/hsk" className="picker-back-button">
            ← {t("picker.back_to_levels")}
          </Link>
        </div>

        <div className={`picker-header-section${hsk.dark ? " dark" : ""}`} style={{ backgroundColor: hsk.color }}>
          <div className="picker-header-col1">
            <GcsImage
              className="picker-header-hsk-img"
              src={hskImageUrl(hsk.level)}
              alt={hsk.label}
              // Fall back to a graduation-cap tile if the HSK cover is unavailable.
              onFallbackFailed={(img) => {
                img.style.display = "none";
                img.parentElement
                  ?.querySelector<HTMLElement>(".picker-header-image")
                  ?.style.setProperty("display", "flex");
              }}
            />
            <div className="picker-header-image" style={{ display: "none" }}>
              <FontAwesomeIcon icon={faGraduationCap} />
            </div>
          </div>
          <div className="picker-header-col2">
            <h2>{t("picker.select_lesson")}</h2>
            <p className="subtitle">
              {loading
                ? t("picker.loading_lessons")
                : t("picker.lessons_available", { count: lessons.length })}
            </p>
            {guest && (
              <p className="subtitle">{t("guest.free_note", { count: FREE_LESSONS_PER_LEVEL })}</p>
            )}
          </div>
        </div>

        {!loading && !error && lessons.length > 0 && (
          <div className="picker-search-row">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="picker-search-icon" aria-hidden />
            <input
              type="search"
              className="picker-search-input"
              placeholder={t("picker.search_placeholder")}
              aria-label={t("picker.search_placeholder")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}

        <div className="lesson-list">
          {error ? (
            <p style={{ color: "var(--danger, #dc2626)", textAlign: "center" }}>
              {t("picker.failed_load_lessons")}
            </p>
          ) : !loading && lessons.length === 0 ? (
            <p style={{ color: "var(--text-muted)", textAlign: "center" }}>
              {t("picker.no_lessons_found")}
            </p>
          ) : !loading && filtered.length === 0 ? (
            <p style={{ color: "var(--text-muted)", textAlign: "center" }}>
              {t("picker.no_lessons_match")}
            </p>
          ) : (
            filtered.map((ls) => {
              const locked = guest && !isFreeLessonNumber(ls.lesson);
              return (
                <Link
                  key={ls.lesson}
                  // The pinyin lesson (HSK1 L1) has no real passages — it opens the
                  // dedicated pinyin guide instead of the (empty) part picker.
                  href={ls.isPinyinLesson ? "/learner/lesson/basic-pinyin" : `/learner/hsk/${hsk.key}/${ls.lesson}`}
                  className={`lesson-card${locked ? " locked" : ""}`}
                >
                  <div className="lesson-card-img-wrap">
                    <GcsImage
                      className="lesson-card-img"
                      src={lessonImageUrl(hsk.key, ls.lesson)}
                      alt=""
                      loading="lazy"
                      // Hide the image column when a lesson has no cover (e.g. pinyin / Other).
                      onFallbackFailed={(img) => {
                        const wrap = img.parentElement;
                        if (wrap) wrap.style.display = "none";
                      }}
                    />
                  </div>
                  <div className="lesson-card-body">
                    {ls.title ? (
                      <>
                        <div className="lesson-card-title">{ls.title}</div>
                        <div className="lesson-card-preview">
                          {ls.lesson === "Other" ? t("picker.other_passages") : `${t("picker.lesson_prefix")} ${ls.lesson}`}
                        </div>
                      </>
                    ) : (
                      <div className="lesson-card-title">
                        {ls.lesson === "Other" ? t("picker.other_passages") : `${t("picker.lesson_prefix")} ${ls.lesson}`}
                      </div>
                    )}
                    {!locked && <ProgressLines progress={ls.progress} />}
                    <div className="lesson-card-count">
                      {locked ? (
                          <>
                            <FontAwesomeIcon icon={faLock} aria-hidden /> {t("guest.needs_account")}
                          </>
                        ) : ls.isPinyinLesson ? (
                          t("picker.pinyin_guide")
                        ) : (
                          t("picker.parts_count", { count: ls.partCount })
                        )}
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
