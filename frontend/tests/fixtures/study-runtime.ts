import type { StudyRuntime } from "@/app/lib/server/runtime";
import type { FsrsCardState } from "@/app/lib/domain/spaced-repetition";

export const STUDY_TIME_ZONES = {
  utc: "UTC",
  northernDst: "America/New_York",
  southernDst: "Australia/Sydney",
} as const;

export interface FixedStudyRuntime extends StudyRuntime {
  setTime: (timestamp: string) => void;
  advanceBy: (milliseconds: number) => void;
}

export interface ScheduleInstants {
  overdue: string;
  exactlyDue: string;
  future: string;
}

function validDate(timestamp: string): Date {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid fixture timestamp: ${timestamp}`);
  return date;
}

export function createFixedStudyRuntime(
  initialTime = "2026-09-03T10:00:00.000Z",
  ids: string[] = [],
): FixedStudyRuntime {
  let currentTime = validDate(initialTime);
  let nextId = 0;
  return {
    now: () => new Date(currentTime),
    createId: () => ids[nextId++] ?? `00000000-0000-4000-8000-${String(nextId).padStart(12, "0")}`,
    setTime: (timestamp) => { currentTime = validDate(timestamp); },
    advanceBy: (milliseconds) => { currentTime = new Date(currentTime.getTime() + milliseconds); },
  };
}

export function createScheduleInstants(
  dueAt = "2026-09-03T10:00:00.000Z",
  boundaryOffsetMs = 1,
): ScheduleInstants {
  const boundary = validDate(dueAt).getTime();
  return {
    overdue: new Date(boundary - boundaryOffsetMs).toISOString(),
    exactlyDue: new Date(boundary).toISOString(),
    future: new Date(boundary + boundaryOffsetMs).toISOString(),
  };
}

export function makeFsrsCardState(overrides: Partial<FsrsCardState> = {}): FsrsCardState {
  return {
    state: "review",
    lastReviewAt: "2026-09-01T10:00:00.000Z",
    stability: 2.3065,
    difficulty: 2.11810397,
    elapsedDays: 2,
    scheduledDays: 2,
    learningSteps: 0,
    repetitions: 1,
    lapses: 0,
    ...overrides,
  };
}