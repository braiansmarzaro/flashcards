"use client";

import { useState, useEffect, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import Flashcard from "../components/Flashcard";
import ControlDock from "../components/ControlDock";
import ProgressGlow from "../components/ProgressGlow";
import SessionComplete from "../components/SessionComplete";
import { Flashcard as FlashcardType, SwipeRating, StudySession } from "../lib/types";
import { loadCards, saveCards } from "../lib/storage";
import { ArrowLeft, Undo2 } from "lucide-react";
import Link from "next/link";

export default function StudyPage() {
  const [queue, setQueue] = useState<FlashcardType[]>([]);
  const [session, setSession] = useState<StudySession>({
    totalCards: 0,
    completed: 0,
    mastered: 0,
    hard: 0,
    good: 0,
  });
  const [lastAction, setLastAction] = useState<{
    card: FlashcardType;
    rating: SwipeRating;
    timestamp: number;
  } | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const cards = loadCards().filter((c) => !c.mastered);
    // Shuffle
    const shuffled = [...cards].sort(() => Math.random() - 0.5);
    setQueue(shuffled);
    setSession((s) => ({ ...s, totalCards: shuffled.length }));
    setInitialized(true);
  }, []);

  const handleRate = useCallback(
    (rating: SwipeRating) => {
      if (queue.length === 0) return;

      const [current, ...rest] = queue;
      setLastAction({ card: current, rating, timestamp: Date.now() });

      setSession((s) => ({
        ...s,
        completed: s.completed + 1,
        mastered: rating === "easy" ? s.mastered + 1 : s.mastered,
        hard: rating === "hard" ? s.hard + 1 : s.hard,
        good: rating === "good" ? s.good + 1 : s.good,
      }));

      if (rating === "hard") {
        // Put at end of queue
        setQueue([...rest, current]);
      } else if (rating === "easy") {
        // Mark as mastered
        const allCards = loadCards();
        const updated = allCards.map((c) =>
          c.id === current.id ? { ...c, mastered: true } : c
        );
        saveCards(updated);
        setQueue(rest);
      } else {
        setQueue(rest);
      }
    },
    [queue]
  );

  const handleUndo = useCallback(() => {
    if (!lastAction || Date.now() - lastAction.timestamp > 5000) return;
    const { card, rating } = lastAction;

    setSession((s) => ({
      ...s,
      completed: s.completed - 1,
      mastered: rating === "easy" ? s.mastered - 1 : s.mastered,
      hard: rating === "hard" ? s.hard - 1 : s.hard,
      good: rating === "good" ? s.good - 1 : s.good,
    }));

    if (rating === "hard") {
      // Remove from end, put back at front
      setQueue((q) => [card, ...q.slice(0, -1)]);
    } else if (rating === "easy") {
      // Unmark mastered
      const allCards = loadCards();
      const updated = allCards.map((c) =>
        c.id === card.id ? { ...c, mastered: false } : c
      );
      saveCards(updated);
      setQueue((q) => [card, ...q]);
    } else {
      setQueue((q) => [card, ...q]);
    }

    setLastAction(null);
  }, [lastAction]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "1") handleRate("hard");
      else if (e.key === "2") handleRate("good");
      else if (e.key === "3") handleRate("easy");
      else if (e.key === "z" && (e.ctrlKey || e.metaKey)) handleUndo();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleRate, handleUndo]);

  if (!initialized) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-charcoal-900">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald border-t-transparent" />
      </div>
    );
  }

  // Session complete
  if (queue.length === 0 && session.completed > 0) {
    return <SessionComplete session={session} />;
  }

  // Empty deck
  if (queue.length === 0) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-charcoal-900 px-6">
        <p className="text-lg text-white/50">No cards to study</p>
        <Link
          href="/"
          className="rounded-2xl border border-emerald/30 bg-emerald/10 px-6 py-3 text-sm font-medium text-emerald transition-colors hover:bg-emerald/20"
        >
          Add Cards
        </Link>
      </div>
    );
  }

  const showUndo = lastAction && Date.now() - lastAction.timestamp < 5000;

  return (
    <div className="flex min-h-dvh flex-col bg-charcoal-900">
      <ProgressGlow current={session.completed} total={session.totalCards} />

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <Link href="/" className="rounded-xl p-2 text-white/40 transition-colors hover:text-white/70">
          <ArrowLeft size={20} />
        </Link>
        <span className="text-sm font-medium text-white/30">
          {queue.length} remaining
        </span>
        {showUndo ? (
          <button
            onClick={handleUndo}
            className="flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs text-amber/70 transition-colors hover:text-amber"
          >
            <Undo2 size={14} />
            Undo
          </button>
        ) : (
          <div className="w-16" />
        )}
      </div>

      {/* Card Stack */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        <AnimatePresence mode="popLayout">
          {queue.slice(0, 3).map((card, i) => (
            <Flashcard
              key={card.id}
              card={card}
              onRate={handleRate}
              isTop={i === 0}
              stackIndex={i}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Control Dock */}
      <ControlDock
        onRate={handleRate}
        onFlip={() => {}}
        disabled={queue.length === 0}
      />
    </div>
  );
}
