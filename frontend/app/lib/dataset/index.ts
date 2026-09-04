import { a1Cards } from "./cards-a1";
import { a2Cards } from "./cards-a2";
import { b1Cards } from "./cards-b1";
import { b2Cards } from "./cards-b2";
import { c1Cards } from "./cards-c1";
import { c2Cards } from "./cards-c2";
import { LICENSE_NOTICE, MODIFICATION_NOTICE, sources } from "./sources";
import { assertValidDataset } from "./validate-dataset";

export const FRENCH_DATASET = assertValidDataset({
  datasetVersion: "2026.09.1",
  cards: [...a1Cards, ...a2Cards, ...b1Cards, ...b2Cards, ...c1Cards, ...c2Cards],
  sources,
  licenseNotice: LICENSE_NOTICE,
  modificationNotice: MODIFICATION_NOTICE,
});

export * from "./types";
export { validateDataset } from "./validate-dataset";