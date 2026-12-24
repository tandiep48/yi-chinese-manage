// lib/auth/permissions.ts
// Permission names mirror the `permissions` table in Learning/schema_sql_file/schema.sql.

import type { AuthUser } from "@/lib/types/user";

export const MANAGE_ACCESS = "manage:access";

type Account = Pick<AuthUser, "permissions"> | null | undefined;

// The permission each manage page needs to load its data, in menu order.
const PAGE_PERMISSIONS: Record<string, string> = {
  "/manage": "vocab:read",
  "/manage/vocab": "vocab:read",
  "/manage/passage": "passage:read",
  "/manage/book": "book:read",
  "/manage/user": "user:read",
  "/manage/student_progress": "student_progress:read",
  "/manage/question": "question:read",
  "/manage/grammar_rule": "grammar_rule:read",
  "/manage/support": "support:read",
  "/manage/grammar_context": "grammar_context:read",
  "/manage/import": "vocab:write",
};

export function hasPermission(user: Account, permission: string): boolean {
  return !!user?.permissions?.includes(permission);
}

export function canAccessManage(user: AuthUser | null | undefined): boolean {
  return hasPermission(user, MANAGE_ACCESS);
}

// Where an account lands in the manage area: the first page its role can open. The
// dashboard is the fallback, so there is always somewhere to send them.
export function manageHome(user: Account): string {
  const first = Object.entries(PAGE_PERMISSIONS).find(([, p]) => hasPermission(user, p));
  return first?.[0] ?? "/manage";
}

export function canOpenManagePage(user: Account, pathname: string): boolean {
  const page = pathname.split("/").slice(0, 3).join("/"); // "/manage/vocab/12" → "/manage/vocab"
  const permission = PAGE_PERMISSIONS[page];
  return !permission || hasPermission(user, permission) || page === manageHome(user);
}
