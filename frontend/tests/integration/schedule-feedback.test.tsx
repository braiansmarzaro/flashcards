import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import NextReviewFeedback from "@/app/components/NextReviewFeedback";

describe("NextReviewFeedback", () => {
  afterEach(() => vi.useRealTimers());

  test("uses server time for understandable relative feedback", () => {
    expect.assertions(2);
    vi.useFakeTimers();
    vi.setSystemTime("2026-09-03T08:00:00.000Z");
    render(<NextReviewFeedback nextReviewAt="2026-09-05T10:00:00.000Z" serverNow="2026-09-03T10:00:00.000Z" />);

    expect(screen.getByText("Next review in 2 days")).toBeVisible();
    expect(screen.getByText(/next review/i).closest("time")).toHaveAttribute("datetime", "2026-09-05T10:00:00.000Z");
  });

  test("states when no review is scheduled", () => {
    expect.assertions(1);
    render(<NextReviewFeedback nextReviewAt={null} serverNow="2026-09-03T10:00:00.000Z" />);
    expect(screen.getByText("No review is scheduled.")).toBeVisible();
  });
});