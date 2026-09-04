import type { Mastery, Rating } from "./types";

export interface CardSchedule {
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
  selectCards(schedules: CardSchedule[], now: Date): string[];
  review(schedule: CardSchedule, rating: Rating, now: Date): ReviewSchedule;
}

interface AdaptiveState {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
}

const DAY_MS = 24 * 60 * 60 * 1_000;
const INITIAL_STATE: AdaptiveState = { repetitions: 0, intervalDays: 0, easeFactor: 2.5 };

function isAdaptiveState(value: unknown): value is AdaptiveState {
  if (typeof value !== "object" || value === null) return false;
  const state = value as Partial<AdaptiveState>;
  return Number.isInteger(state.repetitions)
    && typeof state.intervalDays === "number"
    && typeof state.easeFactor === "number";
}

function dueTimestamp(schedule: CardSchedule, algorithmId: string): number {
  if (schedule.algorithmId !== algorithmId || schedule.dueAt === null) return 0;
  const timestamp = new Date(schedule.dueAt).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

export class AdaptiveSpacedRepetition implements SpacedRepetitionAlgorithm {
  readonly id = "adaptive-sm2-v1";

  createSchedule(cardId: string, now: Date): CardSchedule {
    return { cardId, algorithmId: this.id, dueAt: now.toISOString(), state: { ...INITIAL_STATE } };
  }

  selectCards(schedules: CardSchedule[], now: Date): string[] {
    const currentTime = now.getTime();
    return schedules
      .filter((schedule) => dueTimestamp(schedule, this.id) <= currentTime)
      .sort((left, right) => {
        const dueDifference = dueTimestamp(left, this.id) - dueTimestamp(right, this.id);
        return dueDifference || left.cardId.localeCompare(right.cardId);
      })
      .map((schedule) => schedule.cardId);
  }

  review(schedule: CardSchedule, rating: Rating, now: Date): ReviewSchedule {
    const previous = schedule.algorithmId === this.id && isAdaptiveState(schedule.state)
      ? schedule.state
      : INITIAL_STATE;
    let repetitions = previous.repetitions;
    let intervalDays = previous.intervalDays;
    let easeFactor = previous.easeFactor;

    if (rating === "hard") {
      repetitions = 0;
      intervalDays = 0;
      easeFactor = Math.max(1.3, easeFactor - 0.2);
    } else {
      repetitions += 1;
      if (repetitions === 1) intervalDays = rating === "easy" ? 4 : 1;
      else if (repetitions === 2) intervalDays = rating === "easy" ? 10 : 6;
      else intervalDays = Math.max(1, Math.round(intervalDays * (rating === "easy" ? easeFactor + 0.15 : easeFactor)));
      if (rating === "easy") easeFactor = Math.min(3, easeFactor + 0.15);
    }

    return {
      cardId: schedule.cardId,
      algorithmId: this.id,
      dueAt: new Date(now.getTime() + intervalDays * DAY_MS).toISOString(),
      state: { repetitions, intervalDays, easeFactor },
      mastery: rating === "easy" ? "mastered" : "learning",
      repeatInSession: rating === "hard",
    };
  }
}

export const defaultSpacedRepetitionAlgorithm = new AdaptiveSpacedRepetition();