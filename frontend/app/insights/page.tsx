"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import ActivityInsights from "../components/ActivityInsights";
import DifficultCards from "../components/DifficultCards";
import RetentionInsights from "../components/RetentionInsights";
import ReviewWorkload from "../components/ReviewWorkload";
import type { PersonalInsightsSnapshot } from "../lib/domain/personal-insights";
import { loadPersonalInsights } from "../lib/persistence/personal-insights-api";

type InsightsView = { status: "loading" } | { status: "unavailable" } | { status: "ready"; snapshot: PersonalInsightsSnapshot };

function requestPersonalInsights() {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return loadPersonalInsights(timeZone);
}

export default function InsightsPage() {
  const [view, setView] = useState<InsightsView>({ status: "loading" });
  const retry = () => {
    setView({ status: "loading" });
    requestPersonalInsights().then((snapshot) => setView({ status: "ready", snapshot })).catch(() => setView({ status: "unavailable" }));
  };
  useEffect(() => {
    let active = true;
    requestPersonalInsights()
      .then((snapshot) => { if (active) setView({ status: "ready", snapshot }); })
      .catch(() => { if (active) setView({ status: "unavailable" }); });
    return () => { active = false; };
  }, []);

  if (view.status === "loading") return <main className="flex min-h-dvh items-center justify-center px-6"><p>Loading personal insights...</p></main>;
  if (view.status === "unavailable") return <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center"><h1 className="text-xl font-semibold">Personal insights are unavailable</h1><p className="max-w-sm text-sm text-white/55">Your retained study data could not be read. Your cards have not been changed.</p><button type="button" onClick={retry} className="inline-flex items-center gap-2 rounded-lg border border-charcoal-600 px-4 py-2"><RefreshCw size={16} />Try again</button><Link href="/" className="text-sm text-emerald">Back to collection</Link></main>;

  return (
    <main className="min-h-dvh bg-charcoal-900 px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-start gap-4 pb-8"><Link href="/" aria-label="Back to collection" className="mt-1 rounded-lg p-2 text-white/60"><ArrowLeft size={20} /></Link><div><p className="text-xs text-white/40">A read-only view of your practice</p><h1 className="mt-1 text-3xl font-bold">Personal insights</h1><p className="mt-2 text-sm text-white/55">Updated <time dateTime={view.snapshot.generatedAt}>{new Date(view.snapshot.generatedAt).toLocaleString()}</time></p></div></header>
        <ActivityInsights activity={view.snapshot.activity} />
        <RetentionInsights retention={view.snapshot.retention} />
        <DifficultCards cards={view.snapshot.difficultCards} />
        <ReviewWorkload workload={view.snapshot.workload} />
      </div>
    </main>
  );
}