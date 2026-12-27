// lib/types/user.ts
// Accounts: the admin CRUD row, the logged-in learner, and the profile summary.
// Mirrors the JSON shapes served by the Flask app in ../../../Learning.

// Why someone learns Chinese; mirrors LEARNING_GOALS in entity/user/profile_service.py.
export const LEARNING_GOALS = ["exam", "study", "work", "travel", "culture", "other"] as const;
export type LearningGoal = (typeof LEARNING_GOALS)[number];

// The optional details a learner edits on the profile page.
export interface ProfileDetails {
  full_name: string | null;
  target_level: number | null;
  learning_goal: LearningGoal | null;
  daily_goal_minutes: number | null;
}

interface AccountState extends ProfileDetails {
  created_at: string | null; // null: the account is older than this field
  email_verified: boolean;
  google_linked: boolean;
}

export interface User extends AccountState {
  id: number;
  username: string;
  email: string;
  level: number | null;
  role: string;
  last_login_at: string | null;
}

// The logged-in learner's session user — returned by /api/auth/*.
// Superset of the admin User shape above (profile/preference fields the
// admin CRUD table doesn't need).
export interface AuthUser extends AccountState {
  id: number;
  username: string;
  email: string;
  level: number | null;
  avatar_path: string | null;
  avatar_url: string | null;
  hanzi_font: string | null;
  hanzi_script: string | null;
  ui_language: string | null;
  // Role name plus the permissions that role holds (see lib/auth/permissions.ts).
  role: string;
  permissions: string[];
  // Unverified, and the server is able to email a code.
  verification_required: boolean;
}

export type UserFormData = {
  username: string;
  email: string;
  password?: string;
  level?: number;
  role?: string;
};

// ─── Profile / review history ─────────────────────────────────────────────
// Backs the ported profile page (Learning/web_app profile.js + review.js).

// GET /api/user/profile-summary → serialize_current_user() under `user`.
// The legacy page uses this only to refresh the avatar + level on view (the
// summary also recomputes/backfills the stored HSK level server-side).
export interface ProfileSummaryUser {
  id: number;
  username: string;
  email: string;
  level: number | null;
  avatar_path: string | null;
  avatar_url: string | null;
  hanzi_font: string | null;
  hanzi_script: string | null;
  ui_language: string | null;
}
