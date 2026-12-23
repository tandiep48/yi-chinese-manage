// tests/lib/api/managePassageVocab.test.ts
// Linking and unlinking a passage word always names the sense by `word_id`.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { apiFetch } from "@/lib/api/client";
import { addPassageVocab, removePassageVocab } from "@/lib/api/manage/passage";

vi.mock("@/lib/api/client", () => ({ apiFetch: vi.fn().mockResolvedValue({}) }));

const mockFetch = vi.mocked(apiFetch);

describe("passage vocabulary links", () => {
  beforeEach(() => mockFetch.mockClear());

  it("POSTs the word and its sense id", async () => {
    await addPassageVocab("H1_1_1", "会", 29025);
    const [path, options] = mockFetch.mock.calls[0];
    expect(path).toBe("/api/admin/passage/H1_1_1/vocabulary");
    expect((options as RequestInit).method).toBe("POST");
    expect(JSON.parse((options as RequestInit).body as string)).toEqual({ cn: "会", word_id: 29025 });
  });

  it("DELETEs one sense with word_id in the query", async () => {
    await removePassageVocab("H1_1_1", "会", 70);
    const [path, options] = mockFetch.mock.calls[0];
    expect(path).toBe(`/api/admin/passage/H1_1_1/vocabulary/${encodeURIComponent("会")}?word_id=70`);
    expect((options as RequestInit).method).toBe("DELETE");
  });
});
