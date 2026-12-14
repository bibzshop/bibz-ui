// The body: one mass carrying the face, from one of ten silhouettes (the same distance fields as
// the pixel design, traced into an outline), and the measures every part is placed with: where the
// body starts and ends, how wide it is at a height, where the eyes, the mouth and the shoulders sit.
import type { Pt } from "../geometry";
import type { PersonaLook, PersonaPart } from "../types";
import type { Tone } from "./shape";

interface Silhouette {
  sdf: (x: number, y: number) => number;
  top: number;
  bottom: number;
  side: number;
  faceY: number;
  faceW: number;
}

const roundRect = (x: number, y: number, hw: number, hh: number, rad: number) => {
  const qx = Math.abs(x) - hw + rad;
  const qy = Math.abs(y) - hh + rad;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
};
const oval = (x: number, y: number, rx: number, ry: number) => (Math.hypot(x / rx, y / ry) - 1) * Math.min(rx, ry);

/** In the pixel design's units (a 15-unit radius); `SCALE` brings them to the 120 box. */
const SILHOUETTES: Record<PersonaPart<"shape">, Silhouette> = {
  round: { sdf: (x, y) => Math.hypot(x, y) - 15, top: -15, bottom: 15, side: 15, faceY: -1, faceW: 22 },
  blob: {
    sdf: (x, y) => {
      const a = Math.atan2(y, Math.abs(x));
      return Math.hypot(x, y) - (15 + 1.5 * Math.sin(3 * a + 0.6) + 0.8 * Math.sin(5 * a));
    },
    top: -15.5,
    bottom: 15.5,
    side: 16,
    faceY: -1,
    faceW: 22,
  },
  egg: { sdf: (x, y) => oval(x, y, 13, 17), top: -17, bottom: 17, side: 13, faceY: -3, faceW: 20 },
  box: { sdf: (x, y) => roundRect(x, y, 16, 14, 5), top: -14, bottom: 14, side: 16, faceY: -2, faceW: 24 },
  tv: { sdf: (x, y) => roundRect(x, y, 19, 12, 3.5), top: -12, bottom: 12, side: 19, faceY: -1, faceW: 28 },
  capsule: { sdf: (x, y) => roundRect(x, y, 12, 17, 11), top: -17, bottom: 17, side: 12, faceY: -5, faceW: 18 },
  bean: {
    sdf: (x, y) => Math.min(Math.hypot(x, y + 4) - 13, oval(x, y - 6, 15, 10)),
    top: -17,
    bottom: 16,
    side: 15,
    faceY: -5,
    faceW: 20,
  },
  ghost: {
    sdf: (x, y) =>
      y < -2
        ? Math.hypot(x, y + 2) - 14
        : Math.max(Math.abs(x) - 14, y - (12.6 + 1.6 * Math.cos((x * 3 * Math.PI) / 14))),
    top: -16,
    bottom: 14,
    side: 14,
    faceY: -3,
    faceW: 20,
  },
  pear: {
    sdf: (x, y) => Math.min(Math.hypot(x, y + 7) - 10, oval(x, y - 5, 16, 11)),
    top: -17,
    bottom: 16,
    side: 16,
    faceY: -6,
    faceW: 18,
  },
  dome: {
    sdf: (x, y) => (y < 0 ? Math.hypot(x, y) - 16 : Math.max(Math.abs(x) - 16, roundRect(x, y - 3, 16, 8, 3))),
    top: -16,
    bottom: 11,
    side: 16,
    faceY: -3,
    faceW: 24,
  },
};

const SCALE = 1.7;
export const FLOOR = 111;

/** How far the feet lift the body off the floor. */
const FEET_LIFT: Record<PersonaPart<"feet">, number> = {
  stubs: 4,
  none: 0,
  boots: 8,
  wheels: 7,
  unicycle: 19,
  jet: 15,
  legs: 14,
  spring: 15,
  tracks: 8,
  tentacles: 7,
  hover: 12,
};

export interface BodyFrame {
  look: PersonaLook;
  cx: number;
  /** Centre, top and bottom of the body. */
  cy: number;
  top: number;
  bot: number;
  /** The widest half width. */
  side: number;
  /** Eye line, half the distance between the eyes, mouth line, and the face's scale (1 on a round body). */
  ey: number;
  gap: number;
  my: number;
  u: number;
  /** Where the arms attach. */
  shoulder: number;
  /** Half width of the body at a height. */
  half: (y: number) => number;
  /** The x of the body's edge at a height, on the left (-1) or the right (1). */
  edge: (y: number, s: -1 | 1) => number;
  outline: Pt[];
  /** The body's tone, and the tone of what grows from it (limbs, ears). */
  tone: Tone;
  limb: Tone;
  floats: boolean;
  /** A spirit without feet ends in a wisp. */
  wisp: boolean;
}

function bisect(inside: (v: number) => boolean, max: number): number {
  let lo = 0;
  let hi = max;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (inside(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function personaFrame(look: PersonaLook): BodyFrame {
  const sil = SILHOUETTES[look.shape];
  const hovers = look.kind === "spirit" || look.kind === "orb";
  const bare = look.feet === "none" || look.feet === "stubs";
  const wisp = look.kind === "spirit" && bare;
  const floats = hovers || look.feet === "jet" || look.feet === "hover";
  const cx = 60;
  const bot = FLOOR - (hovers && bare ? 11 : FEET_LIFT[look.feet]);
  const cy = bot - sil.bottom * SCALE;
  const top = cy + sil.top * SCALE;
  const half = (y: number) => {
    const dy = (Math.max(top + 1, Math.min(bot - 1, y)) - cy) / SCALE;
    return bisect((x) => sil.sdf(x, dy) < 0, 40) * SCALE;
  };
  const outline: Pt[] = [];
  const n = 48;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const r = bisect((v) => sil.sdf(Math.cos(a) * v, Math.sin(a) * v) < 0, 40) * SCALE;
    outline.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  const ey = cy + sil.faceY * SCALE;
  const u = Math.max(0.82, Math.min(1.12, sil.faceW / 22));
  const my = ey + 10.5 * u;
  const tone: Tone = look.kind === "spirit" ? "light" : look.kind === "entity" ? "deep" : "base";
  return {
    look,
    cx,
    cy,
    top,
    bot,
    side: sil.side * SCALE,
    ey,
    gap: sil.faceW * SCALE * 0.26,
    my,
    u,
    shoulder: Math.min(my + 2, bot - 10),
    half,
    edge: (y, s) => cx + s * half(y),
    outline,
    tone,
    limb: tone === "light" ? "base" : tone === "deep" ? "base" : "dark",
    floats,
    wisp,
  };
}

/** A cap following the top of the body down to `y0`, grown outward by `grow`. */
export function crownPts(f: BodyFrame, y0: number, grow = 1.5): Pt[] {
  const left: Pt[] = [];
  const right: Pt[] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = y0 - (y0 - f.top) * Math.sin((t * Math.PI) / 2);
    const hw = i === n ? f.half(f.top + 1) * 0.7 : f.half(y);
    left.push([f.cx - hw - grow, y - grow * t]);
    right.unshift([f.cx + hw + grow, y - grow * t]);
  }
  return [...left, ...right];
}
