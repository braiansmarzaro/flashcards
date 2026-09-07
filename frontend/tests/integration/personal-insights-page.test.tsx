import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import InsightsPage from "@/app/insights/page";
import { loadPersonalInsights } from "@/app/lib/persistence/personal-insights-api";
import { makePersonalInsightsSnapshot } from "../fixtures/personal-insights";

vi.mock("@/app/lib/persistence/personal-insights-api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/app/lib/persistence/personal-insights-api")>();
  return { ...original, loadPersonalInsights: vi.fn() };
});

const mockedLoadPersonalInsights = vi.mocked(loadPersonalInsights);

describe("personal insights page", () => {
  beforeEach(() => {
    mockedLoadPersonalInsights.mockReset();
  });

  test("shows loading then all populated text-first sections without answers", async () => {
    expect.assertions(9);
    mockedLoadPersonalInsights.mockResolvedValue(makePersonalInsightsSnapshot());
    render(<InsightsPage />);

    expect(screen.getByText(/loading personal insights/i)).toBeVisible();
    expect(await screen.findByRole("heading", { name: /personal insights/i })).toBeVisible();
    expect(screen.getByText("12 reviews")).toBeVisible();
    expect(screen.getAllByText("75%").length).toBeGreaterThan(0);
    expect(screen.getByText("12 attempts")).toBeVisible();
    expect(screen.getByText("serendipity")).toBeVisible();
    expect(screen.queryByText("Answer")).not.toBeInTheDocument();
    expect(screen.getByText("15 due")).toBeVisible();
    expect(screen.getByRole("link", { name: /back to collection/i })).toHaveAttribute("href", "/");
  });

  test("distinguishes each valid empty state", async () => {
    expect.assertions(3);
    const empty = makePersonalInsightsSnapshot({
      activity: makePersonalInsightsSnapshot().activity,
      difficultCards: [],
      workload: { ...makePersonalInsightsSnapshot().workload, overdueCount: 0, dueTodayCount: 0, next7DaysCount: 0, next30DaysCount: 0, daily: makePersonalInsightsSnapshot().workload.daily.map((day) => ({ ...day, dueCount: 0 })) },
    });
    empty.activity = { ...empty.activity, last7Days: { days: 7, reviewCount: 0, activeDayCount: 0 }, last30Days: { days: 30, reviewCount: 0, activeDayCount: 0 }, daily: empty.activity.daily.map((day) => ({ ...day, reviewCount: 0 })) };
    mockedLoadPersonalInsights.mockResolvedValue(empty);
    render(<InsightsPage />);

    expect(await screen.findByText(/no review activity in the last 30 days/i)).toBeVisible();
    expect(screen.getByText(/not enough history to identify difficult cards/i)).toBeVisible();
    expect(screen.getByText(/no reviews are scheduled in the next 30 days/i)).toBeVisible();
  });

  test("shows an unavailable state and retries from the keyboard-accessible button", async () => {
    expect.assertions(3);
    mockedLoadPersonalInsights.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(makePersonalInsightsSnapshot());
    render(<InsightsPage />);

    expect(await screen.findByText(/personal insights are unavailable/i)).toBeVisible();
    const retry = screen.getByRole("button", { name: /try again/i });
    expect(retry).toBeVisible();
    fireEvent.click(retry);
    expect(await screen.findByText("12 reviews")).toBeVisible();
  });
});