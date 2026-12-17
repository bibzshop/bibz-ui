// The vocabulary of the anatomy: plain shapes in a 120×120 box with a tone (a colour role), a role
// (what it is on the persona) and optional flags the scene honours for every design: a clip to the
// body, an opacity, and a motion group with its pivot. Pure.
import type { Pt } from "../geometry";
import type { PersonaEyes, PersonaKind, PersonaPart } from "../types";

/** Colour roles; each design maps them to its own colours (`var(--t-<tone>)`). */
export type Tone =
  | "base"
  | "dark"
  | "deep"
  | "light"
  | "paper"
  | "screen"
  | "glow"
  | "gold"
  | "leaf"
  | "ink"
  | "blush"
  | "alert"
  | "fg"
  | "second"
  | "second-light"
  | "second-dark"
  | "metal"
  | "metal-dark"
  | "white"
  | "pink";

export type ShapeRole =
  | "body"
  | "head"
  | "limb"
  | "ear"
  | "detail"
  | "acc"
  | "orbit"
  | "sign"
  | "hat"
  | "hair"
  | "wear"
  | "item"
  | "pattern"
  | "back"
  | "fx";

/** The motion of a group of shapes (`pz-g-<name>` in the stylesheet). */
export type ShapeAnim =
  | "arm-l"
  | "arm-r"
  | "sway"
  | "flap"
  | "prop"
  | "roll"
  | "spin"
  | "flame"
  | "spring"
  | "twinkle"
  | "pulse"
  | "rise"
  | "glitch"
  | "hover"
  | "drift"
  | "orbit-far"
  | "orbit-near";

export interface ShapeBase {
  id: string;
  tone: Tone;
  role: ShapeRole;
  /** Depth offset for the 3D designs (toward the viewer), in box units. */
  z?: number;
  /** Painted only inside the body's silhouette. */
  clip?: "body";
  opacity?: number;
  /** Consecutive shapes with the same group move as one. */
  group?: string;
  /** The group's motion; the first shape of a group decides. */
  anim?: ShapeAnim;
  /** The pivot of that motion, in box units. */
  origin?: Pt;
  /** Animation delay, seconds. */
  delay?: number;
}

export type Shape = ShapeBase &
  (
    | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number; rot?: number }
    | { kind: "rect"; cx: number; cy: number; w: number; h: number; r: number }
    | { kind: "poly"; pts: Pt[]; r: number /** A smooth curve through the points. */; smooth?: boolean }
    | { kind: "line"; pts: Pt[]; w: number }
    | {
        kind: "arc";
        cx: number;
        cy: number;
        rx: number;
        ry: number;
        a0: number;
        a1: number;
        w: number;
        rot?: number;
        /** The arc is a tilted circle seen from the side: its depth follows the angle. */
        tilt?: boolean;
      }
  );

export interface EyeSlot {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** A visor: one wide bar. */
  bar?: boolean;
  /** The look's eye style (a round eye without it). */
  style?: PersonaEyes;
  /** -1 for the left eye, 1 for the right: brows and glints mirror. */
  side?: -1 | 1;
}

export interface MouthSlot {
  cx: number;
  cy: number;
  w: number;
  /** The look's resting mouth. */
  style?: PersonaPart<"mouth">;
  /** The mouth's colour when it differs from the eyes' (a mouth below a visor). */
  tone?: Tone;
}

export interface Anatomy {
  kind: PersonaKind;
  /** Back to front. */
  shapes: Shape[];
  /** The box of the mass that carries the face. */
  head: { cx: number; cy: number; rx: number; ry: number };
  eyes: EyeSlot[];
  mouth: MouthSlot;
  /** The eyes sit on something dark (a screen, a visor, a night sky) and glow. */
  screen: boolean;
  /** Hovers above its shadow. */
  floats: boolean;
  /** The point the body pivots around (squash, sway). */
  pivot: Pt;
  /** The face is painted after this many shapes. */
  faceAt: number;
}

export const P = (x: number, y: number): Pt => [x, y];

type Extra = Omit<Partial<ShapeBase>, "id" | "tone" | "role">;

/** Builders bound to a role: `el`lipse, `rc` rect, `pl` polygon, `cv` smooth polygon, `ln` line, `ar`c. */
export function maker(role: ShapeRole, common: Extra = {}) {
  const base = (id: string, tone: Tone, x?: Extra) => ({ id, tone, role, ...common, ...x });
  return {
    el: (
      id: string,
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      tone: Tone,
      x?: Extra & { rot?: number },
    ): Shape => ({
      ...base(id, tone, x),
      kind: "ellipse",
      cx,
      cy,
      rx,
      ry,
    }),
    rc: (id: string, cx: number, cy: number, w: number, h: number, r: number, tone: Tone, x?: Extra): Shape => ({
      ...base(id, tone, x),
      kind: "rect",
      cx,
      cy,
      w,
      h,
      r,
    }),
    pl: (id: string, pts: Pt[], r: number, tone: Tone, x?: Extra): Shape => ({
      ...base(id, tone, x),
      kind: "poly",
      pts,
      r,
    }),
    cv: (id: string, pts: Pt[], tone: Tone, x?: Extra): Shape => ({
      ...base(id, tone, x),
      kind: "poly",
      pts,
      r: 0,
      smooth: true,
    }),
    ln: (id: string, pts: Pt[], w: number, tone: Tone, x?: Extra): Shape => ({
      ...base(id, tone, x),
      kind: "line",
      pts,
      w,
    }),
    ar: (
      id: string,
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      a0: number,
      a1: number,
      w: number,
      tone: Tone,
      x?: Extra & { rot?: number; tilt?: boolean },
    ): Shape => ({ ...base(id, tone, x), kind: "arc", cx, cy, rx, ry, a0, a1, w }),
  };
}

export const TAU = Math.PI * 2;

/** A star with `n` points. */
export function starPts(x: number, y: number, r: number, n = 5, inner = 0.45): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const k = i % 2 ? r * inner : r;
    pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k]);
  }
  return pts;
}

/** A heart, `r` its half width. */
export function heartPts(x: number, y: number, r: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < 20; i++) {
    const t = (i / 20) * TAU;
    const hx = 16 * Math.sin(t) ** 3;
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push([x + (hx / 16) * r, y - (hy / 16) * r - r * 0.15]);
  }
  return pts;
}

/** A wavy line from `a` to `b`: `waves` half-periods of amplitude `amp`. */
export function wavePts(a: Pt, b: Pt, amp: number, waves = 2, n = 8): Pt[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const o = Math.sin(t * Math.PI * waves) * amp;
    return [a[0] + dx * t + (-dy / len) * o, a[1] + dy * t + (dx / len) * o] as const;
  });
}
