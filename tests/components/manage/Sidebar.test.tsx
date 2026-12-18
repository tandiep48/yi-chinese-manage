// tests/components/manage/Sidebar.test.tsx
// The manage menu lists only the pages the account's role can open.

import { it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { Sidebar } from "@/components/layout/Sidebar";

let permissions: string[] = [];

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/manage/student_progress/4",
}));
vi.mock("@/components/auth/AuthProvider", () => ({
  useAuth: () => ({ user: { username: "ana", role: "r", permissions }, logout: vi.fn() }),
}));

const links = () => screen.getAllByRole("link").map((a) => a.textContent);

it("gives an analyst only Student Progress", () => {
  permissions = ["manage:access", "student_progress:read"];
  render(<Sidebar />);
  expect(links()).toEqual(["Student Progress"]);
});

it("hides users and student progress from an editor", () => {
  permissions = ["manage:access", "vocab:read", "passage:read", "support:read"];
  render(<Sidebar />);
  expect(links()).toEqual(["Dashboard", "Vocabulary", "Passages", "Support"]);
});
