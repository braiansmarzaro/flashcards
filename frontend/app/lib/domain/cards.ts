import type { Card, DomainFactories } from "./types";

interface CardInput { front: string; back: string }

export type CreateCardResult =
  | { status: "created"; card: Card }
  | { status: "invalid"; fields: Array<"front" | "back"> }
  | { status: "full" };

export function createCard(cards: Card[], input: CardInput, factories: DomainFactories): CreateCardResult {
  if (cards.length >= 500) return { status: "full" };
  const front = input.front.trim();
  const back = input.back.trim();
  const fields: Array<"front" | "back"> = [];
  if (front.length === 0 || front.length > 20_000) fields.push("front");
  if (back.length === 0 || back.length > 20_000) fields.push("back");
  if (fields.length > 0) return { status: "invalid", fields };
  const now = factories.now();
  return {
    status: "created",
    card: {
      id: factories.createId(),
      kind: "word-explanation",
      origin: "learner",
      cefrLevel: null,
      sourceIds: [],
      term: front,
      explanation: back,
      mastery: "learning",
      createdAt: now,
      updatedAt: now,
    },
  };
}

export function getCardFront(card: Card): string {
  return card.kind === "word-explanation" ? card.term : card.incorrectPhrase;
}

export function getCardBack(card: Card): string {
  return card.kind === "word-explanation"
    ? card.explanation
    : `**Correction :** ${card.correctedPhrase}\n\n${card.explanation}`;
}