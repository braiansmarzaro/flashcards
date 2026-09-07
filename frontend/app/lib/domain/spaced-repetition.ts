import type { Mastery, Rating } from "./types";
import {
  createEmptyCard,
  fsrs,
  Rating as FsrsRating,
  State as FsrsState,
  type Card as FsrsCard,
  type Grade,
} from "ts-fsrs";

export const FSRS_ALGORITHM_ID = "fsrs-6-v1" as const;

export type ScheduleState = "new" | "learning" | "review" | "relearning";

export interface FsrsCardState {
  state: ScheduleState;
  lastReviewAt: string | null;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  repetitions: number;
  lapses: number;
}

export interface CardSchedule {
  cardId: string;
  algorithmId: typeof FSRS_ALGORITHM_ID;
  dueAt: string;
  state: FsrsCardState;
}

export interface StoredCardSchedule {
  cardId: string;
  algorithmId: string | null;
  dueAt: string | null;
  state: unknown;
}

export interface ReviewSchedule extends CardSchedule {
  mastery: Mastery;
  repeatInSession: boolean;
}

export interface SpacedRepetitionAlgorithm {
  readonly id: string;
  createSchedule(cardId: string, now: Date): CardSchedule;
  selectCards(schedules: StoredCardSchedule[], now: Date): string[];
  review(schedule: StoredCardSchedule, rating: Rating, now: Date): ReviewSchedule;
}

const scheduler = fsrs({
  request_retention: 0.9,
  maximum_interval: 36_500,
  enable_fuzz: false,
  enable_short_term: true,
  learning_steps: ["10m"],
  relearning_steps: ["10m"],
});

const stateToFsrs = {
  new: FsrsState.New,
  learning: FsrsState.Learning,
  review: FsrsState.Review,
  relearning: FsrsState.Relearning,
} as const;

const stateFromFsrs: Record<FsrsState, ScheduleState> = {
  [FsrsState.New]: "new",
  [FsrsState.Learning]: "learning",
  [FsrsState.Review]: "review",
  [FsrsState.Relearning]: "relearning",
};

function isNonnegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 0;
}

function validatedDate(value: string | null): Date | undefined {
  if (value === null) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Invalid persisted schedule date.");
  return date;
}

function validateState(value: unknown): FsrsCardState {
  if (typeof value !== "object" || value === null) throw new Error("Invalid persisted schedule state.");
  const state = value as Partial<FsrsCardState>;
  if (!(state.state && state.state in stateToFsrs)
    || !(state.lastReviewAt === null || typeof state.lastReviewAt === "string")
    || typeof state.stability !== "number" || !Number.isFinite(state.stability) || state.stability < 0
    || typeof state.difficulty !== "number" || !Number.isFinite(state.difficulty) || state.difficulty < 0 || state.difficulty > 10
    || !isNonnegativeInteger(state.elapsedDays)
    || !isNonnegativeInteger(state.scheduledDays)
    || !isNonnegativeInteger(state.learningSteps)
    || !isNonnegativeInteger(state.repetitions)
    || !isNonnegativeInteger(state.lapses)) {
    throw new Error("Invalid persisted schedule state.");
  }
  validatedDate(state.lastReviewAt);
  return state as FsrsCardState;
}

function fromFsrsCard(cardId: string, card: FsrsCard): CardSchedule {
  return {
    cardId,
    algorithmId: FSRS_ALGORITHM_ID,
    dueAt: card.due.toISOString(),
    state: {
      state: stateFromFsrs[card.state],
      lastReviewAt: card.last_review?.toISOString() ?? null,
      stability: card.stability,
      difficulty: card.difficulty,
      elapsedDays: card.elapsed_days,
      scheduledDays: card.scheduled_days,
      learningSteps: card.learning_steps,
      repetitions: card.reps,
      lapses: card.lapses,
    },
  };
}

function toFsrsCard(schedule: StoredCardSchedule): FsrsCard {
  if (schedule.algorithmId !== FSRS_ALGORITHM_ID || schedule.dueAt === null) {
    throw new Error("Invalid persisted schedule version.");
  }
  const state = validateState(schedule.state);
  return {
    due: validatedDate(schedule.dueAt)!,
    stability: state.stability,
    difficulty: state.difficulty,
    elapsed_days: state.elapsedDays,
    scheduled_days: state.scheduledDays,
    learning_steps: state.learningSteps,
    reps: state.repetitions,
    lapses: state.lapses,
    state: stateToFsrs[state.state],
    ...(state.lastReviewAt === null ? {} : { last_review: validatedDate(state.lastReviewAt) }),
  };
}

function schedulerRating(rating: Rating): Grade {
  if (rating === "hard") return FsrsRating.Again;
  if (rating === "good") return FsrsRating.Good;
  return FsrsRating.Easy;
}

export class FsrsSpacedRepetition implements SpacedRepetitionAlgorithm {
  readonly id = FSRS_ALGORITHM_ID;

  createSchedule(cardId: string, now: Date): CardSchedule {
    return fromFsrsCard(cardId, createEmptyCard(now));
  }

  selectCards(schedules: StoredCardSchedule[], now: Date): string[] {
    return schedules
      .map((schedule) => ({ schedule, card: toFsrsCard(schedule) }))
      .filter(({ card }) => card.state !== FsrsState.New && card.due.getTime() <= now.getTime())
      .sort((left, right) => left.card.due.getTime() - right.card.due.getTime()
        || left.schedule.cardId.localeCompare(right.schedule.cardId))
      .map(({ schedule }) => schedule.cardId);
  }

  review(schedule: StoredCardSchedule, rating: Rating, now: Date): ReviewSchedule {
    const next = fromFsrsCard(schedule.cardId, scheduler.next(toFsrsCard(schedule), now, schedulerRating(rating)).card);
    return {
      ...next,
      mastery: rating === "easy" ? "mastered" : "learning",
      repeatInSession: rating === "hard",
    };
  }
}

export const defaultSpacedRepetitionAlgorithm = new FsrsSpacedRepetition();