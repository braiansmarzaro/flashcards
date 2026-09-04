import { randomUUID } from "node:crypto";

export interface StudyRuntime {
  now: () => Date;
  createId: () => string;
}

export const systemStudyRuntime: StudyRuntime = {
  now: () => new Date(),
  createId: randomUUID,
};

export function toUtcTimestamp(value: Date): string {
  return value.toISOString();
}