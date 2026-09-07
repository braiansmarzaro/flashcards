// @vitest-environment node

import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const browserEntryFiles = [
  "app/page.tsx",
  "app/study/page.tsx",
  "app/study/useStudySession.ts",
  "app/components/NextReviewFeedback.tsx",
  "app/lib/persistence/study-api-client.ts",
  "app/lib/persistence/legacy-study-import.ts",
];

describe("browser and server dependency boundary", () => {
  test("keeps native SQLite and server modules out of browser entry files", () => {
    expect.hasAssertions();
    for (const path of browserEntryFiles) {
      const source = readFileSync(path, "utf8");
      expect(source).not.toMatch(/better-sqlite3/);
      expect(source).not.toMatch(/lib\/server|lib\\server/);
      expect(source).not.toMatch(/ts-fsrs|spaced-repetition/);
      expect(source).not.toMatch(/algorithm_state|algorithmState|FsrsCardState/);
    }
  });
});