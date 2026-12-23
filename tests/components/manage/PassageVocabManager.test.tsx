// tests/components/manage/PassageVocabManager.test.tsx
// A word with several meanings is linked and unlinked one meaning at a time:
// every call names the vocabulary id, and each meaning gets its own chip.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PassageVocabManager } from "@/components/page/passage/PassageVocabManager";
import {
  addPassageVocab,
  listPassageVocab,
  removePassageVocab,
} from "@/lib/api/manage/passage";
import { listVocab } from "@/lib/api/manage/vocab";
import type { Vocab } from "@/lib/types/vocab";

vi.mock("@/lib/api/manage/passage");
vi.mock("@/lib/api/manage/vocab");
const toast = vi.fn();
vi.mock("@/components/shared/manager_ui/Toast/Toast", () => ({
  useToast: () => ({ toast }),
}));

function sense(id: number, meaning_en: string, meaning_vn: string): Vocab {
  return {
    id, cn: "会", pinyin: "huì", meaning_en, meaning_vn,
    audio_key: null, hsk_level: "HSK1", source: null,
  };
}

const can = sense(70, "can", "biết");
const will = sense(29025, "will", "sẽ");

function linkedList(items: Vocab[]) {
  return { lesson_id: "H1_1_1", items, total: items.length };
}

async function searchFor(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(screen.getByPlaceholderText(/Search a word to add/), text);
}

describe("PassageVocabManager", () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(listVocab).mockResolvedValue({
      items: [can, will], total: 2, page: 1, page_size: 8, total_pages: 1,
    });
    vi.mocked(addPassageVocab).mockResolvedValue({
      message: "ok", lesson_id: "H1_1_1", word_id: 29025, cn: "会",
    });
    vi.mocked(removePassageVocab).mockResolvedValue({ message: "ok" });
  });

  afterEach(() => {
    // Duplicate React keys would be reported here.
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("shows pinyin and meaning for each linked meaning of the same word", async () => {
    vi.mocked(listPassageVocab).mockResolvedValue(linkedList([can, will]));
    render(<PassageVocabManager passageId="H1_1_1" />);

    expect(await screen.findByRole("button", { name: 'Remove 会 "can"' })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: 'Remove 会 "will"' })).toBeInTheDocument();
    expect(screen.getByText("can")).toBeInTheDocument();
    expect(screen.getByText("will")).toBeInTheDocument();
    expect(screen.getAllByText("huì")).toHaveLength(2);
    expect(screen.getByText("2 words")).toBeInTheDocument();
  });

  it("adds a second meaning of a word that is already linked", async () => {
    vi.mocked(listPassageVocab).mockResolvedValue(linkedList([can]));
    const user = userEvent.setup();
    render(<PassageVocabManager passageId="H1_1_1" />);
    await screen.findByRole("button", { name: 'Remove 会 "can"' });

    await searchFor(user, "会");
    const addCan = await screen.findByRole("button", { name: '会 "can" added' });
    expect(addCan).toBeDisabled();
    await user.click(screen.getByRole("button", { name: 'Add 会 "will"' }));

    expect(addPassageVocab).toHaveBeenCalledWith("H1_1_1", "会", 29025);
    expect(await screen.findByRole("button", { name: 'Remove 会 "will"' })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: 'Remove 会 "can"' })).toBeInTheDocument();
    expect(toast).toHaveBeenCalledWith('Added 会 "will".', "success");
  });

  it("removes only the chosen meaning", async () => {
    vi.mocked(listPassageVocab).mockResolvedValue(linkedList([can, will]));
    const user = userEvent.setup();
    render(<PassageVocabManager passageId="H1_1_1" />);

    await user.click(await screen.findByRole("button", { name: 'Remove 会 "can"' }));

    expect(removePassageVocab).toHaveBeenCalledWith("H1_1_1", "会", 70);
    expect(screen.queryByRole("button", { name: 'Remove 会 "can"' })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: 'Remove 会 "will"' })).toBeInTheDocument();
    expect(screen.getByText("1 word")).toBeInTheDocument();
  });

  it("keeps the meaning linked when removal fails", async () => {
    vi.mocked(listPassageVocab).mockResolvedValue(linkedList([can]));
    vi.mocked(removePassageVocab).mockRejectedValue(new Error("Server down"));
    const user = userEvent.setup();
    render(<PassageVocabManager passageId="H1_1_1" />);

    await user.click(await screen.findByRole("button", { name: 'Remove 会 "can"' }));

    expect(toast).toHaveBeenCalledWith("Server down", "error");
    expect(screen.getByRole("button", { name: 'Remove 会 "can"' })).toBeEnabled();
  });
});
