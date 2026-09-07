"use client";

import { useEffect, useState } from "react";
import { BarChart3, BookOpen, Layers, Play, Plus } from "lucide-react";
import Link from "next/link";
import MarkdownRenderer from "./components/MarkdownRenderer";
import QuickAddForm from "./components/QuickAddForm";
import StorageRecovery from "./components/StorageRecovery";
import StudyPreferences from "./components/StudyPreferences";
import { getCardFront } from "./lib/domain/cards";
import type { StudyState } from "./lib/persistence/types";
import { createStudyCard, freshStartStudy, initializeStudyPreferences, loadStudyState, updateStudyPreferences } from "./lib/persistence/study-api-client";
import { importLegacyStudy } from "./lib/persistence/legacy-study-import";

type CollectionView =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "ready"; state: StudyState };

export default function Home() {
  const [view, setView] = useState<CollectionView>({ status: "loading" });
  const [showAdd, setShowAdd] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    loadStudyState().then(async (state) => {
      if (state.legacyImportEligible) {
        const outcome = await importLegacyStudy();
        if (outcome === "imported") state = await loadStudyState();
        if (outcome === "invalid" || outcome === "retained") {
          if (active) setView({ status: "unavailable" });
          return;
        }
      }
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (timeZone) state = await initializeStudyPreferences({ commandId: crypto.randomUUID(), timeZone });
      if (active) setView({ status: "ready", state });
    }).catch(() => { if (active) setView({ status: "unavailable" }); });
    return () => { active = false; };
  }, []);

  if (view.status === "loading") return <main className="flex min-h-dvh items-center justify-center"><p>Loading collection...</p></main>;
  if (view.status === "unavailable") {
    return <StorageRecovery kind="invalid" onReset={async () => {
      try {
        setView({ status: "ready", state: await freshStartStudy() });
      } catch {
        setView({ status: "unavailable" });
      }
    }} />;
  }

  const add = async (term: string, explanation: string) => {
    try {
      await createStudyCard({ commandId: crypto.randomUUID(), term, explanation });
      setView({ status: "ready", state: await loadStudyState() });
      setShowAdd(false);
      setMessage("Card added.");
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The card could not be saved.");
      return false;
    }
  };

  return (
    <main className="flex min-h-dvh flex-col bg-charcoal-900">
      <header className="flex items-center justify-between px-6 pb-4 pt-10">
        <div><h1 className="text-2xl font-bold">Flux<span className="text-emerald">Flash</span></h1><p className="mt-1 text-xs text-white/40">Deep Focus Study</p></div>
        <div className="flex items-center gap-2">
          <Link href="/insights" aria-label="View personal insights" className="rounded-lg p-2 text-white/50 focus-visible:outline-2 focus-visible:outline-emerald"><BarChart3 size={18} /></Link>
          <Link href="/sources" aria-label="View sources and licenses" className="rounded-lg p-2 text-white/50 focus-visible:outline-2 focus-visible:outline-emerald"><BookOpen size={18} /></Link>
          <div aria-label={`${view.state.cards.length} cards`} className="flex items-center gap-2 rounded-full bg-charcoal-800 px-3 py-1.5"><Layers size={14} /><span>{view.state.cards.length}</span></div>
        </div>
      </header>
      <section className="px-6 py-4">
        <Link aria-label="Start study" href="/study" className="flex items-center justify-between rounded-xl border border-emerald/25 bg-charcoal-800 p-5 focus-visible:outline-2 focus-visible:outline-emerald">
          <div>
            <h2 className="font-semibold">Deep Focus Mode</h2>
            <p className="mt-1 text-sm text-white/50">{view.state.dueReviewCount} reviews due</p>
            <p className="mt-1 text-xs text-white/40">{view.state.availableNewCount} New available</p>
          </div>
          <Play className="text-emerald" />
        </Link>
      </section>
      <StudyPreferences dailyNewCardLimit={view.state.preferences.dailyNewCardLimit} onSave={async (dailyNewCardLimit) => {
        const state = await updateStudyPreferences({ commandId: crypto.randomUUID(), dailyNewCardLimit });
        setView({ status: "ready", state });
      }} />
      <section className="flex-1 px-6 pb-16">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-sm text-white/50">Your cards</h2><button type="button" onClick={() => setShowAdd(true)} className="flex items-center gap-2 rounded-lg border border-charcoal-600 px-3 py-2 text-sm"><Plus size={15} />Add card</button></div>
        {view.state.cards.length === 0 ? <p className="py-10 text-center text-white/40">Add your first card to begin.</p> : (
          <div className="grid gap-2">{view.state.cards.map((card) => <article key={card.id} className="rounded-lg border border-charcoal-600/40 bg-charcoal-800 p-4"><MarkdownRenderer content={getCardFront(card)} className="line-clamp-3 text-sm" />{card.mastery === "mastered" && <span className="text-xs text-sky">Mastered</span>}</article>)}</div>
        )}
      </section>
      <p role="status" className="sr-only">{message}</p>
      {showAdd && <QuickAddForm onSave={add} onCancel={() => setShowAdd(false)} />}
    </main>
  );
}