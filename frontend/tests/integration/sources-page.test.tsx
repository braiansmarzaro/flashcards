import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import SourcesPage from "@/app/sources/page";
import { FRENCH_DATASET } from "@/app/lib/dataset";

describe("SourcesPage", () => {
  test("renders the complete offline attribution manifest", () => {
    expect.assertions(7);
    render(<SourcesPage />);
    expect(screen.getByRole("heading", { name: "Sources et licences" })).toBeVisible();
    expect(screen.getByText(new RegExp(FRENCH_DATASET.datasetVersion.replaceAll(".", "\\.")))).toBeVisible();
    expect(screen.getByText(FRENCH_DATASET.sources[0].creator)).toBeVisible();
    expect(screen.getByText(FRENCH_DATASET.sources[0].snapshotDate)).toBeVisible();
    expect(screen.getByText(/contenu modifié/i)).toBeVisible();
    expect(screen.getByRole("link", { name: /source originale/i })).toHaveAttribute("href", FRENCH_DATASET.sources[0].sourceUrl);
    expect(screen.getByRole("link", { name: /licence cc by-sa/i })).toHaveAttribute("href", FRENCH_DATASET.sources[0].licenseUrl);
  });
});