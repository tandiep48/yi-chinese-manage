"use client";

// components/layout/ManageShell.tsx
// Auth gate for /manage: signed-out users and accounts whose role lacks
// "manage:access" are sent to /manage/login, and a page the role cannot open sends
// them to one it can. The login page itself renders bare.
// This is UX only — the /api/admin routes enforce the same permissions server-side.

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Sidebar } from "@/components/layout/Sidebar";
import { canAccessManage, canOpenManagePage, manageHome } from "@/lib/auth/permissions";

export const MANAGE_LOGIN_PATH = "/manage/login";

export function ManageShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isLoginPage = pathname === MANAGE_LOGIN_PATH;
  const signedIn = canAccessManage(user);
  const allowed = signedIn && canOpenManagePage(user, pathname);

  useEffect(() => {
    if (loading || isLoginPage || allowed) return;
    router.replace(signedIn ? manageHome(user) : MANAGE_LOGIN_PATH);
  }, [loading, isLoginPage, allowed, signedIn, user, router]);

  if (isLoginPage) return <>{children}</>;

  if (loading || !allowed) {
    return (
      <div
        role="status"
        className="flex h-full items-center justify-center text-sm text-slate-400"
      >
        Checking access…
      </div>
    );
  }

  return (
    <div className="h-full flex">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">{children}</div>
    </div>
  );
}
