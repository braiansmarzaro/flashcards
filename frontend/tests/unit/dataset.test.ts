import { describe, expect, test } from "vitest";
import { FRENCH_DATASET } from "@/app/lib/dataset";
import { validateDataset } from "@/app/lib/dataset/validate-dataset";
import { makeDataset } from "../fixtures/dataset";

describe("validateDataset", () => {
  test("accepts a balanced offline release", () => {
    expect.assertions(1);
    expect(validateDataset(makeDataset())).toEqual({ valid: true, dataset: makeDataset() });
  });

  test("includes the DELF B2 preparation deck", () => {
    expect.assertions(8);
    const b2Cards = FRENCH_DATASET.cards.filter((card) => card.cefrLevel === "B2");
    const wordCards = b2Cards.filter((card) => card.kind === "word-explanation");
    const completionCards = b2Cards.filter((card) => card.kind === "phrase-correction" && card.incorrectPhrase.includes("_____"));

    expect(b2Cards.length).toBeGreaterThanOrEqual(60);
    expect(wordCards.length).toBeGreaterThanOrEqual(28);
    expect(b2Cards.filter((card) => card.kind === "phrase-correction").length).toBeGreaterThanOrEqual(32);
    expect(completionCards.length).toBeGreaterThanOrEqual(20);
    expect(completionCards.every((card) => card.kind === "phrase-correction" && !card.correctedPhrase.includes("_____"))).toBe(true);
    expect(wordCards.every((card) => card.explanation.includes("**Exemple :**"))).toBe(true);
    expect(wordCards.map((card) => card.term)).toEqual(expect.arrayContaining(["problématique", "thèse", "implicite", "reformuler", "objecter", "corroborer"]));
    const completedPhrases = completionCards.map((card) => card.kind === "phrase-correction" ? card.correctedPhrase : "");
    expect(["Il ressort de ces deux documents", "Dans un second temps", "Pourriez-vous préciser", "Je vous prie d'agréer"]
      .every((requiredPhrase) => completedPhrases.some((phrase) => phrase.toLocaleLowerCase("fr").includes(requiredPhrase.toLocaleLowerCase("fr"))))).toBe(true);
  });

  test.each([
    ["duplicate card id", (dataset: ReturnType<typeof makeDataset>) => { dataset.cards[1].id = dataset.cards[0].id; }, "cards.1.id"],
    ["insufficient total", (dataset: ReturnType<typeof makeDataset>) => { dataset.cards = dataset.cards.slice(0, 59); }, "cards"],
    ["missing level quota", (dataset: ReturnType<typeof makeDataset>) => { dataset.cards = dataset.cards.filter((card) => card.cefrLevel !== "C2"); }, "cards.C2"],
    ["unresolved source", (dataset: ReturnType<typeof makeDataset>) => { dataset.cards[0].sourceIds = ["missing"]; }, "cards.0.sourceIds.0"],
    ["insecure source URL", (dataset: ReturnType<typeof makeDataset>) => { dataset.sources[0].sourceUrl = "http://example.com"; }, "sources.0.sourceUrl"],
    ["missing license notice", (dataset: ReturnType<typeof makeDataset>) => { dataset.licenseNotice = " "; }, "licenseNotice"],
  ])("rejects %s with a path-specific issue", (_name, mutate, path) => {
    expect.assertions(2);
    const dataset = makeDataset();
    mutate(dataset);
    const result = validateDataset(dataset);
    expect(result.valid).toBe(false);
    expect(result.valid ? [] : result.issues).toEqual(expect.arrayContaining([expect.objectContaining({ path })]));
  });

  test("rejects incomplete correction review and a missing card kind", () => {
    expect.assertions(3);
    const unreviewed = makeDataset();
    const correction = unreviewed.cards.find((card) => card.kind === "phrase-correction") as { reviewed: true } | undefined;
    if (correction) correction.reviewed = false as true;
    const reviewResult = validateDataset(unreviewed);
    expect(reviewResult.valid).toBe(false);
    expect(reviewResult.valid ? [] : reviewResult.issues).toEqual(expect.arrayContaining([expect.objectContaining({ path: expect.stringContaining("reviewed") })]));

    const wordsOnly = makeDataset();
    wordsOnly.cards = wordsOnly.cards.map((card, index) => ({
      id: card.id,
      kind: "word-explanation" as const,
      origin: "bundled" as const,
      cefrLevel: card.cefrLevel,
      sourceIds: card.sourceIds,
      mastery: card.mastery,
      createdAt: card.createdAt,
      updatedAt: card.updatedAt,
      term: `mot-${index}`,
      explanation: "Définition.",
    }));
    expect(validateDataset(wordsOnly).valid).toBe(false);
  });
});