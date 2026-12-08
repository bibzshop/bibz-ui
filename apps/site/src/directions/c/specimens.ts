import { type Entry, entry } from "../../catalog";

/** A plate on the sheet: a registry item and the room it takes (columns × rows). */
export interface Specimen {
  readonly entry: Entry;
  readonly cols: 1 | 2;
  readonly rows: 1 | 2;
}

/**
 * The board's plates, in reading order. The first ones are what a phone
 * shows, so they are the most telling: a card, a chart, a button row.
 */
const LAYOUT: readonly [name: string, cols: 1 | 2, rows: 1 | 2][] = [
  ["card", 2, 2],
  ["button", 2, 1],
  ["switch", 1, 1],
  ["slider", 1, 1],
  ["chart", 2, 2],
  ["segmented-control", 1, 1],
  ["input-otp", 1, 1],
  ["plan", 2, 2],
  ["status-indicator", 2, 1],
  ["toggle-chip", 2, 1],
  ["progress", 1, 1],
  ["stepper", 1, 1],
  ["calendar", 1, 2],
  ["tabs", 2, 1],
  ["kbd", 1, 1],
  ["prompt-input", 2, 1],
  ["checkbox", 1, 1],
  ["dither-gauge", 1, 1],
  ["alert", 2, 1],
  ["tool", 2, 2],
  ["radio-group", 1, 1],
  ["badge", 1, 1],
  ["weekday-picker", 2, 1],
  ["accordion", 2, 1],
  ["toggle-group", 1, 1],
  ["spinner", 1, 1],
  ["reasoning", 2, 1],
  ["suggestion", 2, 1],
  ["breadcrumb", 1, 1],
  ["loader", 1, 1],
];

export const SPECIMENS: readonly Specimen[] = LAYOUT.flatMap(([name, cols, rows]) => {
  const e = entry(name);
  return e?.hasDemo ? [{ entry: e, cols, rows }] : [];
});

/** The usage category of a primitive, or the family for the rest. */
export const kindOf = (e: Entry) => (e.family === "base" ? (e.categories?.[1] ?? "base") : e.family);
