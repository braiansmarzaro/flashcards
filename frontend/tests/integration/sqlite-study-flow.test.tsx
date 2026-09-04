import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import Home from "@/app/page";
import { useStudySession } from "@/app/study/useStudySession";
import { loadStudyState, rateRemoteCard } from "@/app/lib/persistence/study-api-client";
import { makeCard, makeSession } from "../fixtures/study";

vi.mock("@/app/lib/persistence/study-api-client", () => ({
  loadStudyState: vi.fn().mockResolvedValue({
    cards: [],
    progress: [],
    activeSession: null,
    latestCompletedSummary: null,
    serverNow: "2026-09-03T10:00:00.000Z",
    legacyImportEligible: false,
  }),
  startRemoteSession: vi.fn(),
  rateRemoteCard: vi.fn(),
  undoRemoteRating: vi.fn(),
  createStudyCard: vi.fn(),
  freshStartStudy: vi.fn(),
}));

const mockedLoadStudyState = vi.mocked(loadStudyState);
const mockedRateRemoteCard = vi.mocked(rateRemoteCard);

describe("SQLite collection flow", () => {
  test("loads collection state asynchronously", async () => {
    expect.hasAssertions();
    render(<Home />);
    expect(screen.getByText("Loading collection...")).toBeInTheDocument();
    expect(await screen.findByText("Add your first card to begin.")).toBeInTheDocument();
  });

  test("locks duplicate ratings and reconciles the authoritative response", async () => {
    expect.hasAssertions();
    const card = makeCard();
    const session = makeSession();
    const state = { cards: [card], progress: [], dueCardCount: 1, activeSession: { ...session, currentCard: card, previews: [], undo: null }, latestCompletedSummary: null, serverNow: "2026-09-03T10:00:00.000Z", legacyImportEligible: false };
    mockedLoadStudyState.mockResolvedValueOnce(state);
    let resolveRating!: (value: Awaited<ReturnType<typeof rateRemoteCard>>) => void;
    mockedRateRemoteCard.mockReturnValueOnce(new Promise((resolve) => { resolveRating = resolve; }));
    const { result } = renderHook(() => useStudySession());
    await waitFor(() => expect(result.current.view.status).toBe("active"));
    act(() => { void result.current.rate("hard"); void result.current.rate("hard"); });
    expect(mockedRateRemoteCard).toHaveBeenCalledOnce();
    await act(async () => resolveRating({ state, session: state.activeSession, ratingEventId: "00000000-0000-4000-8000-000000000020", undoExpiresAt: new Date(Date.now() + 5_000).toISOString(), serverNow: state.serverNow }));
    expect(result.current.view.status).toBe("active");
  });

  test("shows durable storage recovery when state loading fails", async () => {
    expect.hasAssertions();
    mockedLoadStudyState.mockRejectedValueOnce(new Error("unavailable"));
    render(<Home />);
    expect(await screen.findByRole("heading", { name: /cards unavailable/i })).toBeVisible();
  });
});