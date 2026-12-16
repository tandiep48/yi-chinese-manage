"use client";

// components/page/student_progress/StudentActivity.tsx
// When one student studied: the filter row and the charts it drives.

import { useStudentActivity } from "@/hooks/manage/useStudentActivity";
import { ActivityFilters } from "./ActivityFilters";
import { ActivityReport } from "./ActivityReport";
import { ErrorBanner, Section } from "./ui";

export function StudentActivity({ studentId }: { studentId: number }) {
  const { query, loaded, loading, error, setPeriod, setDate, setIncludeOld } =
    useStudentActivity(studentId);

  return (
    <Section title="Study activity">
      <ActivityFilters
        query={query}
        onPeriod={setPeriod}
        onDate={setDate}
        onIncludeOld={setIncludeOld}
      />
      {error && <ErrorBanner>{error}</ErrorBanner>}
      {loaded ? (
        <div aria-busy={loading} className={`transition-opacity ${loading ? "opacity-50" : ""}`}>
          <ActivityReport data={loaded.data} period={loaded.query.period} />
        </div>
      ) : (
        loading && <div className="h-64 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading" />
      )}
    </Section>
  );
}
