"use client";

// components/page/learner/competition/RoomHeader.tsx
// The play screen's top bar: the dark room-code pill with a copy button, and the
// source chip ("HSK 2 · Lesson 2").

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faCopy } from "@fortawesome/free-solid-svg-icons";
import { useT } from "@/components/i18n/I18nProvider";
import { roomChipParts } from "@/lib/competition/roomLogic";
import type { CompetitionRoom } from "@/lib/types/competition";

const COPIED_MS = 1500;

export function RoomHeader({ room }: { room: CompetitionRoom | null }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(id);
  }, [copied]);

  const code = room?.room_code ?? "";
  const chip = room ? roomChipParts(room) : null;
  const chipText = chip
    ? chip.lesson
      ? t("competition.lesson_chip", { level: chip.source, lesson: chip.lesson })
      : chip.source
    : "";

  async function copyCode() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      /* clipboard unavailable (insecure origin) — the code is still on screen */
    }
  }

  return (
    <header className="cp-room-header">
      <div className="cp-room-pin">
        <span className="cp-room-pin-label">{t("competition.room_label")}:</span>
        <strong>{code}</strong>
        <button
          type="button"
          className="cp-room-copy"
          onClick={() => void copyCode()}
          title={t("competition.copy_room_code")}
          aria-label={t("competition.copy_room_code")}
        >
          <FontAwesomeIcon icon={copied ? faCheck : faCopy} aria-hidden />
        </button>
      </div>
      {chipText && <span className="cp-lesson-chip">{chipText}</span>}
    </header>
  );
}
