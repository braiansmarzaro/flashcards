import { describe, expect, test, vi } from "vitest";
import { importLegacyStudy } from "@/app/lib/persistence/legacy-study-import";
import { makeDocument } from "../fixtures/study";

describe("legacy browser migration", () => {
  test("removes browser data only after a verified server import", async () => {
    expect.hasAssertions();
    const document = makeDocument();
    localStorage.setItem("fluxflash_study_v1", JSON.stringify(document));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      cardIds: document.cards.map((card) => card.id),
      eventCount: 0,
      sessionCount: 0,
      completed: true,
    }), { status: 200, headers: { "content-type": "application/json" } })));
    await expect(importLegacyStudy()).resolves.toBe("imported");
    expect(localStorage.getItem("fluxflash_study_v1")).toBeNull();
  });

  test("retains browser data when server verification differs", async () => {
    expect.hasAssertions();
    const document = makeDocument();
    localStorage.setItem("fluxflash_study_v1", JSON.stringify(document));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ cardIds: [], eventCount: 0, sessionCount: 0, completed: true }), { status: 200 })));
    await expect(importLegacyStudy()).resolves.toBe("retained");
    expect(localStorage.getItem("fluxflash_study_v1")).not.toBeNull();
  });
});