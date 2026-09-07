import type {
  PhraseCorrectionCard,
  PersistedStudyDocument,
  StudySession,
  WordExplanationCard,
} from "@/app/lib/domain/types";
import type { StudyState } from "@/app/lib/persistence/types";

export const IDS = {
  card1: "00000000-0000-4000-8000-000000000001",
  card2: "00000000-0000-4000-8000-000000000002",
  card3: "00000000-0000-4000-8000-000000000003",
  session: "00000000-0000-4000-8000-000000000010",
  event: "00000000-0000-4000-8000-000000000020",
};

export const NOW = "2026-09-03T10:00:00.000Z";

export function makeStudyState(overrides: Partial<StudyState> = {}): StudyState {
  return {
    cards: [],
    progress: [],
    dueReviewCount: 0,
    availableNewCount: 0,
    sessionCardCount: 0,
    nextReviewAt: null,
    preferences: { dailyNewCardLimit: 10, timeZone: "UTC", updatedAt: NOW },
    dueCardCount: 0,
    activeSession: null,
    latestCompletedSummary: null,
    serverNow: NOW,
    legacyImportEligible: false,
    ...overrides,
  };
}

export function makeCard(overrides: Partial<WordExplanationCard> = {}): WordExplanationCard {
  return {
    id: IDS.card1,
    kind: "word-explanation",
    origin: "learner",
    cefrLevel: null,
    sourceIds: [],
    term: "Question",
    explanation: "Answer",
    mastery: "learning",
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

export function makeSession(overrides: Partial<StudySession> = {}): StudySession {
  return {
    id: IDS.session,
    status: "active",
    startedAt: NOW,
    completedAt: null,
    startingCardIds: [IDS.card1],
    queue: [IDS.card1],
    currentSide: "front",
    counts: { hard: 0, good: 0, easy: 0, mastered: 0 },
    ratingEvents: [],
    undo: null,
    activeTransitionId: null,
    ...overrides,
  };
}

export function makeDocument(
  overrides: Partial<PersistedStudyDocument> = {},
): PersistedStudyDocument {
  return {
    schemaVersion: 2,
    seededDatasetVersion: null,
    cards: [makeCard()],
    activeSession: null,
    sessionHistory: [],
    ...overrides,
  };
}

export function makePersistedSession(
  overrides: Partial<PersistedStudyDocument["activeSession"]> = {},
): NonNullable<PersistedStudyDocument["activeSession"]> {
  const session = makeSession();
  return {
    id: session.id,
    status: "active",
    startedAt: session.startedAt,
    completedAt: null,
    startingCardIds: session.startingCardIds,
    queue: session.queue,
    currentSide: session.currentSide,
    counts: session.counts,
    ratingEvents: session.ratingEvents,
    ...overrides,
  };
}

export function makeVersion1Document() {
  return {
    schemaVersion: 1 as const,
    cards: [{
      id: IDS.card1,
      front: "Question",
      back: "Answer",
      mastery: "learning" as const,
      createdAt: NOW,
      updatedAt: NOW,
    }],
    activeSession: null,
    sessionHistory: [],
  };
}

export function makeCorrectionCard(overrides: Partial<PhraseCorrectionCard> = {}): PhraseCorrectionCard {
  return {
    id: IDS.card2,
    kind: "phrase-correction",
    origin: "bundled",
    cefrLevel: "B1",
    sourceIds: ["french-wiktionary-2026-09-01"],
    mastery: "learning",
    createdAt: NOW,
    updatedAt: NOW,
    incorrectPhrase: "Si j'aurais le temps, je viendrais.",
    correctedPhrase: "Si j'avais le temps, je viendrais.",
    explanation: "Après « si », on emploie ici l'imparfait.",
    reviewed: true,
    ...overrides,
  };
}