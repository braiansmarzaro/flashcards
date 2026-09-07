import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import QuickAddForm from "@/app/components/QuickAddForm";
import StorageRecovery from "@/app/components/StorageRecovery";
import Home from "@/app/page";
import { FRENCH_DATASET } from "@/app/lib/dataset";
import { initializeStudyPreferences, loadStudyState } from "@/app/lib/persistence/study-api-client";
import { makeStudyState } from "../fixtures/study";

vi.mock("@/app/lib/persistence/study-api-client", () => ({
  loadStudyState: vi.fn(),
  createStudyCard: vi.fn(),
  freshStartStudy: vi.fn(),
  initializeStudyPreferences: vi.fn(),
  updateStudyPreferences: vi.fn(),
}));

const mockedLoadStudyState = vi.mocked(loadStudyState);
const mockedInitializePreferences = vi.mocked(initializeStudyPreferences);

describe("first-use collection", () => {
  beforeEach(() => {
    localStorage.clear();
    const state = makeStudyState({
      cards: FRENCH_DATASET.cards,
      availableNewCount: 10,
      sessionCardCount: 10,
      dueCardCount: FRENCH_DATASET.cards.length,
    });
    mockedLoadStudyState.mockResolvedValue(state);
    mockedInitializePreferences.mockResolvedValue(state);
  });

  test("seeds the bundled dataset and links to its sources", async () => {
    expect.assertions(4);
    render(<Home />);
    expect(await screen.findByLabelText(`${FRENCH_DATASET.cards.length} cards`)).toBeVisible();
    expect(screen.getByRole("link", { name: /view personal insights/i })).toHaveAttribute("href", "/insights");
    expect(screen.getByRole("link", { name: /view sources and licenses/i })).toHaveAttribute("href", "/sources");
    expect(mockedLoadStudyState).toHaveBeenCalledOnce();
  });
});

describe("card collection controls", () => {
  test("focuses the French word and reports both empty fields", () => {
    expect.assertions(3);
    render(<QuickAddForm onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByLabelText("Mot français")).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: /save card/i }));
    expect(screen.getByText(/french word is required/i)).toBeVisible();
    expect(screen.getByText(/french explanation is required/i)).toBeVisible();
  });

  test("saves accented French content exactly", () => {
    expect.assertions(1);
    const onSave = vi.fn();
    render(<QuickAddForm onSave={onSave} onCancel={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Mot français"), { target: { value: "œuvre" } });
    fireEvent.change(screen.getByLabelText("Explication en français"), {
      target: { value: "résultat d'une création" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save card/i }));
    expect(onSave).toHaveBeenCalledWith("œuvre", "résultat d'une création");
  });

  test("requires confirmation before starting fresh", () => {
    expect.assertions(2);
    const onReset = vi.fn();
    render(<StorageRecovery kind="invalid" onReset={onReset} />);
    fireEvent.click(screen.getByRole("button", { name: /start fresh/i }));
    expect(onReset).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /confirm fresh start/i }));
    expect(onReset).toHaveBeenCalledOnce();
  });
});