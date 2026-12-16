"use client";

// components/page/student_progress/MarkOldData.tsx
// Marks every current trainer answer of one HSK level as old data, for when that
// level's lessons are replaced. The counts are shown for confirmation first.

import { useState } from "react";
import { Modal } from "@/components/shared/manager_ui/Modal/Modal";
import { useToast } from "@/components/shared/manager_ui/Toast/Toast";
import { markOldData, previewOldData } from "@/lib/api/manage/trainerRecord";
import type { OldDataPreview } from "@/lib/types/trainerRecord";

// Trainer answers exist for all nine HSK v3 levels.
const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const n = (value: number) => value.toLocaleString("en");

export function MarkOldData({ onMarked }: { onMarked: () => void }) {
  const { toast } = useToast();
  const [level, setLevel] = useState(1);
  const [preview, setPreview] = useState<OldDataPreview | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Request failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const check = () => run(async () => setPreview(await previewOldData(level)));

  const confirm = () =>
    run(async () => {
      const marked = await markOldData(level);
      setPreview(null);
      toast(
        `HSK ${level}: ${n(marked.vocab_records + marked.lesson_records)} answers marked as old.`,
        "success"
      );
      onMarked();
    });

  const empty = preview !== null && preview.vocab_records + preview.lesson_records === 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-800">Mark old data</h2>
      <p className="mt-1 max-w-2xl text-sm text-slate-500">
        Use this when an HSK level gets new lessons. Learners&apos; existing vocab and lesson
        trainer answers for that level stop counting towards their progress.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <select
          aria-label="HSK level"
          value={level}
          onChange={(e) => setLevel(Number(e.target.value))}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          {LEVELS.map((l) => (
            <option key={l} value={l}>HSK {l}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={check}
          disabled={busy}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors shadow-sm"
        >
          Mark as old…
        </button>
      </div>

      <Modal
        open={preview !== null}
        title={`Mark HSK ${level} answers as old?`}
        onClose={() => setPreview(null)}
      >
        {preview && (
          <div className="space-y-4 text-sm text-slate-600">
            {empty ? (
              <p>There are no current trainer answers for HSK {level}.</p>
            ) : (
              <>
                <p>
                  This marks <strong>{n(preview.vocab_records)}</strong> vocab answers and{" "}
                  <strong>{n(preview.lesson_records)}</strong> lesson answers from{" "}
                  <strong>{n(preview.learners)}</strong> learner(s).
                </p>
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
                  Those learners lose their learned words for HSK {level}. The answers stay in the
                  database, but this page cannot undo the change.
                </p>
              </>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded-lg px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 transition-colors"
              >
                {empty ? "Close" : "Cancel"}
              </button>
              {!empty && (
                <button
                  type="button"
                  onClick={confirm}
                  disabled={busy}
                  className="rounded-lg bg-rose-600 px-5 py-2 font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition-colors shadow-sm"
                >
                  {busy ? "Marking…" : `Mark HSK ${level} as old`}
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
