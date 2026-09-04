// @vitest-environment node

import { describe, expect, test } from "vitest";
import { POST } from "@/app/api/study/sessions/[sessionId]/undo/route";

describe("study undo API", () => {
  test("rejects malformed undo input before repository access", async () => {
    expect.hasAssertions();
    const response = await POST(new Request("http://localhost/api/study/sessions/invalid/undo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ commandId: "invalid", ratingEventId: "invalid" }),
    }), { params: Promise.resolve({ sessionId: "invalid" }) });
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});