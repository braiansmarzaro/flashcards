import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import Home from "@/app/page";
import StudyPage from "@/app/study/page";
import { useStudySession } from "@/app/study/useStudySession";
import { initializeStudyPreferences, loadStudyState, rateRemoteCard, startRemoteSession } from "@/app/lib/persistence/study-api-client";
import { makeCard, makeSession, makeStudyState } from "../fixtures/study";

vi.mock("@/app/lib/persistence/study-api-client", () => ({
  loadStudyState: vi.fn(),
  startRemoteSession: vi.fn(),
  rateRemoteCard: vi.fn(),
  undoRemoteRating: vi.fn(),
  createStudyCard: vi.fn(),
  freshStartStudy: vi.fn(),
  initializeStudyPreferences: vi.fn(),
  updateStudyPreferences: vi.fn(),
}));

const mockedInitializeStudyPreferences = vi.mocked(initializeStudyPreferences);
const mockedLoadStudyState = vi.mocked(loadStudyState);
const mockedRateRemoteCard = vi.mocked(rateRemoteCard);
const mockedStartRemoteSession = vi.mocked(startRemoteSession);

describe("SQLite collection flow", () => {
  beforeEach(() => {
    mockedLoadStudyState.mockReset();
    mockedLoadStudyState.mockResolvedValue(makeStudyState());
    mockedInitializeStudyPreferences.mockReset();
    mockedInitializeStudyPreferences.mockImplementation(async () => mockedLoadStudyState());
  });

  test("loads collection state asynchronously", async () => {
    expect.hasAssertions();
    render(<Home />);
    expect(screen.getByText("Loading collection...")).toBeInTheDocument();
    expect(await screen.findByText("Add your first card to begin.")).toBeInTheDocument();
  });

  test("shows due reviews separately from available New cards", async () => {
    expect.assertions(2);
    const state = makeStudyState({
      cards: [makeCard()],
      dueReviewCount: 3,
      availableNewCount: 2,
      sessionCardCount: 5,
      dueCardCount: 5,
    });
    mockedLoadStudyState.mockResolvedValueOnce(state);
    mockedInitializeStudyPreferences.mockResolvedValueOnce(state);

    render(<Home />);

    expect(await screen.findByText("3 reviews due")).toBeVisible();
    expect(screen.getByText("2 New available")).toBeVisible();
  });

  test("shows the next review time when caught up", async () => {
    expect.assertions(2);
    mockedLoadStudyState.mockResolvedValueOnce(makeStudyState({
      cards: [makeCard()],
      nextReviewAt: "2026-09-05T08:30:00.000Z",
    }));

    render(<StudyPage />);

    expect(await screen.findByRole("heading", { name: /you are caught up/i })).toBeVisible();
    expect(screen.getByText(/next review/i).closest("time")).toHaveAttribute("datetime", "2026-09-05T08:30:00.000Z");
  });

  test("locks duplicate ratings and reconciles the authoritative response", async () => {
    expect.hasAssertions();
    const card = makeCard();
    const session = makeSession();
    const state = makeStudyState({ cards: [card], dueReviewCount: 1, sessionCardCount: 1, dueCardCount: 1, activeSession: { ...session, currentCard: card, previews: [], undo: null } });
    mockedLoadStudyState.mockResolvedValueOnce(state);
    let resolveRating!: (value: Awaited<ReturnType<typeof rateRemoteCard>>) => void;
    mockedRateRemoteCard.mockReturnValueOnce(new Promise((resolve) => { resolveRating = resolve; }));
    const { result } = renderHook(() => useStudySession());
    await waitFor(() => expect(result.current.view.status).toBe("active"));
    act(() => { void result.current.rate("hard"); void result.current.rate("hard"); });
    expect(mockedRateRemoteCard).toHaveBeenCalledOnce();
    await act(async () => resolveRating({ state, session: state.activeSession!, ratingEventId: "00000000-0000-4000-8000-000000000020", undoExpiresAt: new Date(Date.now() + 5_000).toISOString(), serverNow: state.serverNow }));
    expect(result.current.view.status).toBe("active");
  });

  test("starts a session over existing cards", async () => {
    expect.hasAssertions();
    mockedStartRemoteSession.mockClear();
    const card = makeCard();
    const session = makeSession();
    const state = makeStudyState({
      cards: [card],
      dueReviewCount: 1,
      sessionCardCount: 1,
      dueCardCount: 1,
    });
    mockedLoadStudyState.mockResolvedValueOnce(state);
    mockedStartRemoteSession.mockResolvedValueOnce({
      ...state,
      activeSession: { ...session, currentCard: card, previews: [], undo: null },
    });

    const { result } = renderHook(() => useStudySession());
    await waitFor(() => expect(result.current.view.status).toBe("active"));
    expect(mockedStartRemoteSession).toHaveBeenCalledOnce();
  });

  test("does not start a session when no cards are due", async () => {
    expect.hasAssertions();
    mockedStartRemoteSession.mockClear();
    mockedLoadStudyState.mockResolvedValueOnce(makeStudyState({
      cards: [makeCard()],
      dueCardCount: 0,
    }));

    const { result } = renderHook(() => useStudySession());
    await waitFor(() => expect(result.current.view.status).toBe("caught-up"));
    expect(mockedStartRemoteSession).not.toHaveBeenCalled();
  });

  test("shows durable storage recovery when state loading fails", async () => {
    expect.hasAssertions();
    mockedLoadStudyState.mockRejectedValueOnce(new Error("unavailable"));
    render(<Home />);
    expect(await screen.findByRole("heading", { name: /cards unavailable/i })).toBeVisible();
  });
});