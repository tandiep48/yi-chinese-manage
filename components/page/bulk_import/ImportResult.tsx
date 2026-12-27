"use client";

// components/page/bulk_import/ImportResult.tsx
// The state of one import job: progress while it runs, then what would change (or was
// saved), the rows with errors and a sample of the updates.

import type { ImportJob } from "@/lib/api/schemas/bulk_import";

const th = "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-500";
const td = "px-3 py-2 align-top text-sm text-slate-700";
const tableBox = "max-h-80 overflow-auto rounded-xl border border-slate-200 bg-white";

const TILES = [
  { key: "new", label: "New", tone: "text-emerald-600" },
  { key: "update", label: "Updated", tone: "text-indigo-600" },
  { key: "unchanged", label: "Unchanged", tone: "text-slate-500" },
  { key: "error", label: "Errors", tone: "text-red-600" },
] as const;

const HEADINGS: Record<ImportJob["status"], string> = {
  checking: "Checking the file…",
  ready: "Nothing is saved yet. Check what will change:",
  saving: "Saving… You can keep using the site.",
  done: "Import finished. Saved:",
  failed: "Import stopped",
};

const shown = (value: string | number | null) => (value === null || value === "" ? "(blank)" : value);

export function ImportResult({ job }: { job: ImportJob }) {
  const running = job.status === "checking" || job.status === "saving";
  const percent = job.total ? Math.round((job.processed / job.total) * 100) : 0;

  return (
    <section className="space-y-4" aria-label="Import result">
      <div role="status">
        <h2 className="text-sm font-semibold text-slate-800">{HEADINGS[job.status]}</h2>
        <p className="mt-1 text-xs text-slate-500">
          {job.filename} · {job.processed.toLocaleString()} of {job.total.toLocaleString()} rows
        </p>
      </div>

      {running && (
        <div
          role="progressbar"
          aria-label="Import progress"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 overflow-hidden rounded-full bg-slate-200"
        >
          <div className="h-full bg-indigo-500 transition-all" style={{ width: `${percent}%` }} />
        </div>
      )}

      {job.message && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {job.message}
        </p>
      )}

      {job.ignored_columns.length > 0 && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
          Columns not used: {job.ignored_columns.join(", ")}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TILES.map(({ key, label, tone }) => (
          <div key={key} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <dt className="text-xs font-medium text-slate-500">{label}</dt>
            <dd className={`text-xl font-semibold ${tone}`}>{job.counts[key].toLocaleString()}</dd>
          </div>
        ))}
      </dl>

      {job.errors.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">
            Rows with errors (left out)
            {job.counts.error > job.errors.length && `, first ${job.errors.length}`}
          </h3>
          <div className={tableBox}>
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <th className={th}>Row</th>
                  <th className={th}>Entry</th>
                  <th className={th}>Problem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {job.errors.map((e) => (
                  <tr key={e.row}>
                    <td className={td}>{e.row}</td>
                    <td className={td}>{e.key || "–"}</td>
                    <td className={`${td} text-red-600`}>{e.error}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {job.changes.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">
            Updates to existing entries
            {job.counts.update > job.changes.length && `, first ${job.changes.length}`}
          </h3>
          <div className={tableBox}>
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <th className={th}>Row</th>
                  <th className={th}>Entry</th>
                  <th className={th}>Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {job.changes.map((c) => (
                  <tr key={c.row}>
                    <td className={td}>{c.row}</td>
                    <td className={td}>{c.key}</td>
                    <td className={td}>
                      {Object.entries(c.changes).map(([field, [before, after]]) => (
                        <p key={field} className="[overflow-wrap:anywhere]">
                          <span className="font-medium">{field}:</span>{" "}
                          <span className="text-slate-400">{shown(before)}</span> → {shown(after)}
                        </p>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
