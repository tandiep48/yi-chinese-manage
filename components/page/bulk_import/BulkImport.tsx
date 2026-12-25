"use client";

// components/page/bulk_import/BulkImport.tsx
// Bulk import screen: pick what to import, upload a file, review it, save it.

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ImportResult } from "@/components/page/bulk_import/ImportResult";
import { useBulkImport } from "@/hooks/manage/useBulkImport";
import { importTemplateUrl } from "@/lib/api/manage/bulkImport";
import type { ImportKind } from "@/lib/api/schemas/bulk_import";
import { hasPermission } from "@/lib/auth/permissions";

// The permissions mirror Importer.permission in Learning/web_app/service/bulk_import.
const KINDS: { kind: ImportKind; label: string; permission: string; hint: string }[] = [
  {
    kind: "vocabulary",
    label: "Vocabulary",
    permission: "vocab:write",
    hint: "One word per row. For a word with several meanings, enter the ID of the one to change.",
  },
  {
    kind: "lesson",
    label: "Lessons",
    permission: "passage:write",
    hint: "One dialogue line per row. Import new words as vocabulary first, then the lesson.",
  },
  {
    kind: "grammar",
    label: "Grammar Rules",
    permission: "grammar_rule:write",
    hint: "One rule per row. Enter the ID from the Grammar Rules page to change a rule.",
  },
  {
    kind: "grammar_context",
    label: "Grammar Contexts",
    permission: "grammar_context:write",
    hint:
      "One grammar id per row, with its whole content as JSON. The JSON replaces the current " +
      "content, so copy it from the Grammar Contexts page before you change it.",
  },
  {
    kind: "translation",
    label: "Translations",
    permission: "passage:write",
    hint: "One sentence per row, with an id such as H1_2_1.",
  },
];

const primaryBtn =
  "rounded-lg bg-indigo-500 px-5 py-2 text-sm font-semibold text-white shadow-sm " +
  "transition-colors hover:bg-indigo-600 disabled:opacity-60";
const plainBtn =
  "rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100";

export function BulkImport() {
  const { user } = useAuth();
  const kinds = KINDS.filter((k) => hasPermission(user, k.permission));
  const [chosen, setChosen] = useState<ImportKind>("vocabulary");
  const [file, setFile] = useState<File | null>(null);
  const { job, running, starting, error, upload, save, reset } = useBulkImport();

  const current = kinds.find((k) => k.kind === chosen) ?? kinds[0];
  if (!current) {
    return <p className="p-6 text-sm text-slate-500">Your role cannot import content.</p>;
  }

  const startOver = () => {
    reset();
    setFile(null);
  };

  const choose = (kind: ImportKind) => {
    startOver();
    setChosen(kind);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (file) void upload(current.kind, file);
  };

  const toSave = job ? job.counts.new + job.counts.update : 0;

  return (
    <div className="max-w-5xl space-y-6 p-6">
      <div role="group" aria-label="What to import" className="flex flex-wrap gap-2">
        {kinds.map(({ kind, label }) => (
          <button
            key={kind}
            type="button"
            aria-pressed={kind === current.kind}
            disabled={running || starting}
            onClick={() => choose(kind)}
            className={
              "rounded-lg border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 " +
              (kind === current.kind
                ? "border-indigo-500 bg-indigo-50 text-indigo-600"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {!job && (
        <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-600">{current.hint}</p>
          <p className="text-sm text-slate-600">
            Entries that exist are updated and others are added. Blank cells change nothing, and
            nothing is ever deleted.{" "}
            <a
              href={importTemplateUrl(current.kind)}
              className="font-medium text-indigo-600 underline hover:text-indigo-700"
            >
              Download the template
            </a>
          </p>
          <div>
            <label htmlFor="import-file" className="mb-1 block text-xs font-semibold text-slate-600">
              File (.xlsx or .csv, up to 5 MB and 20,000 rows)
            </label>
            <input
              key={current.kind}
              id="import-file"
              type="file"
              accept=".xlsx,.csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
            />
          </div>
          <button type="submit" disabled={!file || starting} className={primaryBtn}>
            {starting ? "Uploading…" : "Check file"}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {job && (
        <>
          <ImportResult job={job} />
          {!running && (
            <div className="flex flex-wrap gap-3">
              {job.status === "ready" && toSave > 0 && (
                <button type="button" onClick={save} disabled={starting} className={primaryBtn}>
                  {`Save ${toSave.toLocaleString()} ${toSave === 1 ? "row" : "rows"}`}
                </button>
              )}
              <button type="button" onClick={startOver} className={plainBtn}>
                {job.status === "ready" ? "Cancel" : "Import another file"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
