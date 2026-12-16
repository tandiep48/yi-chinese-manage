"use client";

// hooks/manage/useStudents.ts
// Search, paging and data for the student list.

import { useCallback, useEffect, useState } from "react";
import { listStudents } from "@/lib/api/manage/studentProgress";
import type { StudentList } from "@/lib/types/studentProgress";

const PAGE_SIZE = 20;

export function useStudents() {
  const [query, setQuery] = useState({ page: 1, search: "" });
  const [data, setData] = useState<StudentList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listStudents(query.page, PAGE_SIZE, query.search)
      .then((list) => !cancelled && setData(list))
      .catch((e) => {
        if (cancelled) return;
        setData(null);
        setError(e instanceof Error ? e.message : "Failed to load students");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [query, version]);

  const setPage = useCallback((page: number) => setQuery((q) => ({ ...q, page })), []);
  const setSearch = useCallback((search: string) => setQuery({ page: 1, search }), []);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  return { data, search: query.search, loading, error, setPage, setSearch, refresh };
}
