import { z } from "zod";
import type { PersonalInsightsSnapshot } from "../domain/personal-insights";
import { StudyApiClientError } from "./study-api-client";

const timestampSchema = z.string().datetime({ offset: true });
const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const countSchema = z.number().int().nonnegative();
const rateSchema = z.number().finite().min(0).max(1);

const activitySummarySchema = z.object({
  days: z.union([z.literal(7), z.literal(30)]),
  reviewCount: countSchema,
  activeDayCount: countSchema,
}).strict();

const retentionMeasureSchema = z.object({
  successfulCount: countSchema,
  attemptCount: countSchema,
  rate: rateSchema.nullable(),
}).strict();

export const personalInsightsSnapshotSchema = z.object({
  generatedAt: timestampSchema,
  timeZone: z.string().trim().min(1).max(100),
  activity: z.object({
    last7Days: activitySummarySchema,
    last30Days: activitySummarySchema,
    daily: z.array(z.object({ date: dateKeySchema, reviewCount: countSchema }).strict()).length(30),
  }).strict(),
  retention: z.object({
    last7Days: retentionMeasureSchema,
    last30Days: retentionMeasureSchema,
    daily: z.array(retentionMeasureSchema.extend({ date: dateKeySchema }).strict()).length(30),
  }).strict(),
  difficultCards: z.array(z.object({
    cardId: z.string().uuid(),
    prompt: z.string().min(1),
    attemptCount: countSchema.min(3),
    hardCount: countSchema,
    hardRate: rateSchema,
    latestHardAt: timestampSchema.nullable(),
  }).strict()).max(10),
  workload: z.object({
    overdueCount: countSchema,
    dueTodayCount: countSchema,
    next7DaysCount: countSchema,
    next30DaysCount: countSchema,
    daily: z.array(z.object({ date: dateKeySchema, dueCount: countSchema }).strict()).length(30),
  }).strict(),
}).strict();

interface InsightErrorEnvelope {
  error?: { code?: string; message?: string };
}

export async function loadPersonalInsights(timeZone: string): Promise<PersonalInsightsSnapshot> {
  const search = new URLSearchParams({ timeZone });
  const response = await fetch(`/api/study/insights?${search}`, {
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  const body = await response.json().catch(() => null) as InsightErrorEnvelope | null;
  if (!response.ok) {
    throw new StudyApiClientError(
      body?.error?.code ?? "DATABASE_UNAVAILABLE",
      body?.error?.message ?? "Personal insights are unavailable.",
    );
  }
  return personalInsightsSnapshotSchema.parse(body) as PersonalInsightsSnapshot;
}