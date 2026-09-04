import { fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import ControlDock from "@/app/components/ControlDock";
import Flashcard from "@/app/components/Flashcard";
import { triggerHaptic } from "@/app/lib/browser-feedback";
import { useStudySession } from "@/app/study/useStudySession";
import { makeCorrectionCard, makeSession } from "../fixtures/study";
import { loadStudyState } from "@/app/lib/persistence/study-api-client";

vi.mock("@/app/lib/persistence/study-api-client", () => ({
  loadStudyState: vi.fn(),
  startRemoteSession: vi.fn(),
  rateRemoteCard: vi.fn(),
  undoRemoteRating: vi.fn(),
}));

const mockedLoadStudyState = vi.mocked(loadStudyState);

describe("accessible study behavior", () => {
  beforeEach(() => {
    const card = makeCorrectionCard();
    const session = makeSession({ startingCardIds: [card.id], queue: [card.id] });
    mockedLoadStudyState.mockResolvedValue({
      cards: [card],
      progress: [],
      dueCardCount: 1,
      activeSession: { ...session, currentCard: card, previews: [], undo: null },
      latestCompletedSummary: null,
      serverNow: "2026-09-03T10:00:00.000Z",
      legacyImportEligible: false,
    });
  });

  test("provides semantic keyboard-focusable controls", () => {
    expect.assertions(8);
    render(<ControlDock onFlip={vi.fn()} onRate={vi.fn()} disabled={false} />);
    for (const name of [/flip card/i, /hard/i, /good/i, /easy/i]) {
      expect(screen.getByRole("button", { name })).toHaveClass("focus-visible:outline-2");
    }
    expect(screen.getByRole("button", { name: /flip card/i })).toHaveAttribute("aria-keyshortcuts", "Space");
    expect(screen.getByRole("button", { name: /hard/i })).toHaveAttribute("aria-keyshortcuts", "1");
    expect(screen.getByRole("button", { name: /good/i })).toHaveAttribute("aria-keyshortcuts", "2");
    expect(screen.getByRole("button", { name: /easy/i })).toHaveAttribute("aria-keyshortcuts", "3");
  });

  test("exposes only the active correction card as a control", () => {
    expect.assertions(3);
    const card = makeCorrectionCard();
    render(
      <>
        <Flashcard card={card} side="front" onFlip={vi.fn()} onRate={vi.fn()} isTop stackIndex={0} disabled={false} />
        <Flashcard card={{ ...card, id: "00000000-0000-4000-8000-000000000003" }} side="front" onFlip={vi.fn()} onRate={vi.fn()} isTop={false} stackIndex={1} disabled={false} />
      </>,
    );
    expect(screen.getAllByRole("button", { name: /reveal french correction/i })).toHaveLength(1);
    expect(screen.getAllByText("Phrase à corriger")).toHaveLength(2);
    expect(screen.getAllByText("B1")).toHaveLength(4);
  });

  test("ignores vibration failures", () => {
    expect.assertions(1);
    vi.stubGlobal("navigator", { vibrate: vi.fn(() => { throw new Error("blocked"); }) });
    expect(() => triggerHaptic(10)).not.toThrow();
  });

  test("does not fire shortcuts from editable fields", async () => {
    expect.hasAssertions();
    const { result } = renderHook(() => useStudySession());
    await waitFor(() => expect(result.current.view.status).toBe("active"));
    const input = document.createElement("textarea");
    document.body.append(input);
    fireEvent.keyDown(input, { key: "1" });
    expect(result.current.view.status === "active" && result.current.view.session.counts.hard).toBe(0);
  });
});