import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import ControlDock from "@/app/components/ControlDock";
import Flashcard from "@/app/components/Flashcard";
import ProgressGlow from "@/app/components/ProgressGlow";
import { makeCard, makeCorrectionCard } from "../fixtures/study";

describe("study controls", () => {
  test("exposes flip and all ratings as semantic controls", () => {
    expect.assertions(5);
    const onFlip = vi.fn();
    const onRate = vi.fn();
    render(<ControlDock onFlip={onFlip} onRate={onRate} disabled={false} />);
    fireEvent.click(screen.getByRole("button", { name: /flip card/i }));
    fireEvent.click(screen.getByRole("button", { name: /hard/i }));
    expect(onFlip).toHaveBeenCalledOnce();
    expect(onRate).toHaveBeenCalledWith("hard");
    expect(screen.getByRole("button", { name: /hard/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /good/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /easy/i })).toBeEnabled();
  });

  test("renders the controlled card side and bounded progress", () => {
    expect.assertions(7);
    const card = makeCard({ term: "éphémère", explanation: "qui ne dure que très peu de temps" });
    const { rerender } = render(
      <>
        <ProgressGlow current={5} total={3} />
        <Flashcard card={card} side="front" onFlip={vi.fn()} onRate={vi.fn()} isTop stackIndex={0} disabled={false} />
      </>,
    );
    expect(screen.getByRole("button", { name: "Reveal French explanation" })).toBeInTheDocument();
    expect(screen.getByText("Mot français")).toBeInTheDocument();
    expect(screen.getByText("éphémère").closest("[lang='fr']")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    rerender(<Flashcard card={card} side="back" onFlip={vi.fn()} onRate={vi.fn()} isTop stackIndex={0} disabled={false} />);
    expect(screen.getByRole("button", { name: "Show French word" })).toBeInTheDocument();
    expect(screen.getByText("Explication en français")).toBeInTheDocument();
    expect(screen.getByText("qui ne dure que très peu de temps").closest("[lang='fr']")).toBeInTheDocument();
  });

  test("renders reviewed correction content and informational CEFR", () => {
    expect.assertions(6);
    const card = makeCorrectionCard();
    const { rerender } = render(
      <Flashcard card={card} side="front" onFlip={vi.fn()} onRate={vi.fn()} isTop stackIndex={0} disabled={false} />,
    );
    expect(screen.getByText("Phrase à corriger")).toBeInTheDocument();
    expect(screen.getAllByText("B1")).toHaveLength(2);
    expect(screen.getByText(card.incorrectPhrase)).toBeInTheDocument();
    rerender(<Flashcard card={card} side="back" onFlip={vi.fn()} onRate={vi.fn()} isTop stackIndex={0} disabled={false} />);
    expect(screen.getByText(card.correctedPhrase)).toBeInTheDocument();
    expect(screen.getByText(card.explanation)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show incorrect French phrase" })).toBeInTheDocument();
  });

  test("labels a fill-in-the-blank card as phrase completion", () => {
    expect.assertions(4);
    const correction = makeCorrectionCard();
    const card = {
      ...correction,
      incorrectPhrase: "Bien que cette mesure _____ coûteuse, elle demeure nécessaire.",
      correctedPhrase: "Bien que cette mesure soit coûteuse, elle demeure nécessaire.",
    };
    const { rerender } = render(
      <Flashcard card={card} side="front" onFlip={vi.fn()} onRate={vi.fn()} isTop stackIndex={0} disabled={false} />,
    );

    expect(screen.getByText("Phrase à compléter")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reveal completed French phrase" })).toBeInTheDocument();
    rerender(<Flashcard card={card} side="back" onFlip={vi.fn()} onRate={vi.fn()} isTop stackIndex={0} disabled={false} />);
    expect(screen.getByText("Réponse et explication")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show incomplete French phrase" })).toBeInTheDocument();
  });
});