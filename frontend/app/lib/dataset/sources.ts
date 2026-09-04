import type { SourceAttribution } from "./types";

export const SOURCE_ID = "french-wiktionary-2026-09-01";

export const sources: SourceAttribution[] = [{
  id: SOURCE_ID,
  title: "Wiktionnaire français, extraction Kaikki",
  creator: "Contributeurs du Wiktionnaire",
  sourceUrl: "https://kaikki.org/dictionary/French/index.html",
  licenseName: "Creative Commons Attribution-ShareAlike 4.0 International",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  snapshotDate: "2026-09-01",
  modified: true,
  attributionText: "Définitions françaises adaptées du Wiktionnaire via Wiktextract/Kaikki. Exercices de correction rédigés et relus pour FluxFlash.",
}];

export const LICENSE_NOTICE = "Contenu adapté distribué sous CC BY-SA 4.0.";
export const MODIFICATION_NOTICE = "Les définitions ont été reformulées; les phrases incorrectes, corrections et explications ont été rédigées pour cette collection.";