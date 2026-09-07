import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import InsightsPage from "@/app/insights/page";
import { loadPersonalInsights } from "@/app/lib/persistence/personal-insights-api";
import { makePersonalInsightsSnapshot } from "../fixtures/personal-insights";

vi.mock("@/app/lib/persistence/personal-insights-api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/app/lib/persistence/personal-insights-api")>();
  return { ...original, loadPersonalInsights: vi.fn() };
});

describe("accessible personal insights", () => {
  beforeEach(() => vi.mocked(loadPersonalInsights).mockResolvedValue(makePersonalInsightsSnapshot()));

  test("uses one main landmark and ordered section headings", async () => {
    expect.assertions(3);
    render(<InsightsPage />);
    const main = await screen.findByRole("main");
    expect(within(main).getByRole("heading", { level: 1, name: /personal insights/i })).toBeVisible();
    expect(within(main).getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "Activity", "Retention", "Difficult cards", "Review workload",
    ]);
    expect(screen.getByRole("link", { name: /back to collection/i })).toHaveClass("rounded-lg");
  });

  test("provides text for every fixed-size daily visual value", async () => {
    expect.assertions(6);
    render(<InsightsPage />);
    const activity = await screen.findByRole("list", { name: /daily review activity/i });
    const retention = screen.getByRole("list", { name: /daily retention/i });
    const workload = screen.getByRole("list", { name: /daily review workload/i });
    expect(within(activity).getAllByRole("listitem")).toHaveLength(30);
    expect(within(retention).getAllByRole("listitem")).toHaveLength(30);
    expect(within(workload).getAllByRole("listitem")).toHaveLength(30);
    expect(activity).toHaveClass("h-28");
    expect(retention).toHaveClass("h-24");
    expect(workload).toHaveClass("h-24");
  });

  test("keeps long prompts in a shrinkable column without motion-only meaning", async () => {
    expect.assertions(3);
    const snapshot = makePersonalInsightsSnapshot();
    snapshot.difficultCards[0].prompt = "Unmotfrancaisextremementlongquidoitresterlisiblesurunetelephone";
    vi.mocked(loadPersonalInsights).mockResolvedValue(snapshot);
    render(<InsightsPage />);

    const prompt = await screen.findByText(snapshot.difficultCards[0].prompt);
    expect(prompt).toHaveClass("min-w-0");
    expect(document.querySelector("[class*='animate-']")).toBeNull();
    expect(document.querySelector("[class*='transition-']")).toBeNull();
  });
});