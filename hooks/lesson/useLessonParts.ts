"use client";

// hooks/lesson/useLessonParts.ts
// Parts of the lesson the given passage belongs to, for the lesson-study
// sidebar. Ported from loadSidebarParts()/loadSidebarBookParts() in
// Learning/web_app/static/shared/sidebar.js: HSK passages come from the picker
// endpoints (with progress), book passages from the book detail endpoint (no
// progress).

import { useEffect, useState } from "react";
import { getPassages, getPickerProgress } from "@/lib/api/learner/lessons";
import { getLearnerBook } from "@/lib/api/learner/books";
import {
  groupPassagesByLesson,
  sortPartsByNumber,
  toProgress,
  isBookPassageId,
  isNumberPart,
  hskLevelFromPassageId,
  type Progress,
} from "@/lib/lessons/lessons";

export interface SidebarPart {
  passageId: string;
  partNum: string; // "2", or "" for the number part (rendered as "#")
  isNumber: boolean;
  title?: string | null;
  progress: Progress | null; // null for book parts (no mini-stats)
}

export interface LessonPartsHeader {
  badge: string; // "HSK2" (HSK) or book code
  lessonNum: string; // "2"
  isBook: boolean;
}

export interface UseLessonPartsReturn {
  loading: boolean;
  error: string | null;
  parts: SidebarPart[];
  // The whole lesson's aggregate progress (total vocab + lesson %), for the Exam
  // entry. null for book lessons (no curated progress).
  lessonProgress: Progress | null;
  header: LessonPartsHeader | null;
}

interface LoadedParts {
  parts: SidebarPart[];
  lessonProgress: Progress | null;
}

function partNumberOf(passageId: string): string {
  const seg = passageId.split("_");
  return seg.length > 2 ? seg[2] : "1";
}

function sameLesson(a: string | undefined, b: string): boolean {
  return a?.split("_").slice(0, 2).join("_") === b.split("_").slice(0, 2).join("_");
}

export function useLessonParts(passageId: string): UseLessonPartsReturn {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [parts, setParts] = useState<SidebarPart[]>([]);
  const [lessonProgress, setLessonProgress] = useState<Progress | null>(null);
  const [header, setHeader] = useState<LessonPartsHeader | null>(null);

  useEffect(() => {
    let cancelled = false;
    const seg = passageId.split("_");
    if (!passageId || seg.length < 2) {
      setLoading(false);
      setError("invalid");
      setParts([]);
      setHeader(null);
      return;
    }

    const prefix = seg[0];
    const lessonNum = seg[1];
    const book = isBookPassageId(passageId);
    setLoading(true);
    setError(null);
    // Moving within the lesson keeps its list on screen while the progress refreshes.
    setParts((prev) => (sameLesson(prev[0]?.passageId, passageId) ? prev : []));
    setHeader({
      badge: book ? prefix : hskLevelFromPassageId(passageId),
      lessonNum,
      isBook: book,
    });

    const run = book ? loadBookParts(prefix, lessonNum) : loadHskParts(passageId, lessonNum);
    run
      .then((res) => {
        if (cancelled) return;
        setParts(res.parts);
        setLessonProgress(res.lessonProgress);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "failed");
      })
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [passageId]);

  return { loading, error, parts, lessonProgress, header };
}

async function loadHskParts(passageId: string, lessonNum: string): Promise<LoadedParts> {
  const hskLevel = hskLevelFromPassageId(passageId);
  const [passages, progress] = await Promise.all([
    getPassages(hskLevel),
    getPickerProgress(hskLevel),
  ]);

  const grouped = groupPassagesByLesson(hskLevel, passages);
  const lessonParts = sortPartsByNumber(grouped[lessonNum] ?? []);
  const partsProgress = progress?.parts ?? {};
  // Same lesson-level aggregate the part picker shows (progress.lessons[lessonNum]).
  const lessonEntry = progress?.lessons?.[lessonNum];

  return {
    parts: lessonParts.map((p) => ({
      passageId: p.lesson_id,
      partNum: isNumberPart(p.lesson_id) ? "" : partNumberOf(p.lesson_id),
      isNumber: isNumberPart(p.lesson_id),
      title: p.title,
      progress: partsProgress[p.lesson_id] ? toProgress(partsProgress[p.lesson_id]) : null,
    })),
    lessonProgress: lessonEntry ? toProgress(lessonEntry) : null,
  };
}

async function loadBookParts(bookCode: string, lessonNum: string): Promise<LoadedParts> {
  const data = await getLearnerBook(bookCode);
  const lesson = (data.lessons ?? []).find((l) => String(l.lesson) === String(lessonNum));
  const parts = [...(lesson?.parts ?? [])].sort(
    (a, b) => (parseInt(String(a.part), 10) || 0) - (parseInt(String(b.part), 10) || 0)
  );

  return {
    parts: parts.map((p) => ({
      passageId: p.lesson_id,
      partNum: String(p.part),
      isNumber: false,
      title: null,
      progress: null,
    })),
    lessonProgress: null,
  };
}
