import type { ActivityInsights as ActivityInsightsData } from "../lib/domain/personal-insights";

export default function ActivityInsights({ activity }: { activity: ActivityInsightsData }) {
  const maximum = Math.max(1, ...activity.daily.map((day) => day.reviewCount));
  return (
    <section aria-labelledby="activity-heading" className="border-t border-charcoal-600/50 py-8">
      <div className="flex items-end justify-between gap-4">
        <div><p className="text-xs font-medium uppercase text-emerald">Recent practice</p><h2 id="activity-heading" className="mt-1 text-xl font-semibold">Activity</h2></div>
        <dl className="flex gap-5 text-right">
          <div><dt className="text-xs text-white/45">7 days</dt><dd className="font-semibold">{activity.last7Days.reviewCount} reviews</dd></div>
          <div><dt className="text-xs text-white/45">30 days</dt><dd className="font-semibold">{activity.last30Days.reviewCount} reviews</dd></div>
        </dl>
      </div>
      {activity.last30Days.reviewCount === 0 ? <p className="mt-6 text-sm text-white/55">No review activity in the last 30 days.</p> : (
        <p className="mt-3 text-sm text-white/55">Active on {activity.last30Days.activeDayCount} of the last 30 days.</p>
      )}
      <ol aria-label="Daily review activity" className="mt-6 grid h-28 grid-cols-[repeat(30,minmax(3px,1fr))] items-end gap-1">
        {activity.daily.map((day) => <li key={day.date} className="flex h-full items-end" title={`${day.date}: ${day.reviewCount} reviews`}><span className="sr-only">{day.date}: {day.reviewCount} reviews</span><span aria-hidden="true" className="w-full bg-emerald/75" style={{ height: `${Math.max(day.reviewCount === 0 ? 2 : 10, day.reviewCount / maximum * 100)}%` }} /></li>)}
      </ol>
    </section>
  );
}