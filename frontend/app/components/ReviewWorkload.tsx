import type { ReviewWorkload as ReviewWorkloadData } from "../lib/domain/personal-insights";

export default function ReviewWorkload({ workload }: { workload: ReviewWorkloadData }) {
  const maximum = Math.max(1, ...workload.daily.map((day) => day.dueCount));
  return (
    <section aria-labelledby="workload-heading" className="border-t border-charcoal-600/50 py-8">
      <p className="text-xs font-medium uppercase text-emerald">Current schedule</p>
      <h2 id="workload-heading" className="mt-1 text-xl font-semibold">Review workload</h2>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        {[{ label: "Overdue", value: workload.overdueCount }, { label: "Today", value: workload.dueTodayCount }, { label: "Next 7 days", value: workload.next7DaysCount }, { label: "Next 30 days", value: workload.next30DaysCount }].map((item) => <div key={item.label}><dt className="text-xs text-white/45">{item.label}</dt><dd className="font-semibold">{item.value} due</dd></div>)}
      </dl>
      {workload.next30DaysCount === 0 && <p className="mt-5 text-sm text-white/55">No reviews are scheduled in the next 30 days.</p>}
      <ol aria-label="Daily review workload" className="mt-6 grid h-24 grid-cols-[repeat(30,minmax(3px,1fr))] items-end gap-1">
        {workload.daily.map((day) => <li key={day.date} className="flex h-full items-end" title={`${day.date}: ${day.dueCount} due`}><span className="sr-only">{day.date}: {day.dueCount} due</span><span aria-hidden="true" className="w-full bg-amber/75" style={{ height: `${Math.max(day.dueCount === 0 ? 2 : 10, day.dueCount / maximum * 100)}%` }} /></li>)}
      </ol>
    </section>
  );
}