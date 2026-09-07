import type {
  DifficultCardInsight,
  PersonalInsightCardFact,
  PersonalInsightRatingFact,
} from "./personal-insights";

export function projectDifficultCardInsights(
  ratingEvents: PersonalInsightRatingFact[],
  cards: PersonalInsightCardFact[],
): DifficultCardInsight[] {
  const eventsByCard = new Map<string, PersonalInsightRatingFact[]>();
  for (const event of ratingEvents) {
    if (event.reversedAt) continue;
    const events = eventsByCard.get(event.cardId) ?? [];
    events.push(event);
    eventsByCard.set(event.cardId, events);
  }
  return cards.flatMap((card) => {
    const events = eventsByCard.get(card.cardId) ?? [];
    if (events.length < 3) return [];
    const hardEvents = events.filter((event) => event.rating === "hard");
    return [{
      cardId: card.cardId,
      prompt: card.prompt,
      attemptCount: events.length,
      hardCount: hardEvents.length,
      hardRate: hardEvents.length / events.length,
      latestHardAt: hardEvents.reduce<string | null>(
        (latest, event) => latest === null || event.committedAt > latest ? event.committedAt : latest,
        null,
      ),
    }];
  }).sort((left, right) => (
    right.hardRate - left.hardRate
    || (right.latestHardAt ?? "").localeCompare(left.latestHardAt ?? "")
    || left.cardId.localeCompare(right.cardId)
  )).slice(0, 10);
}