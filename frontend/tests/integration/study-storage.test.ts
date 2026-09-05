import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  clearAndInitialize,
  initializeStudyDocument,
  loadStudyDocument,
  saveStudyDocument,
  STUDY_STORAGE_KEY,
} from "@/app/lib/persistence/study-storage";
import { FRENCH_DATASET } from "@/app/lib/dataset";
import { makeDocument, makeVersion1Document } from "../fixtures/study";

describe("study storage contract", () => {
  beforeEach(() => localStorage.clear());

  test("distinguishes empty, ready, migrated, invalid, and unsupported data", () => {
    expect.assertions(5);
    expect(loadStudyDocument()).toEqual({ status: "empty" });
    localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(makeDocument()));
    expect(loadStudyDocument().status).toBe("ready");
    localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(makeVersion1Document()));
    expect(loadStudyDocument().status).toBe("migrated");
    localStorage.setItem(STUDY_STORAGE_KEY, "not-json");
    expect(loadStudyDocument().status).toBe("invalid");
    localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify({ schemaVersion: 99 }));
    expect(loadStudyDocument().status).toBe("unsupported-version");
  });

  test("validates whole documents and preserves the prior value after write failure", () => {
    expect.assertions(4);
    const document = makeDocument();
    expect(saveStudyDocument(document)).toEqual({ status: "saved" });
    const prior = localStorage.getItem(STUDY_STORAGE_KEY);
    expect(saveStudyDocument({ ...document, schemaVersion: 1 } as never).status).toBe("invalid");
    expect(localStorage.getItem(STUDY_STORAGE_KEY)).toBe(prior);
    vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => { throw new Error("quota"); });
    expect(saveStudyDocument(document).status).toBe("unavailable");
  });

  test("replaces recovery data only through explicit pristine reset", () => {
    expect.assertions(4);
    localStorage.setItem(STUDY_STORAGE_KEY, "broken");
    expect(loadStudyDocument().status).toBe("invalid");
    expect(clearAndInitialize()).toEqual({ status: "saved" });
    const loaded = loadStudyDocument();
    expect(loaded.status === "ready" && loaded.document.cards).toHaveLength(FRENCH_DATASET.cards.length);
    expect(loaded.status === "ready" && loaded.document.seededDatasetVersion).toBe(FRENCH_DATASET.datasetVersion);
  });

  test("initializes one pristine copy and never appends cards on ordinary reload", () => {
    expect.assertions(53);
    const document = initializeStudyDocument();
    expect(document.cards).toHaveLength(FRENCH_DATASET.cards.length);
    expect(saveStudyDocument(document)).toEqual({ status: "saved" });
    const ids = document.cards.map((card) => card.id);
    for (let index = 0; index < 50; index += 1) expect(loadStudyDocument().status).toBe("ready");
    const loaded = loadStudyDocument();
    expect(loaded.status === "ready" ? loaded.document.cards.map((card) => card.id) : []).toEqual(ids);
  });
});