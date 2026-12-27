"use client";

// components/page/learner/profile/ProfilePage.tsx
// Learner profile page, ported from Learning/web_app/templates/profile/profile.html
// (+ profile.js / profile.css) and the embedded review panel (review.js). Root
// carries `.profile-page` so the ported CSS in globals.css is scoped to it.

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCamera } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/components/auth/AuthProvider";
import { useT } from "@/components/i18n/I18nProvider";
import { useProfile } from "@/hooks/profile/useProfile";
import { useProfileStats } from "@/hooks/profile/useProfileStats";
import { badgeUrl } from "@/lib/gcs";
import { GcsImage } from "@/components/shared/customer_ui/GcsImage/GcsImage";
import { AvatarModal } from "./AvatarModal";
import { LearningStatistics } from "./LearningStatistics";
import { PasswordForm } from "./PasswordForm";
import { ProfileDetailsForm } from "./ProfileDetailsForm";
import { ReviewPanel } from "./ReviewPanel";
import "./profile-page.css";

export function ProfilePage() {
  const { t, lang } = useT();
  const { user } = useAuth();
  const p = useProfile();
  const s = useProfileStats();

  const badge = badgeUrl(p.level);
  const initial = p.username ? p.username[0].toUpperCase() : "";

  return (
    <main className="profile-page">
      <div className="profile-topbar">
        <Link href="/learner" className="profile-link">
          &larr; {t("profile.dashboard")}
        </Link>
      </div>

      <section className="profile-header">
        <div className="profile-header-main">
          <button
            type="button"
            className="profile-avatar-wrap"
            title={t("profile.upload_avatar")}
            onClick={p.openModal}
          >
            {p.avatarUrl ? (
              <img className="profile-avatar-img" src={p.avatarUrl} alt="" />
            ) : (
              <div className="profile-avatar-fallback">{initial}</div>
            )}
            <span className="profile-avatar-overlay">
              <FontAwesomeIcon icon={faCamera} aria-hidden />
            </span>
          </button>
          <div className="profile-heading">
            <h1>{user?.full_name || p.username}</h1>
            <p>{user?.full_name ? `${p.username} · ${p.email}` : p.email}</p>
            {user?.created_at && (
              <p className="profile-joined">
                {t("profile.joined", {
                  date: new Date(user.created_at).toLocaleDateString(lang === "vi" ? "vi-VN" : "en-GB"),
                })}
              </p>
            )}
          </div>
        </div>
        {badge && (
          <div className="profile-badge-col">
            <GcsImage
              className="profile-badge-img"
              src={badge}
              alt={`${t("profile.badge")} HSK ${p.level}`}
            />
          </div>
        )}
      </section>

      <AvatarModal
        open={p.modalOpen}
        message={p.avatarMsg}
        uploading={p.uploading}
        onClose={p.closeModal}
        onSubmit={p.submitAvatar}
      />

      {user && (
        <section className="profile-section">
          <h2>{t("profile.personal_details")}</h2>
          <ProfileDetailsForm key={user.id} initial={user} />
        </section>
      )}

      {/* Moved off the dashboard in Phase 5 (docs/plans/dashboard-tabs.md §1).
          The heading comes from .profile-section, like every block here. */}
      <section className="profile-section">
        <h2>{t("dashboard.learning_statistics")}</h2>
        {s.loading ? (
          <p className="profile-stats-loading">{t("profile.statistics_loading")}</p>
        ) : (
          <LearningStatistics stats={s.stats} wordsDays={s.wordsDays} timeDays={s.timeDays} />
        )}
      </section>

      <section className="profile-section">
        <h2>{t("profile.review_practices")}</h2>
        <ReviewPanel />
      </section>

      <section className="profile-section">
        <h2>{t("profile.change_password")}</h2>
        <PasswordForm
          message={p.passwordMsg}
          changing={p.changing}
          onSubmit={p.submitPassword}
        />
      </section>
    </main>
  );
}
