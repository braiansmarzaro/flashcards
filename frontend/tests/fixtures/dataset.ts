export const SOURCE_ID = "french-wiktionary-2026-09-01";

export function makeDataset() {
  const levels = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
  const cards = levels.flatMap((cefrLevel, levelIndex) =>
    Array.from({ length: 10 }, (_, cardIndex) => ({
      id: `00000000-0000-4000-${8000 + levelIndex}-${String(cardIndex + 1).padStart(12, "0")}`,
      kind: cardIndex === 9 ? "phrase-correction" as const : "word-explanation" as const,
      origin: "bundled" as const,
      cefrLevel,
      sourceIds: [SOURCE_ID],
      mastery: "learning" as const,
      createdAt: "2026-09-01T00:00:00.000Z",
      updatedAt: "2026-09-01T00:00:00.000Z",
      ...(cardIndex === 9
        ? {
            incorrectPhrase: `Phrase incorrecte ${cefrLevel}`,
            correctedPhrase: `Phrase correcte ${cefrLevel}`,
            explanation: "Cette forme respecte la règle grammaticale expliquée.",
            reviewed: true as const,
          }
        : {
            term: `mot-${cefrLevel}-${cardIndex}`,
            explanation: "Une explication française claire.",
          }),
    })),
  );

  return {
    datasetVersion: "2026.09.1",
    cards,
    sources: [{
      id: SOURCE_ID,
      title: "Wiktionnaire français",
      creator: "Contributeurs du Wiktionnaire",
      sourceUrl: "https://kaikki.org/dictionary/French/index.html",
      licenseName: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      snapshotDate: "2026-09-01",
      modified: true,
      attributionText: "Définitions adaptées du Wiktionnaire français via Kaikki.",
    }],
    licenseNotice: "Contenu adapté distribué sous CC BY-SA 4.0.",
    modificationNotice: "Les définitions ont été adaptées et les exercices de correction ont été rédigés pour FluxFlash.",
  };
}