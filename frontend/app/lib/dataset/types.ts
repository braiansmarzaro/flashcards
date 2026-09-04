import type { Card, CefrLevel } from "../domain/types";

export type BundledCard = Card & { origin: "bundled"; cefrLevel: CefrLevel };

export interface SourceAttribution {
  id: string;
  title: string;
  creator: string;
  sourceUrl: string;
  licenseName: string;
  licenseUrl: string;
  snapshotDate: string;
  modified: boolean;
  attributionText: string;
}

export interface DatasetRelease {
  datasetVersion: string;
  cards: BundledCard[];
  sources: SourceAttribution[];
  licenseNotice: string;
  modificationNotice: string;
}

export interface DatasetIssue {
  path: string;
  message: string;
}

export type DatasetValidationResult =
  | { valid: true; dataset: DatasetRelease }
  | { valid: false; issues: DatasetIssue[] };