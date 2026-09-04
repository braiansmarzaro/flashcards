import { describe, expect, test } from "vitest";
import { createCard } from "@/app/lib/domain/cards";
import { IDS, NOW, makeCard } from "../fixtures/study";

const factories = { createId: () => IDS.card2, now: () => NOW };

describe("createCard", () => {
  test("trims valid content and assigns stable metadata", () => {
    expect.assertions(2);
    const result = createCard([], { front: " Q ", back: " A " }, factories);
    expect(result.status).toBe("created");
    expect(result.status === "created" && result.card).toMatchObject({
      id: IDS.card2,
      kind: "word-explanation",
      origin: "learner",
      cefrLevel: null,
      sourceIds: [],
      term: "Q",
      explanation: "A",
      createdAt: NOW,
    });
  });

  test("identifies invalid sides, lengths, and capacity", () => {
    expect.assertions(3);
    expect(createCard([], { front: " ", back: " " }, factories)).toMatchObject({ status: "invalid", fields: ["front", "back"] });
    expect(createCard([], { front: "x".repeat(20_001), back: "A" }, factories).status).toBe("invalid");
    expect(createCard(Array.from({ length: 500 }, (_, index) => makeCard({ id: `${IDS.card1.slice(0, -3)}${String(index).padStart(3, "0")}` })), { front: "Q", back: "A" }, factories).status).toBe("full");
  });
});