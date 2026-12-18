"use client";

// components/page/student_progress/StudentListPage.tsx
// Every student with their key numbers; a row opens that student's progress. Admins
// who may edit users also get the old-data control here.

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { TopBar } from "@/components/layout/TopBar";
import { Pagination } from "@/components/shared/manager_ui/Pagination/Pagination";
import { SearchBox } from "@/components/shared/manager_ui/SearchBox/SearchBox";
import { SkeletonTable } from "@/components/shared/manager_ui/SkeletonRow/SkeletonRow";
import { useStudents } from "@/hooks/manage/useStudents";
import { hasPermission } from "@/lib/auth/permissions";
import { dateLabel, durationLabel } from "@/lib/studentProgress/activity";
import { MarkOldData } from "./MarkOldData";
import { ErrorBanner, tdCls, thCls } from "./ui";

const HEADERS = ["Student", "HSK level", "Words learned", "Lesson parts done", "Study time", "Last active"];

export function StudentListPage() {
  const { user } = useAuth();
  const { data, search, loading, error, setPage, setSearch, refresh } = useStudents();
  const students = data?.items ?? [];

  return (
    <div className="flex flex-col flex-1 overflow-auto">
      <TopBar
        title="Student Progress"
        subtitle={data ? `${data.total.toLocaleString("en")} students` : undefined}
      />

      <main className="flex-1 space-y-6 p-6">
        <SearchBox
          id="student-search"
          label="Search students"
          placeholder="Search by username…"
          onSearch={setSearch}
        />

        {error && <ErrorBanner>{error}</ErrorBanner>}

        {!error && (
          <div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-100" aria-busy={loading}>
                <thead className="bg-slate-50">
                  <tr>
                    {HEADERS.map((h) => <th key={h} className={thCls}>{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <SkeletonTable cols={HEADERS.length} rows={6} />
                  ) : students.length === 0 ? (
                    <tr>
                      <td colSpan={HEADERS.length} className="px-4 py-12 text-center text-sm text-slate-500">
                        {search ? `No student matches “${search}”.` : "There are no students yet."}
                      </td>
                    </tr>
                  ) : (
                    students.map((s) => (
                      <tr key={s.id} className="transition-colors hover:bg-slate-50">
                        <td className={tdCls}>
                          <Link
                            href={`/manage/student_progress/${s.id}`}
                            className="font-medium text-indigo-600 hover:underline"
                          >
                            {s.username}
                          </Link>
                        </td>
                        <td className={tdCls}>{s.level ?? 1}</td>
                        <td className={`${tdCls} tabular-nums`}>{s.words_learned.toLocaleString("en")}</td>
                        <td className={`${tdCls} tabular-nums`}>{s.lessons_done.toLocaleString("en")}</td>
                        <td className={`${tdCls} tabular-nums`}>{durationLabel(s.study_ms)}</td>
                        <td className={`${tdCls} whitespace-nowrap`}>{dateLabel(s.last_active_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {data && (
              <Pagination
                page={data.page}
                totalPages={data.total_pages}
                total={data.total}
                pageSize={data.page_size}
                onPageChange={setPage}
              />
            )}
          </div>
        )}

        {hasPermission(user, "user:write") && <MarkOldData onMarked={refresh} />}
      </main>
    </div>
  );
}
