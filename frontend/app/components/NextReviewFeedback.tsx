interface NextReviewFeedbackProps {
  nextReviewAt: string | null;
  serverNow: string;
}

const DAY_MS = 86_400_000;

export default function NextReviewFeedback({ nextReviewAt, serverNow }: NextReviewFeedbackProps) {
  if (nextReviewAt === null) return <p className="text-sm text-white/60">No review is scheduled.</p>;
  const next = new Date(nextReviewAt);
  const server = new Date(serverNow);
  const differenceMs = Math.max(0, next.getTime() - server.getTime());
  const days = Math.max(1, Math.round(differenceMs / DAY_MS));
  const label = differenceMs <= 30 * DAY_MS
    ? `Next review in ${days} ${days === 1 ? "day" : "days"}`
    : `Next review ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(next)}`;

  return <time dateTime={nextReviewAt} className="text-sm text-white/60">{label}</time>;
}