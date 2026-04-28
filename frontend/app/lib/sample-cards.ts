import { Flashcard } from "./types";

export const sampleCards: Flashcard[] = [
  {
    id: "1",
    front: "What is **closure** in JavaScript?",
    back: "A closure is a function that retains access to its **lexical scope**, even when executed outside that scope.\n\n```js\nfunction outer() {\n  let x = 10;\n  return () => x;\n}\n```",
    mastered: false,
    createdAt: Date.now(),
  },
  {
    id: "2",
    front: "What is the **Virtual DOM**?",
    back: "A lightweight in-memory representation of the real DOM. React uses it to batch updates and minimize expensive DOM operations through a **diffing algorithm**.",
    mastered: false,
    createdAt: Date.now(),
  },
  {
    id: "3",
    front: "Explain **Big O Notation**",
    back: "Big O describes the **upper bound** of an algorithm's time or space complexity.\n\n- O(1) — Constant\n- O(log n) — Logarithmic\n- O(n) — Linear\n- O(n²) — Quadratic",
    mastered: false,
    createdAt: Date.now(),
  },
  {
    id: "4",
    front: "What is a **Promise** in JavaScript?",
    back: "An object representing the eventual completion or failure of an asynchronous operation. States: **pending**, **fulfilled**, **rejected**.",
    mastered: false,
    createdAt: Date.now(),
  },
  {
    id: "5",
    front: "What does `useEffect` do in React?",
    back: "Runs **side effects** after render. Accepts a callback and an optional dependency array.\n\n- `[]` — runs once on mount\n- `[dep]` — runs when `dep` changes\n- no array — runs every render",
    mastered: false,
    createdAt: Date.now(),
  },
];
