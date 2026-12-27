"use client";

// components/page/learner/profile/ProfileDetailsForm.tsx
// The learner's optional details: name or nickname, target HSK level, reason for
// learning and daily study goal. Remount it (key = user id) to load another account.

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useT } from "@/components/i18n/I18nProvider";
import type { StatusMessage } from "@/hooks/profile/useProfile";
import { updateProfileDetails } from "@/lib/api/learner/profile";
import { HSK_LEVELS } from "@/lib/lessons/lessons";
import { LEARNING_GOALS, type LearningGoal, type ProfileDetails } from "@/lib/types/user";
import "./profile-details.css";

// Same limits as entity/user/profile_service.py.
const NAME_MAX = 100;
const MINUTES_MIN = 5;
const MINUTES_MAX = 480;

const EMPTY: StatusMessage = { text: "", type: "" };

export function ProfileDetailsForm({ initial }: { initial: ProfileDetails }) {
  const { t } = useT();
  const { patchUser } = useAuth();
  const [name, setName] = useState(initial.full_name ?? "");
  const [target, setTarget] = useState(String(initial.target_level ?? ""));
  const [goal, setGoal] = useState<string>(initial.learning_goal ?? "");
  const [minutes, setMinutes] = useState(String(initial.daily_goal_minutes ?? ""));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<StatusMessage>(EMPTY);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(EMPTY);
    try {
      const saved = await updateProfileDetails({
        full_name: name.trim() || null,
        target_level: target ? Number(target) : null,
        learning_goal: (goal || null) as LearningGoal | null,
        daily_goal_minutes: minutes ? Number(minutes) : null,
      });
      patchUser(saved);
      setMessage({ text: t("profile.details_saved"), type: "success" });
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : t("profile.details_failed"),
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <form className="details-form" onSubmit={submit}>
        <label>
          {t("profile.full_name")}
          <input
            value={name}
            maxLength={NAME_MAX}
            autoComplete="name"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          {t("profile.target_level")}
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">{t("profile.not_set")}</option>
            {HSK_LEVELS.map(({ level }) => (
              <option key={level} value={level}>{`HSK ${level}`}</option>
            ))}
          </select>
        </label>
        <label>
          {t("profile.learning_goal")}
          <select value={goal} onChange={(e) => setGoal(e.target.value)}>
            <option value="">{t("profile.not_set")}</option>
            {LEARNING_GOALS.map((g) => (
              <option key={g} value={g}>{t(`profile.goal_${g}`)}</option>
            ))}
          </select>
        </label>
        <label>
          {t("profile.daily_goal")}
          <input
            type="number"
            inputMode="numeric"
            min={MINUTES_MIN}
            max={MINUTES_MAX}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </label>
        <button className="btn primary" type="submit" disabled={saving}>
          {t("profile.save_details")}
        </button>
      </form>
      <div role="status" className={`profile-message ${message.type}`}>{message.text}</div>
    </>
  );
}
