import type { Rating } from "./types";

export interface PersonalInsightRatingFact {
  id: string;
  cardId: string;
  rating: Rating;
  committedAt: string;
  reversedAt?: string | null;
}

export interface PersonalInsightCardFact {
  cardId: string;
  prompt: string;
}

export interface PersonalInsightScheduleFact {
  cardId: string;
  dueAt: string;
}

export interface PersonalInsightFacts {
  ratingEvents: PersonalInsightRatingFact[];
  cards: PersonalInsightCardFact[];
  schedules: PersonalInsightScheduleFact[];
}

export interface DailyActivity {
  date: string;
  reviewCount: number;
}

export interface ActivitySummary {
  days: 7 | 30;
  reviewCount: number;
  activeDayCount: number;
}

export interface ActivityInsights {
  last7Days: ActivitySummary;
  last30Days: ActivitySummary;
  daily: DailyActivity[];
}

export interface RetentionMeasure {
  successfulCount: number;
  attemptCount: number;
  rate: number | null;
}

export interface DailyRetention extends RetentionMeasure {
  date: string;
}

export interface RetentionInsights {
  last7Days: RetentionMeasure;
  last30Days: RetentionMeasure;
  daily: DailyRetention[];
}

export interface DifficultCardInsight {
  cardId: string;
  prompt: string;
  attemptCount: number;
  hardCount: number;
  hardRate: number;
  latestHardAt: string | null;
}

export interface DailyWorkload {
  date: string;
  dueCount: number;
}

export interface ReviewWorkload {
  overdueCount: number;
  dueTodayCount: number;
  next7DaysCount: number;
  next30DaysCount: number;
  daily: DailyWorkload[];
}

export interface PersonalInsightsSnapshot {
  generatedAt: string;
  timeZone: string;
  activity: ActivityInsights;
  retention: RetentionInsights;
  difficultCards: DifficultCardInsight[];
  workload: ReviewWorkload;
}