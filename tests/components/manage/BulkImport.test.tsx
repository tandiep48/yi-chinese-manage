// tests/components/manage/BulkImport.test.tsx
// Upload → check → save, with the background job polled in between.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { BulkImport } from "@/components/page/bulk_import/BulkImport";
import { getImportJob, saveImportJob, uploadImport } from "@/lib/api/manage/bulkImport";
import type { ImportJob } from "@/lib/api/schemas/bulk_import";

let permissions: string[] = [];
vi.mock("@/lib/api/manage/bulkImport");
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => ({ user: { permissions } }) }));

const job = (over: Partial<ImportJob>): ImportJob => ({
  id: "j1", kind: "vocabulary", filename: "words.xlsx", status: "checking", total: 4, processed: 0,
  counts: { new: 0, update: 0, unchanged: 0, error: 0 }, errors: [], changes: [],
  ignored_columns: [], message: null, ...over,
});

const READY = job({
  status: "ready", processed: 4, counts: { new: 1, update: 1, unchanged: 1, error: 1 },
  errors: [{ row: 5, key: "长", error: "several meanings" }],
  changes: [{ row: 3, key: "好", changes: { meaning_en: [null, "good"] } }],
  ignored_columns: ["note"],
});

const button = (name: string) => screen.getByRole("button", { name });
const poll = () => act(() => vi.advanceTimersByTimeAsync(1000));

async function uploadFile() {
  const file = new File(["cn"], "words.xlsx");
  fireEvent.change(screen.getByLabelText(/^File/), { target: { files: [file] } });
  await act(async () => fireEvent.click(button("Check file")));
  return file;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetAllMocks();
  permissions = ["vocab:write", "passage:write", "grammar_rule:write", "grammar_context:write"];
});
afterEach(() => vi.useRealTimers());

describe("BulkImport", () => {
  it("shows the preview first and saves only on request", async () => {
    vi.mocked(uploadImport).mockResolvedValue(job({}));
    vi.mocked(getImportJob).mockResolvedValue(READY);
    render(<BulkImport />);
    expect(button("Check file")).toBeDisabled();
    const file = await uploadFile();
    expect(uploadImport).toHaveBeenCalledWith("vocabulary", file);
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(button("Lessons")).toBeDisabled();

    await poll();
    expect(screen.getByText("several meanings")).toBeInTheDocument();
    expect(screen.getByText("(blank)")).toBeInTheDocument();
    expect(screen.getByText("Columns not used: note")).toBeInTheDocument();
    expect(saveImportJob).not.toHaveBeenCalled();

    vi.mocked(saveImportJob).mockResolvedValue(job({ status: "saving" }));
    vi.mocked(getImportJob).mockResolvedValue({ ...READY, status: "done" });
    await act(async () => fireEvent.click(button("Save 2 rows")));
    await poll();
    expect(screen.getByText("Import finished. Saved:")).toBeInTheDocument();
    const calls = vi.mocked(getImportJob).mock.calls.length;
    await poll();
    expect(getImportJob).toHaveBeenCalledTimes(calls); // polling has stopped

    fireEvent.click(button("Import another file"));
    expect(button("Check file")).toBeDisabled();
  });

  it("offers no save when every row is unchanged or wrong", async () => {
    vi.mocked(uploadImport).mockResolvedValue({
      ...READY, counts: { new: 0, update: 0, unchanged: 3, error: 1 },
    });
    render(<BulkImport />);
    await uploadFile();
    expect(screen.queryByRole("button", { name: /^Save/ })).not.toBeInTheDocument();
  });

  it("shows why a file was refused", async () => {
    vi.mocked(uploadImport).mockRejectedValue(new Error("Missing column in the first row: cn."));
    render(<BulkImport />);
    await uploadFile();
    expect(screen.getByRole("alert")).toHaveTextContent("Missing column");
  });

  it("rides out a dropped poll", async () => {
    vi.mocked(uploadImport).mockResolvedValue(job({}));
    vi.mocked(getImportJob).mockRejectedValueOnce(new Error("offline")).mockResolvedValue(READY);
    render(<BulkImport />);
    await uploadFile();
    await poll();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await poll();
    expect(button("Save 2 rows")).toBeInTheDocument();
  });

  it("uploads grammar contexts as their own type", async () => {
    vi.mocked(uploadImport).mockResolvedValue(job({ kind: "grammar_context" }));
    render(<BulkImport />);
    fireEvent.click(button("Grammar Contexts"));
    const file = await uploadFile();
    expect(uploadImport).toHaveBeenCalledWith("grammar_context", file);
  });

  it("lists only what the role may import", () => {
    permissions = ["vocab:write"];
    render(<BulkImport />);
    expect(button("Vocabulary")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Grammar/ })).not.toBeInTheDocument();
  });
});
