import { describe, expect, test } from "vitest";
import { localStudyDate, validateTimeZone } from "@/app/lib/server/local-study-day";

describe("local study day", () => {
  test.each([
    ["America/New_York", "2026-03-08T04:59:59.999Z", "2026-03-07"],
    ["America/New_York", "2026-03-08T05:00:00.000Z", "2026-03-08"],
    ["America/New_York", "2026-11-01T03:59:59.999Z", "2026-10-31"],
    ["America/New_York", "2026-11-01T04:00:00.000Z", "2026-11-01"],
    ["Australia/Sydney", "2026-10-03T13:59:59.999Z", "2026-10-03"],
    ["Australia/Sydney", "2026-10-03T14:00:00.000Z", "2026-10-04"],
  ])("maps %s at %s to %s", (timeZone, timestamp, expected) => {
    expect.assertions(1);
    expect(localStudyDate(new Date(timestamp), timeZone)).toBe(expected);
  });

  test("accepts valid IANA zones and rejects invalid zones", () => {
    expect.assertions(3);
    expect(validateTimeZone("UTC")).toBe("UTC");
    expect(validateTimeZone("America/Sao_Paulo")).toBe("America/Sao_Paulo");
    expect(() => validateTimeZone("Mars/Olympus_Mons")).toThrow(/time zone/i);
  });
});