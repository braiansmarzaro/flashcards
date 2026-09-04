// @vitest-environment node

import { describe, expect, test } from "vitest";
import { POST } from "@/app/api/study/imports/legacy/route";
import { POST as freshStart } from "@/app/api/study/fresh-start/route";

describe("legacy import API", () => {
  test("rejects malformed documents before repository access", async () => {
    expect.hasAssertions();
    const response = await POST(new Request("http://localhost/api/study/imports/legacy", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ commandId: crypto.randomUUID(), document: { schemaVersion: 2 } }),
    }));
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  test("rejects malformed fresh-start confirmation before repository access", async () => {
    expect.hasAssertions();
    const response = await freshStart(new Request("http://localhost/api/study/fresh-start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ commandId: "invalid", confirmationToken: "" }),
    }));
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});