import type { CefrLevel, PhraseCorrectionCard, WordExplanationCard } from "../domain/types";
import { SOURCE_ID } from "./sources";

const RELEASED_AT = "2026-09-01T00:00:00.000Z";
const LEVEL_CODES: Record<CefrLevel, string> = {
  A1: "8001",
  A2: "8002",
  B1: "8003",
  B2: "8004",
  C1: "8005",
  C2: "8006",
};

function cardId(level: CefrLevel, index: number): string {
  return `00000000-0000-4000-${LEVEL_CODES[level]}-${String(index).padStart(12, "0")}`;
}

export function word(level: CefrLevel, index: number, term: string, explanation: string): WordExplanationCard {
  return {
    id: cardId(level, index),
    kind: "word-explanation",
    origin: "bundled",
    cefrLevel: level,
    sourceIds: [SOURCE_ID],
    mastery: "learning",
    createdAt: RELEASED_AT,
    updatedAt: RELEASED_AT,
    term,
    explanation,
  };
}

export function correction(
  level: CefrLevel,
  index: number,
  incorrectPhrase: string,
  correctedPhrase: string,
  explanation: string,
): PhraseCorrectionCard {
  return {
    id: cardId(level, index),
    kind: "phrase-correction",
    origin: "bundled",
    cefrLevel: level,
    sourceIds: [SOURCE_ID],
    mastery: "learning",
    createdAt: RELEASED_AT,
    updatedAt: RELEASED_AT,
    incorrectPhrase,
    correctedPhrase,
    explanation,
    reviewed: true,
  };
}

export function completion(
  level: CefrLevel,
  index: number,
  incompletePhrase: string,
  completedPhrase: string,
  explanation: string,
): PhraseCorrectionCard {
  return correction(level, index, incompletePhrase, completedPhrase, explanation);
}