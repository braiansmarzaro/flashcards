export type Mastery = "learning" | "mastered";
export type Rating = "hard" | "good" | "easy";
export type CardSide = "front" | "back";
export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

interface CardBase {
  id: string;
  origin: "bundled" | "learner";
  cefrLevel: CefrLevel | null;
  sourceIds: string[];
  mastery: Mastery;
  createdAt: string;
  updatedAt: string;
}

export interface WordExplanationCard extends CardBase {
  kind: "word-explanation";
  term: string;
  explanation: string;
}

export interface PhraseCorrectionCard extends CardBase {
  kind: "phrase-correction";
  incorrectPhrase: string;
  correctedPhrase: string;
  explanation: string;
  reviewed: true;
}

export type Card = WordExplanationCard | PhraseCorrectionCard;

export interface RatingCounts {
  hard: number;
  good: number;
  easy: number;
  mastered: number;
}

export interface RatingEvent {
  id: string;
  sessionId: string;
  cardId: string;
  rating: Rating;
  sequence: number;
  committedAt: string;
  reversedAt: string | null;
}

export interface UndoOpportunity {
  ratingEventId: string;
  expiresAt: string;
  queueBefore: string[];
  countsBefore: RatingCounts;
  cardMasteryBefore: Mastery;
}

export interface StudySession {
  id: string;
  status: "active" | "completed";
  startedAt: string;
  completedAt: string | null;
  startingCardIds: string[];
  queue: string[];
  currentSide: CardSide;
  counts: RatingCounts;
  ratingEvents: RatingEvent[];
  undo: UndoOpportunity | null;
  activeTransitionId: string | null;
}

export interface SessionSummary {
  sessionId: string;
  startedAt: string;
  completedAt: string;
  startingCardCount: number;
  counts: RatingCounts;
}

export interface PersistedStudyDocument {
  schemaVersion: 2;
  seededDatasetVersion: string | null;
  cards: Card[];
  activeSession: Omit<StudySession, "undo" | "activeTransitionId"> | null;
  sessionHistory: SessionSummary[];
}

export interface DomainFactories {
  createId: () => string;
  now: () => string;
}