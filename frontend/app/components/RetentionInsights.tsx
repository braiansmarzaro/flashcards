import type { RetentionInsights as RetentionInsightsData, RetentionMeasure } from "../lib/domain/personal-insights";

function percentage(measure: RetentionMeasure): string {
  return measure.rate === null ? "Not available" : `${Math.round(measure.rate * 100)}%`;
}

export default function RetentionInsights({ retention }: { retention: RetentionInsightsData }) {
  return (
    <section aria-labelledby="retention-heading" className="border-t border-charcoal-600/50 py-8">
      <p className="text-xs font-medium uppercase text-sky">Recall outcomes</p>
      <h2 id="retention-heading" className="mt-1 text-xl font-semibold">Retention</h2>
      <dl className="mt-5 grid grid-cols-2 gap-3">
        {[{ label: "Last 7 days", value: retention.last7Days }, { label: "Last 30 days", value: retention.last30Days }].map(({ label, value }) => (
          <div key={label} className="border-l-2 border-sky pl-3"><dt className="text-xs text-white/45">{label}</dt><dd className="mt-1 text-2xl font-semibold">{percentage(value)}</dd><dd className="text-xs text-white/55">{value.attemptCount} attempts</dd></div>
        ))}
      </dl>
      <ol aria-label="Daily retention" className="mt-6 grid h-24 grid-cols-[repeat(30,minmax(3px,1fr))] items-end gap-1">
        {retention.daily.map((day) => <li key={day.date} className="flex h-full items-end" title={`${day.date}: ${percentage(day)}, ${day.attemptCount} attempts`}><span className="sr-only">{day.date}: {percentage(day)}, {day.attemptCount} attempts</span><span aria-hidden="true" className="w-full bg-sky/70" style={{ height: day.rate === null ? "2px" : `${Math.max(10, day.rate * 100)}%` }} /></li>)}
      </ol>
    </section>
  );
}