"use client";

import { AnimatePresence } from "framer-motion";
import { ArrowLeft, Undo2 } from "lucide-react";
import Link from "next/link";
import ControlDock from "../components/ControlDock";
import Flashcard from "../components/Flashcard";
import NextReviewFeedback from "../components/NextReviewFeedback";
import ProgressGlow from "../components/ProgressGlow";
import SessionComplete from "../components/SessionComplete";
import { getProgress } from "../lib/domain/study-session";
import { useStudySession } from "./useStudySession";

export default function StudyPage() {
  const { view, flip, rate, undo } = useStudySession();

  if (view.status === "loading") {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-charcoal-900" aria-busy="true">
        <p className="text-sm text-white/50">Preparing your study session...</p>
      </main>
    );
  }

  if (view.status === "recovery") {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-charcoal-900 px-6 text-center">
        <h1 className="text-xl font-semibold">Session unavailable</h1>
        <p className="max-w-sm text-sm text-white/60">Your previous cards and session could not be restored.</p>
        <Link href="/" className="rounded-xl border border-emerald/40 px-5 py-2.5 text-emerald">Return to collection</Link>
      </main>
    );
  }

  if (view.status === "empty") {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-charcoal-900 px-6">
        <h1 className="text-xl font-semibold text-white">No cards to study</h1>
        <Link href="/" className="rounded-xl border border-emerald/30 bg-emerald/10 px-6 py-3 text-sm font-medium text-emerald">
          Add cards
        </Link>
      </main>
    );
  }

  if (view.status === "caught-up") {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-charcoal-900 px-6 text-center">
        <h1 className="text-xl font-semibold text-white">You are caught up</h1>
        <p className="text-sm text-white/60">No cards are due for review right now.</p>
        <NextReviewFeedback nextReviewAt={view.state.nextReviewAt} serverNow={view.state.serverNow} />
        <Link href="/" className="rounded-xl border border-emerald/30 bg-emerald/10 px-6 py-3 text-sm font-medium text-emerald">
          Return to collection
        </Link>
      </main>
    );
  }

  if (view.status === "complete") return (
    <SessionComplete
      summary={view.summary}
      nextReviewAt={view.state.nextReviewAt}
      serverNow={view.state.serverNow}
      onUndo={undo}
      canUndo={view.session.undo !== null}
    />
  );

  const { session, document } = view;
  const stack = session.queue
    .slice(0, 3)
    .map((id) => document.cards.find((card) => card.id === id))
    .filter((card) => card !== undefined);
  const removed = Math.round(getProgress(session) * session.startingCardIds.length);

  if (stack.length === 0) {
    return <main className="flex min-h-dvh items-center justify-center">Current card unavailable.</main>;
  }

  return (
    <main className="flex min-h-dvh flex-col bg-charcoal-900">
      <ProgressGlow current={removed} total={session.startingCardIds.length} />
      <header className="flex items-center justify-between px-4 py-3">
        <Link href="/" aria-label="Leave study" className="rounded-xl p-2 text-white/50 focus-visible:outline-2 focus-visible:outline-emerald">
          <ArrowLeft size={20} />
        </Link>
        <span className="text-sm font-medium text-white/40">{session.queue.length} remaining</span>
        {session.undo ? (
          <button type="button" onClick={undo} aria-keyshortcuts="Control+Z Meta+Z" className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-amber"><Undo2 size={14} />Undo</button>
        ) : <span className="w-9 text-right text-xs text-white/40">{removed}/{session.startingCardIds.length}</span>}
      </header>
      {view.temporary && <p role="status" className="px-4 text-center text-xs text-amber">Changes are temporary on this device.</p>}
      <p role="status" aria-live="polite" className="sr-only">
        {session.counts.hard + session.counts.good + session.counts.easy} ratings completed. {session.queue.length} cards remaining.
      </p>
      <section className="relative flex flex-1 items-center justify-center overflow-hidden" aria-label="Study cards">
        <AnimatePresence mode="popLayout">
          {stack.map((card, index) => (
            <Flashcard
              key={card.id}
              card={card}
              side={index === 0 ? session.currentSide : "front"}
              onFlip={flip}
              onRate={rate}
              isTop={index === 0}
              stackIndex={index}
              disabled={false}
            />
          ))}
        </AnimatePresence>
      </section>
      <ControlDock onRate={rate} onFlip={flip} disabled={false} />
    </main>
  );
}