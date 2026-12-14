// Copied from Myne (packages/ui/src/lib/persona/frame.ts), Leo's own code. Myne's states and moods
// are kept as the renderer's vocabulary; `design-pixel.tsx` maps the persona's moods onto them.
import type { PersonaLook } from "../types";
import type { Raster, Role } from "./pixel-raster";

/** What the persona is doing (Myne's four, plus typing, eating and cheering). */
export type PixelState = "idle" | "listen" | "think" | "speak" | "type" | "eat" | "cheer";
/** How it feels about it (Myne's moods, plus `yum` for a happy chew). */
export type PixelMood =
  | "neutral"
  | "happy"
  | "proud"
  | "love"
  | "surprised"
  | "sad"
  | "confused"
  | "error"
  | "angry"
  | "sleepy"
  | "yum";

/** A body silhouette as a signed distance in body-local cells (negative = inside). */
export interface PixelShape {
  readonly sdf: (x: number, y: number, t: number) => number;
  readonly top: number;
  readonly bottom: number;
  /** Half-width at the widest point — where hands hang and headphones sit. */
  readonly side: number;
  /** Half-height used for vertical shading. */
  readonly h: number;
  /** Face centre offset from the body centre, and the face plate's width. */
  readonly faceY: number;
  readonly faceW: number;
}

/**
 * Everything a part needs to place itself: where the body is this frame, where
 * the face and hands landed, and what the agent is doing. Computed once per
 * frame by `render.ts` so parts never re-derive anchors (and never disagree).
 */
export interface Frame {
  readonly r: Raster;
  readonly look: PersonaLook;
  readonly shape: PixelShape;
  readonly t: number;
  readonly state: PixelState;
  readonly mood: PixelMood;
  /** Spirits and orbs, and anything without feet, hover. */
  readonly floats: boolean;
  /** Voice loudness 0…1 (0.5 when nobody is measuring). */
  readonly level: number;
  readonly cx: number;
  readonly cy: number;
  /** Body centre without this frame's bob — the ground does not move. */
  readonly cy0: number;
  readonly top: number;
  readonly bottom: number;
  readonly side: number;
  readonly fy: number;
  readonly fw: number;
  readonly ey: number;
  readonly my: number;
  readonly sep: number;
  readonly eyeRole: Role;
  readonly mouthRole: Role;
  readonly handL: readonly [number, number];
  readonly handR: readonly [number, number];
  inBody(x: number, y: number): boolean;
  /** Body half-width on the row `dy` cells from the centre. */
  halfAt(dy: number): number;
}

export const blinking = (t: number, seed = 0): boolean => {
  const period = 3.4 + seed * 0.6;
  return (t + seed * 1.7) % period < 0.18;
};

/** Mouth opening while speaking, 0…1 — two beating sines read as syllables. */
export const talk = (t: number): number => Math.abs(Math.sin(t * 14) * Math.sin(t * 5.3 + 1));

/** How far the silhouette reaches from the body centre in the direction `a` (radians), in cells. */
export function reach(f: Frame, a: number): number {
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  let d = 0;
  while (d < 30 && f.shape.sdf(ux * (d + 1), uy * (d + 1), f.t) <= 0) d += 1;
  return d;
}
