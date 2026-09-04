import type { Card, Rating, RatingEvent, StudySession } from "./types";

const EMPTY_COUNTS = { hard: 0, good: 0, easy: 0, mastered: 0 } as const;

export function startStudySession(cards: Card[], sessionId: string, startedAt: string): StudySession {
  if (cards.length === 0) throw new Error("A study session requires at least one card");
  const cardIds = cards.map((card) => card.id);
  return {
    id: sessionId,
    status: "active",
    startedAt,
    completedAt: null,
    startingCardIds: cardIds,
    queue: cardIds,
    currentSide: "front",
    counts: { ...EMPTY_COUNTS },
    ratingEvents: [],
    undo: null,
    activeTransitionId: null,
  };
}

export function toggleCardSide(session: StudySession): StudySession {
  if (session.status !== "active") return session;
  return { ...session, currentSide: session.currentSide === "front" ? "back" : "front" };
}

export function getProgress(session: StudySession): number {
  if (session.startingCardIds.length === 0) return 0;
  return Math.min(1, Math.max(0, (session.startingCardIds.length - session.queue.length) / session.startingCardIds.length));
}

export function rateStudySession(
  session: StudySession,
  cards: Card[],
  rating: Rating,
  transitionId: string,
  committedAt: string,
): { session: StudySession; cards: Card[] } {
  if (session.status !== "active" || session.queue.length === 0) return { session, cards };
  if (session.ratingEvents.some((event) => event.id === transitionId)) return { session, cards };

  const [cardId, ...remaining] = session.queue;
  const card = cards.find((candidate) => candidate.id === cardId);
  if (!card) throw new Error(`Current card ${cardId} does not exist`);

  const event: RatingEvent = {
    id: transitionId,
    sessionId: session.id,
    cardId,
    rating,
    sequence: session.ratingEvents.length + 1,
    committedAt,
    reversedAt: null,
  };
  const wasLearning = card.mastery === "learning";
  const nextCards: Card[] = rating === "easy"
    ? cards.map((candidate) => candidate.id === cardId
      ? { ...candidate, mastery: "mastered" as const, updatedAt: committedAt }
      : candidate)
    : cards;
  const nextQueue = rating === "hard" ? [...remaining, cardId] : remaining;
  const nextCounts = {
    ...session.counts,
    [rating]: session.counts[rating] + 1,
    mastered: session.counts.mastered + (rating === "easy" && wasLearning ? 1 : 0),
  };
  const completed = nextQueue.length === 0;
  const expiresAt = new Date(new Date(committedAt).getTime() + 5_000).toISOString();

  return {
    cards: nextCards,
    session: {
      ...session,
      status: completed ? "completed" : "active",
      completedAt: completed ? committedAt : null,
      queue: nextQueue,
      currentSide: "front",
      counts: nextCounts,
      ratingEvents: [...session.ratingEvents, event],
      undo: {
        ratingEventId: transitionId,
        expiresAt,
        queueBefore: session.queue,
        countsBefore: session.counts,
        cardMasteryBefore: card.mastery,
      },
      activeTransitionId: null,
    },
  };
}

export function undoLastRating(
  session: StudySession,
  cards: Card[],
  reversedAt: string,
): { session: StudySession; cards: Card[] } {
  const undo = session.undo;
  if (!undo || new Date(reversedAt).getTime() > new Date(undo.expiresAt).getTime()) return { session, cards };
  const eventIndex = session.ratingEvents.findIndex((event) => event.id === undo.ratingEventId);
  const event = session.ratingEvents[eventIndex];
  if (!event || event.reversedAt || eventIndex !== session.ratingEvents.length - 1) return { session, cards };

  const nextCards = cards.map((card) => card.id === event.cardId
    ? { ...card, mastery: undo.cardMasteryBefore, updatedAt: reversedAt }
    : card);
  const nextEvents = session.ratingEvents.map((candidate, index) => index === eventIndex
    ? { ...candidate, reversedAt }
    : candidate);
  return {
    cards: nextCards,
    session: {
      ...session,
      status: "active",
      completedAt: null,
      queue: undo.queueBefore,
      currentSide: "front",
      counts: undo.countsBefore,
      ratingEvents: nextEvents,
      undo: null,
      activeTransitionId: null,
    },
  };
}

export function normalizeReloadedSession(session: StudySession): StudySession {
  return { ...session, currentSide: "front", undo: null, activeTransitionId: null };
}