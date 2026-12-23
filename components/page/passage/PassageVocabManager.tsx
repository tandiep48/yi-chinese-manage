"use client";

// components/page/passage/PassageVocabManager.tsx
// Manage the vocabulary linked to a single passage:
//  - lists linked meanings as removable chips
//  - a searchable picker to add one meaning of an existing word
// A word with several meanings has one vocabulary row (`id`) per meaning, so
// every link, key and busy flag goes by `id`, never by `cn`.
// Self-contained: owns its own fetch/add/remove state per passageId.

import { useEffect, useRef, useState } from "react";
import {
  listPassageVocab,
  addPassageVocab,
  removePassageVocab,
} from "@/lib/api/manage/passage";
import { listVocab } from "@/lib/api/manage/vocab";
import { useToast } from "@/components/shared/manager_ui/Toast/Toast";
import type { Vocab } from "@/lib/types/vocab";

interface PassageVocabManagerProps {
  passageId: string;
}

// The meaning shown beside a word: English, else Vietnamese.
function meaningOf(v: Vocab): string {
  return v.meaning_en || v.meaning_vn || "";
}

// `cn "meaning"` — names one sense in toasts and button titles.
function senseLabel(v: Vocab): string {
  const meaning = meaningOf(v);
  return meaning ? `${v.cn} "${meaning}"` : v.cn;
}

function bySense(a: Vocab, b: Vocab): number {
  return a.cn.localeCompare(b.cn) || a.id - b.id;
}

function SenseText({ v }: { v: Vocab }) {
  const meaning = meaningOf(v);
  return (
    <>
      <span className="font-medium text-slate-800">{v.cn}</span>
      {v.pinyin && <span className="text-xs text-slate-400">{v.pinyin}</span>}
      {meaning && <span className="text-xs text-slate-500 truncate">{meaning}</span>}
    </>
  );
}

export function PassageVocabManager({ passageId }: PassageVocabManagerProps) {
  const { toast } = useToast();

  const [linked, setLinked] = useState<Vocab[]>([]);
  // The passage whose links are loaded; loading until it matches passageId.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const loading = loadedFor !== passageId;
  const [busyId, setBusyId] = useState<number | null>(null);

  // Add-picker state. Suggestions remember the query they answer, so a stale
  // reply never shows and "searching" needs no state of its own.
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ q: string; items: Vocab[] }>({ q: "", items: [] });
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const q = query.trim();
  const searching = results.q !== q;
  const suggestions = searching ? [] : results.items;

  // ── Load linked meanings ───────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    listPassageVocab(passageId)
      .then((res) => {
        if (!cancelled) setLinked(res.items);
      })
      .catch((e) => {
        if (!cancelled) toast(e instanceof Error ? e.message : "Failed to load words.", "error");
      })
      .finally(() => {
        if (!cancelled) setLoadedFor(passageId);
      });
    return () => {
      cancelled = true;
    };
  }, [passageId, toast]);

  // ── Debounced search for suggestions ───────────────────────────────────────
  useEffect(() => {
    if (!q) return;
    let cancelled = false;
    const handle = setTimeout(async () => {
      let items: Vocab[] = [];
      try {
        items = (await listVocab(1, 8, undefined, q)).items;
      } catch {
        // No suggestions on a failed search.
      }
      if (!cancelled) setResults({ q, items });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [q]);

  // ── Close dropdown on outside click ────────────────────────────────────────
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const linkedIds = new Set(linked.map((v) => v.id));

  // ── Add / remove ───────────────────────────────────────────────────────────
  const handleAdd = async (word: Vocab) => {
    if (linkedIds.has(word.id)) return;
    setBusyId(word.id);
    try {
      await addPassageVocab(passageId, word.cn, word.id);
      setLinked((prev) => [...prev, word].sort(bySense));
      toast(`Added ${senseLabel(word)}.`, "success");
      setQuery("");
      setOpen(false);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to add word.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (word: Vocab) => {
    setBusyId(word.id);
    try {
      await removePassageVocab(passageId, word.cn, word.id);
      setLinked((prev) => prev.filter((v) => v.id !== word.id));
      toast(`Removed ${senseLabel(word)}.`, "info");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to remove word.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mt-4 rounded-lg bg-white border border-slate-200 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Linked Vocabulary
        </h4>
        <span className="text-[10px] text-slate-400">
          {loading ? "…" : `${linked.length} word${linked.length === 1 ? "" : "s"}`}
        </span>
      </div>

      {/* Linked chips */}
      {loading ? (
        <p className="text-xs text-slate-400 animate-pulse">Loading words…</p>
      ) : linked.length === 0 ? (
        <p className="text-xs text-slate-400 italic">No words linked yet.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {linked.map((v) => (
            <span
              key={v.id}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-slate-100 pl-3 pr-1.5 py-1 text-sm ring-1 ring-slate-200"
            >
              <SenseText v={v} />
              <button
                type="button"
                title={`Remove ${senseLabel(v)}`}
                disabled={busyId === v.id}
                onClick={() => handleRemove(v)}
                className="ml-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-red-100 hover:text-red-500 transition-colors disabled:opacity-40"
              >
                <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Add picker */}
      <div ref={boxRef} className="relative mt-3 max-w-sm">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search a word to add (Chinese or pinyin)…"
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition-all"
        />

        {open && q && (
          <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
            {searching ? (
              <p className="px-3 py-2 text-xs text-slate-400 animate-pulse">Searching…</p>
            ) : suggestions.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-400 italic">
                No matching words. Create the word in Vocabulary first.
              </p>
            ) : (
              <ul className="max-h-56 overflow-y-auto">
                {suggestions.map((v) => {
                  const already = linkedIds.has(v.id);
                  return (
                    <li key={v.id}>
                      <button
                        type="button"
                        aria-label={already ? `${senseLabel(v)} added` : `Add ${senseLabel(v)}`}
                        disabled={already || busyId === v.id}
                        onClick={() => handleAdd(v)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span className="flex items-baseline gap-2 min-w-0">
                          <SenseText v={v} />
                        </span>
                        <span className="text-xs text-slate-400 shrink-0">
                          {already ? "Added" : "+ Add"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
