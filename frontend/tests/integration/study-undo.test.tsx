import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { useStudySession } from "@/app/study/useStudySession";
import { loadStudyState, rateRemoteCard, undoRemoteRating } from "@/app/lib/persistence/study-api-client";
import { makeCorrectionCard, makeSession } from "../fixtures/study";

vi.mock("@/app/lib/persistence/study-api-client", () => ({
  loadStudyState: vi.fn(),
  startRemoteSession: vi.fn(),
  rateRemoteCard: vi.fn(),
  undoRemoteRating: vi.fn(),
}));

const mockedLoadStudyState = vi.mocked(loadStudyState);
const mockedRateRemoteCard = vi.mocked(rateRemoteCard);
const mockedUndoRemoteRating = vi.mocked(undoRemoteRating);

describe("study undo orchestration", () => {
  beforeEach(() => {
    const card = makeCorrectionCard();
    const active = makeSession({ startingCardIds: [card.id], queue: [card.id] });
    const state = {
      cards: [card],
      progress: [],
      dueCardCount: 1,
      activeSession: { ...active, currentCard: card, previews: [], undo: null },
      latestCompletedSummary: null,
      serverNow: "2026-09-03T10:00:00.000Z",
      legacyImportEligible: false,
    };
    mockedLoadStudyState.mockResolvedValue(state);
    mockedRateRemoteCard.mockResolvedValue({
      state: { ...state, dueCardCount: 0, activeSession: null, latestCompletedSummary: { sessionId: active.id, startedAt: active.startedAt, completedAt: state.serverNow, startingCardCount: 1, counts: { hard: 0, good: 0, easy: 1, mastered: 1 } } },
      session: { ...state.activeSession, status: "completed", completedAt: state.serverNow, queue: [], currentCard: null, counts: { hard: 0, good: 0, easy: 1, mastered: 1 } },
      ratingEventId: "00000000-0000-4000-8000-000000000020",
      undoExpiresAt: new Date(Date.now() + 5_000).toISOString(),
      serverNow: state.serverNow,
    });
    mockedUndoRemoteRating.mockResolvedValue({ state, session: state.activeSession, ratingEventId: "00000000-0000-4000-8000-000000000020" });
  });

  test("restores the latest rating with Ctrl+Z", async () => {
    expect.hasAssertions();
    const { result } = renderHook(() => useStudySession());
    await waitFor(() => expect(result.current.view.status).toBe("active"));
    await act(async () => { await result.current.rate("easy"); });
    await waitFor(() => expect(result.current.view.status).toBe("complete"));
    await act(async () => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true })); });
    await waitFor(() => expect(result.current.view.status).toBe("active"));
  });

  test("keeps the rated state when undo persistence fails", async () => {
    expect.hasAssertions();
    const { result } = renderHook(() => useStudySession());
    await waitFor(() => expect(result.current.view.status).toBe("active"));
    await act(async () => { await result.current.rate("easy"); });
    await waitFor(() => expect(result.current.view.status).toBe("complete"));
    mockedUndoRemoteRating.mockRejectedValueOnce(new Error("write failed"));
    await act(async () => { await result.current.undo(); });
    await waitFor(() => expect(result.current.view.status).toBe("complete"));
    expect(result.current.view.status === "complete" && result.current.view.session.undo).not.toBeNull();
  });
});