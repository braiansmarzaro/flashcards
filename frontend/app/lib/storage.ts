import { Flashcard } from "./types";
import { sampleCards } from "./sample-cards";

const STORAGE_KEY = "fluxflash_cards";

export function loadCards(): Flashcard[] {
  if (typeof window === "undefined") return sampleCards;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveCards(sampleCards);
      return sampleCards;
    }
    return JSON.parse(raw) as Flashcard[];
  } catch {
    return sampleCards;
  }
}

export function saveCards(cards: Flashcard[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

export function addCard(front: string, back: string): Flashcard {
  const cards = loadCards();
  const newCard: Flashcard = {
    id: crypto.randomUUID(),
    front,
    back,
    mastered: false,
    createdAt: Date.now(),
  };
  cards.push(newCard);
  saveCards(cards);
  return newCard;
}

export function deleteCard(id: string): void {
  const cards = loadCards().filter((c) => c.id !== id);
  saveCards(cards);
}
