/**
 * Nerves: how the parts answer a hand and work together (`styles/nerves.css`).
 * A personality is a set of CSS tokens behind one attribute; this file only
 * names them and picks one when the theme says `auto`.
 */
import type { AnimationChoice } from "./index";

export const NERVES = [
  { id: "slide", name: "Slide", description: "Quick and exact, no overshoot." },
  { id: "liquid", name: "Liquid", description: "The front edge runs ahead, the drop catches up and settles." },
  { id: "elastic", name: "Elastic", description: "Springs everywhere; neighbours are pushed." },
  { id: "snap", name: "Snap", description: "No in-between: it moves in two or three hard steps." },
  { id: "ink", name: "Ink", description: "A line drawn at a steady hand, no bounce." },
  { id: "soft", name: "Soft", description: "Dough: it squashes, and takes its time to come back." },
  { id: "still", name: "Still", description: "Colour and opacity only." },
] as const;
export type NervesId = (typeof NERVES)[number]["id"];
export type NervesChoice = "auto" | NervesId;

export const isNerves = (x: unknown): x is NervesId => NERVES.some((n) => n.id === x);

/** The personality that goes with each animation preset, so that a page moves in one voice. */
const OF_PRESET: Readonly<Record<string, NervesId>> = {
  calm: "slide",
  spring: "elastic",
  cinema: "ink",
  glitch: "snap",
  typewriter: "snap",
  origami: "soft",
  punk: "elastic",
};

/** A choice made by hand, else the one that goes with the animation, else the style's, else `slide`. */
export function resolveNerves(choice: NervesChoice, animation: AnimationChoice, style?: string): NervesId {
  if (choice !== "auto") return choice;
  if (typeof animation === "object") {
    const kind = animation.easing.type;
    return kind === "spring" ? "elastic" : kind === "steps" ? "snap" : "slide";
  }
  return (animation !== "auto" && OF_PRESET[animation]) || (isNerves(style) ? style : "slide");
}
