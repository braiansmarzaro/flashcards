export interface Flashcard {
  id: string;
  front: string;
  back: string;
  mastered: boolean;
  createdAt: number;
}

export type SwipeRating = "hard" | "good" | "easy";

export interface StudySession {
  totalCards: number;
  completed: number;
  mastered: number;
  hard: number;
  good: number;
}
