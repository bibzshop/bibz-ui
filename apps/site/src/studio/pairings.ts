/** The type pairings the studio offers: a face for titles, one for text, one for code. */
import type { FontId } from "@/registry/core/lib/fonts";

export interface Pairing {
  readonly id: string;
  readonly display: FontId;
  readonly body: FontId;
  readonly code: FontId;
}

export const PAIRINGS: readonly Pairing[] = [
  { id: "product", display: "geist", body: "geist", code: "geist-mono" },
  { id: "warm-serif", display: "instrument-serif", body: "dm-sans", code: "geist-mono" },
  { id: "engineered", display: "space-grotesk", body: "ibm-plex-sans", code: "space-mono" },
  { id: "friendly", display: "bricolage-grotesque", body: "manrope", code: "jetbrains-mono" },
  { id: "magazine", display: "playfair-display", body: "source-serif-4", code: "ibm-plex-mono" },
  { id: "loud", display: "unbounded", body: "outfit", code: "space-mono" },
  { id: "poster", display: "syne", body: "inter", code: "jetbrains-mono" },
  { id: "bookish", display: "fraunces", body: "newsreader", code: "ibm-plex-mono" },
];
