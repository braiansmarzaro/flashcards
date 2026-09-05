import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import StudyPreferences from "@/app/components/StudyPreferences";

describe("StudyPreferences", () => {
  test("validates and saves a daily New-card limit", async () => {
    expect.assertions(6);
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<StudyPreferences dailyNewCardLimit={10} onSave={onSave} />);
    const input = screen.getByRole("spinbutton", { name: /daily new cards/i });
    expect(input).toHaveAttribute("min", "0");
    expect(input).toHaveAttribute("max", "100");
    fireEvent.change(input, { target: { value: "101" } });
    expect(screen.getByText(/between 0 and 100/i)).toBeVisible();
    fireEvent.change(input, { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: /save daily limit/i }));
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(20));
    expect(screen.getByText(/daily limit saved/i)).toBeVisible();
  });

  test("keeps the control usable after a save failure", async () => {
    expect.assertions(2);
    const onSave = vi.fn().mockRejectedValue(new Error("write failed"));
    render(<StudyPreferences dailyNewCardLimit={10} onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: /save daily limit/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not be saved/i);
    expect(screen.getByRole("button", { name: /save daily limit/i })).toBeEnabled();
  });
});