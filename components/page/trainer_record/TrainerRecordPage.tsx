"use client";

// components/page/trainer_record/TrainerRecordPage.tsx
// Trainer activity across all learners, plus the old-data control.

import { useAuth } from "@/components/auth/AuthProvider";
import { TopBar } from "@/components/layout/TopBar";
import { useTrainerActivity } from "@/hooks/manage/useTrainerActivity";
import { hasPermission } from "@/lib/auth/permissions";
import { ActivityFilters } from "./ActivityFilters";
import { ActivityReport } from "./ActivityReport";
import { MarkOldData } from "./MarkOldData";

export function TrainerRecordPage() {
  const { user } = useAuth();
  const { query, loaded, loading, error, setPeriod, setDate, setIncludeOld, refresh } =
    useTrainerActivity();

  return (
    <div className="flex flex-col flex-1 overflow-auto">
      <TopBar title="Trainer Records" subtitle="Vocab and lesson trainer activity of all learners" />

      <main className="flex-1 space-y-6 p-6">
        <ActivityFilters
          query={query}
          onPeriod={setPeriod}
          onDate={setDate}
          onIncludeOld={setIncludeOld}
        />

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {loaded ? (
          <div aria-busy={loading} className={`transition-opacity ${loading ? "opacity-50" : ""}`}>
            <ActivityReport data={loaded.data} period={loaded.query.period} />
          </div>
        ) : (
          loading && <div className="h-64 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading" />
        )}

        {hasPermission(user, "user:write") && <MarkOldData onMarked={refresh} />}
      </main>
    </div>
  );
}
