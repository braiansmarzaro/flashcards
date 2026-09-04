import type { StudyRuntime } from "@/app/lib/server/runtime";

export function createFixedStudyRuntime(
  initialTime = "2026-09-03T10:00:00.000Z",
  ids: string[] = [],
): StudyRuntime & { setTime: (timestamp: string) => void } {
  let currentTime = new Date(initialTime);
  let nextId = 0;
  return {
    now: () => new Date(currentTime),
    createId: () => ids[nextId++] ?? `00000000-0000-4000-8000-${String(nextId).padStart(12, "0")}`,
    setTime: (timestamp) => { currentTime = new Date(timestamp); },
  };
}