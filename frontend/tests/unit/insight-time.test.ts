import { describe, expect, test } from "vitest";
import {
  futureLocalDateKeys,
  localDateKey,
  shiftLocalDateKey,
  trailingLocalDateKeys,
  validateInsightTimeZone,
} from "@/app/lib/domain/insight-time";

describe("personal insight time windows", () => {
  test("validates and normalizes IANA time zones", () => {
    expect.assertions(3);

    expect(validateInsightTimeZone(" America/Sao_Paulo ")).toBe("America/Sao_Paulo");
    expect(() => validateInsightTimeZone("Mars/Olympus_Mons")).toThrow(/time zone/i);
    expect(() => validateInsightTimeZone(" ")).toThrow(/time zone/i);
  });

  test("maps absolute instants to local calendar date keys", () => {
    expect.assertions(2);

    expect(localDateKey("2026-09-04T02:59:59.999Z", "America/Sao_Paulo")).toBe("2026-09-03");
    expect(localDateKey("2026-09-04T03:00:00.000Z", "America/Sao_Paulo")).toBe("2026-09-04");
  });

  test("creates inclusive trailing and future local-date sequences", () => {
    expect.assertions(2);

    expect(trailingLocalDateKeys("2026-09-04T12:00:00.000Z", "UTC", 3)).toEqual([
      "2026-09-02",
      "2026-09-03",
      "2026-09-04",
    ]);
    expect(futureLocalDateKeys("2026-09-04T12:00:00.000Z", "UTC", 3)).toEqual([
      "2026-09-04",
      "2026-09-05",
      "2026-09-06",
    ]);
  });

  test("includes the exact local window boundary and excludes the instant before it", () => {
    expect.assertions(2);
    const dates = new Set(trailingLocalDateKeys("2026-03-14T16:00:00.000Z", "America/New_York", 7));

    expect(dates.has(localDateKey("2026-03-08T05:00:00.000Z", "America/New_York"))).toBe(true);
    expect(dates.has(localDateKey("2026-03-08T04:59:59.999Z", "America/New_York"))).toBe(false);
  });

  test("advances civil dates across DST-short and DST-long days", () => {
    expect.assertions(4);

    expect(shiftLocalDateKey("2026-03-08", 1)).toBe("2026-03-09");
    expect(localDateKey("2026-03-09T03:59:59.999Z", "America/New_York")).toBe("2026-03-08");
    expect(shiftLocalDateKey("2026-11-01", 1)).toBe("2026-11-02");
    expect(localDateKey("2026-11-02T04:59:59.999Z", "America/New_York")).toBe("2026-11-01");
  });
});