import type { DifficultCardInsight } from "../lib/domain/personal-insights";

export default function DifficultCards({ cards }: { cards: DifficultCardInsight[] }) {
  return (
    <section aria-labelledby="difficult-heading" className="border-t border-charcoal-600/50 py-8">
      <p className="text-xs font-medium uppercase text-amber">Needs attention</p>
      <h2 id="difficult-heading" className="mt-1 text-xl font-semibold">Difficult cards</h2>
      {cards.length === 0 ? <p className="mt-5 text-sm text-white/55">Not enough history to identify difficult cards.</p> : (
        <ol className="mt-5 divide-y divide-charcoal-600/40">
          {cards.map((card) => <li key={card.cardId} className="grid grid-cols-[1fr_auto] gap-4 py-3"><span className="min-w-0 overflow-wrap-anywhere font-medium">{card.prompt}</span><span className="text-right text-xs text-white/55">{card.hardCount} Hard of {card.attemptCount}<br />{Math.round(card.hardRate * 100)}%</span></li>)}
        </ol>
      )}
    </section>
  );
}