import type { SourceId } from "./types";

/** Bibliography for rule records. Page references are to the printed page numbers. */
export const SOURCES: Record<SourceId, { short: string; full: string }> = {
  "geurickx-1": {
    short: "Geeurickx I",
    full: "Emmanuel Geeurickx, Functionele Harmonie, Deel I. Leuven: De Monte (DM 129).",
  },
  weytjens: {
    short: "Weytjens",
    full: "Stephan Weytjens, Harmony and Counterpoint — course texts Bachelor 1–2 (Root position 2022/2026; Sixth chords ch. 1–7, Feb 2026; 6/4, V7, secondary dominants 2023–2025).",
  },
  "van-camp-1": {
    short: "Van Camp H1",
    full: "Bram Van Camp, Harmony I — Harmony from a historical perspective. AP Royal Conservatoire Antwerp, 2024–2025.",
  },
  kemme: { short: "Kemme", full: "Clemens Kemme, Classical Harmony I, sheets 1–12." },
  "van-puymbroeck": { short: "Van Puymbroeck", full: "Stefan Van Puymbroeck, Basisleerstof drieklanken (basisharmonie eerste jaar)." },
  verbeke: { short: "Verbeke", full: "Lut Verbeke, Compendium Harmonie." },
  cornelis: { short: "Cornelis", full: "Veerle Cornelis, Harmoniseren op papier / Deel 4–6 Theorie." },
  "van-wuytsewinkel": { short: "Van Wuytsewinkel", full: "Luc Van Wuytsewinkel, Harmonieleer." },
  elementa: { short: "Elementa", full: "Yves Senden, Elementa 1 (English version, 2018)." },
  belkin: { short: "Belkin", full: "Alan Belkin, Musical Composition: Craft and Art. Yale UP, 2018." },
  project: { short: "Plmbr", full: "Harmony & Composition Lab project decision (teacher-approved profile)." },
};
