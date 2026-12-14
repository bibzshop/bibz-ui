// The mascot's body in dots: screen head, antenna, ears, torso, arms. Coordinates in cells,
// origin at the head's centre, y down.
// Copied from Maestro (packages/ui/src/bot/rig.ts), Leo's own code.

import {
  type BotGrid,
  bClamp,
  bHash,
  bLerp,
  bMod,
  CLEAR,
  dim,
  type Ink,
  ink,
  lit,
  SPRITES,
  sdBox,
  sdEllipse,
  T,
} from "./grid";
import type { BotLook } from "./types";

export type EyesPose = "normal" | "happy" | "closed" | "wide" | "cross" | "heart" | "focus" | "squint";
export type MouthPose = "line" | "open" | "smile" | "frown" | "o" | "wave" | "zigzag" | "none";
export type HatPose = "none" | "nightcap" | "headband" | "headphones";
export type Hand = { x: number; y: number };

export interface BotPose {
  /** Body offset (cells). */
  x: number;
  y: number;
  /** Radians, pivot at the feet. */
  tilt: number;
  /** < 1: squashed, > 1: stretched. */
  squash: number;
  /** Dithered fade. */
  visible: number;
  /** -1…1. */
  look: { x: number; y: number };
  eyes: EyesPose;
  eyeOpen: number;
  eyeScale: number;
  mouth: MouthPose;
  /** Half width. */
  mouthW: number;
  /** 0…1. */
  mouthOpen: number;
  /** Wave-mouth amplitude (listening). */
  wave: number;
  /** 0…1. */
  antenna: number;
  /** Ear scale. */
  ears: number;
  lHand: Hand;
  rHand: Hand;
  arms: boolean;
  blush: boolean;
  hat: HatPose;
  /** Animated screen scanlines. */
  screenGlow: number;
}

export function newPose(): BotPose {
  return {
    x: 0,
    y: 0,
    tilt: 0,
    squash: 1,
    visible: 1,
    look: { x: 0, y: 0 },
    eyes: "normal",
    eyeOpen: 1,
    eyeScale: 1,
    mouth: "line",
    mouthW: 2.4,
    mouthOpen: 0,
    wave: 0,
    antenna: 0.8,
    ears: 1,
    lHand: { x: -7, y: 10 },
    rHand: { x: 7, y: 10 },
    arms: true,
    blush: false,
    hat: "none",
    screenGlow: 1,
  };
}

type Head = BotLook["head"];

interface HeadGeometry {
  halfWidth: number;
  top: number;
  bottom: number;
  /** Face vertical offset and eye spacing. */
  faceDY: number;
  eyeDX: number;
}

function geometry(h: Head): HeadGeometry {
  switch (h) {
    case "classic":
      return { halfWidth: 9, top: -6, bottom: 6, faceDY: 0, eyeDX: 4 };
    case "round":
      return { halfWidth: 9.8, top: -7, bottom: 7, faceDY: 0, eyeDX: 4 };
    case "tv":
      return { halfWidth: 9, top: -6.5, bottom: 6.5, faceDY: 0, eyeDX: 4 };
    case "capsule":
      return { halfWidth: 10.5, top: -5, bottom: 5, faceDY: -0.6, eyeDX: 4.4 };
    case "dome":
      return { halfWidth: 8, top: -8.5, bottom: 6, faceDY: 0.4, eyeDX: 3.6 };
  }
}

/** Signed distance to the head outline (negative inside). */
function headSdf(h: Head, x: number, y: number): number {
  switch (h) {
    case "classic":
      return sdBox(x, y, 9, 6, 3);
    case "round":
      return sdEllipse(x, y, 9.8, 7);
    case "tv":
      return sdBox(x, y, 9, 6.5, 1);
    case "capsule":
      return sdBox(x, y, 10.5, 5, 5);
    case "dome": {
      const dome = Math.hypot(x, y + 0.5) - 8;
      const base = sdBox(x, y - 2.75, 8, 3.25, 1);
      return Math.max(Math.min(dome, base), y - 6);
    }
  }
}

/** Y of the head's top edge at x. */
function topEdge(h: Head, g: HeadGeometry, x: number): number {
  switch (h) {
    case "round":
      return -7 * Math.sqrt(Math.max(0, 1 - (x / 9.8) * (x / 9.8)));
    case "dome":
      return -0.5 - Math.sqrt(Math.max(0, 64 - x * x));
    default:
      return g.top;
  }
}

const PIVOT_Y = 11.5;

/** Applies the pose's space (after `stageSpace`). */
function enter(r: BotGrid, p: BotPose): void {
  r.stageSpace();
  r.xf.ox += p.x;
  r.xf.oy += p.y;
  r.xf.px = 0;
  r.xf.py = PIVOT_Y;
  r.xf.sy = p.squash;
  r.xf.sx = 2 - p.squash;
  r.xf.angle = p.tilt;
  r.fade = p.visible;
}

/** Draws the body. `held`: held props, drawn before the hands. */
export function drawRig(r: BotGrid, p: BotPose, t: number, look: BotLook, held?: (r: BotGrid) => void): void {
  if (!(p.visible > 0.01)) return;
  enter(r, p);
  const g = geometry(look.head);

  antenna(r, p, look, g, t);
  ears(r, p, look, g);

  // Neck, torso and light (or thruster when floating)
  if (look.body === "float") {
    for (let k = 0; k < 3; k++) {
      const fl = bHash(Math.trunc(t * 18) + k * 7);
      r.dot(
        (k - 1) * 0.9,
        g.bottom + 1.4 + (k % 2) * 0.6 + fl * 0.8,
        ink({ level: 0.35 + 0.5 * fl, tint: k === 1 ? T.HOT : T.AMBER, additive: true }),
      );
    }
  } else {
    r.seg(0, g.bottom + 0.6, 0, 7.4, 0.6, dim(0.5));
    r.box(0, 9.5, 8, 3, 1, dim(0.1, T.DEEP));
    r.frame(0, 9.5, 8, 3, 1, 0.8, dim(0.62));
    r.disc(0, 9.5, 0.55, ink({ level: 0.55 + 0.45 * p.antenna, tint: T.HOT, halo: 1.3, haloLevel: 0.3 }));
    if (look.body === "wheel") {
      r.seg(-1.2, 11, -0.4, 12.4, 0.6, dim(0.55));
      r.seg(1.2, 11, 0.4, 12.4, 0.6, dim(0.55));
      r.ring(0, 12.5, 1.4, 0.7, dim(0.85));
      const a = t * 5;
      r.dot(Math.cos(a) * 1.4, 12.5 + Math.sin(a) * 1.4, lit(T.HOT, 0));
    }
  }
  neck(r, look, g, t);

  // Head: outline, dark frame, highlight, black screen
  head(r, look, g);
  if (p.screenGlow > 0) screen(r, p, t, look.head);

  face(r, p, look, g, t);
  faceGear(r, p, look, g, t);
  if (p.hat !== "none") poseHat(r, p, t, g);
  else styleHat(r, look.hat, g, t);

  held?.(r);

  // Arms and hands
  if (p.arms) {
    for (const [side, h] of [
      [-1, p.lHand],
      [1, p.rHand],
    ] as const) {
      if (look.body !== "float") {
        const sx = side * 4.5;
        const sy = 8.5;
        const mx = (sx + h.x) / 2 + side * 0.8;
        const my = (sy + h.y) / 2 + 0.4;
        r.seg(sx, sy, mx, my, 0.6, dim(0.55));
        r.seg(mx, my, h.x, h.y, 0.6, dim(0.55));
      }
      r.disc(h.x, h.y, 1.0, dim(0.9, T.HOT));
    }
  }
  r.fade = 1;
}

// --- Head -------------------------------------------------------------------------------------

function head(r: BotGrid, look: BotLook, g: HeadGeometry): void {
  const h = look.head;
  const x0 = -g.halfWidth - 1.5;
  const x1 = g.halfWidth + 1.5;
  const y0 = g.top - 1.5;
  const y1 = g.bottom + 1.5;
  r.shape(x0, y0, x1, y1, dim(0.72), (x, y) => Math.abs(headSdf(h, x, y)) - 0.4);
  r.shape(x0, y0, x1, y1, dim(0.2, T.DEEP), (x, y) => Math.abs(headSdf(h, x, y) + 1) - 0.4);
  // Highlight along the top edge
  let prev: [number, number] | null = null;
  for (let x = -4; x <= 3; x++) {
    const pt: [number, number] = [x, topEdge(h, g, x)];
    if (prev) r.seg(prev[0], prev[1], pt[0], pt[1], 0.6, dim(0.95, T.HOT));
    prev = pt;
  }
  r.shape(x0, y0, x1, y1, CLEAR, (x, y) => headSdf(h, x, y) + 2);
  if (h === "tv") {
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      r.dot(sx * 7.9, sy * 5.4, dim(0.5));
    }
    r.disc(10.6, 3.2, 0.7, dim(0.7, T.HOT));
    r.seg(9.9, 1.2, 10.9, 1.2, 0.5, dim(0.5));
  }
}

function antenna(r: BotGrid, p: BotPose, look: BotLook, g: HeadGeometry, t: number): void {
  const top = g.top;
  const glow = ink({
    level: 0.5 + 0.5 * p.antenna,
    tint: T.HOT,
    halo: 1.8 * p.antenna,
    haloLevel: 0.5 * p.antenna,
  });
  switch (look.antenna) {
    case "none":
      break;
    case "ball":
      r.seg(0, top - 1, 0, top - 2, 0.6, dim(0.62));
      r.disc(0, top - 4, 1.0, glow);
      break;
    case "double":
      for (const side of [-1, 1]) {
        const on = side < 0 ? p.antenna : 1 - p.antenna * 0.6;
        r.seg(side * 2.4, top - 0.6, side * 4.2, top - 3.2, 0.6, dim(0.62));
        r.disc(
          side * 4.6,
          top - 3.8,
          0.8,
          ink({ level: 0.5 + 0.5 * on, tint: T.HOT, halo: 1.4 * on, haloLevel: 0.45 * on }),
        );
      }
      break;
    case "bolt": {
      const pts: [number, number][] = [
        [0, top - 0.6],
        [1.3, top - 2.0],
        [-0.7, top - 2.7],
        [0.9, top - 4.4],
      ];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1] as [number, number];
        const b = pts[i] as [number, number];
        r.seg(
          a[0],
          a[1],
          b[0],
          b[1],
          0.7,
          ink({
            level: 0.6 + 0.4 * p.antenna,
            tint: T.HOT,
            halo: 1.2 * p.antenna,
            haloLevel: 0.35,
          }),
        );
      }
      if (bMod(t, 2.3) < 0.18) {
        for (let k = 0; k < 3; k++) {
          const n = Math.trunc(t * 30) + k * 5;
          r.dot(0.9 + (bHash(n) * 2 - 1) * 2.2, top - 4.6 - bHash(n + 1) * 1.6, lit(T.AMBER, 0.8));
        }
      }
      break;
    }
    case "ring":
      r.seg(0, top - 1, 0, top - 2.2, 0.6, dim(0.62));
      r.ring(0, top - 3.8, 1.3, 0.7, glow);
      break;
    case "sprout": {
      const sway = Math.sin(t * 1.6) * 0.45;
      const leaf = ink({ level: 0.9, tint: T.LEAF, halo: 0.6, haloLevel: 0.25 });
      r.seg(0, top - 0.8, sway * 0.4, top - 2.6, 0.6, dim(0.8, T.LEAF));
      r.seg(sway * 0.4, top - 2.4, -2.3 + sway, top - 3.6, 1.1, leaf);
      r.seg(sway * 0.4, top - 2.7, 2.2 + sway, top - 4.3, 1.1, leaf);
      r.disc(sway * 0.5, top - 3.3, 0.5, ink({ level: 0.6 + 0.4 * p.antenna, tint: T.LEAF, halo: 0.8 }));
      break;
    }
  }
}

function ears(r: BotGrid, p: BotPose, look: BotLook, g: HeadGeometry): void {
  const eh = 2 * p.ears;
  const grow = Math.max(0, p.ears - 1);
  const ex = g.halfWidth + 1;
  for (const side of [-1, 1]) {
    switch (look.ears) {
      case "none":
        break;
      case "classic":
        r.box(side * (ex + grow * 0.9), 0, 1 + grow * 1.6, eh * 1.6, 0.5, dim(p.ears > 1.05 ? 0.9 : 0.5));
        break;
      case "round":
        r.disc(side * (ex + 0.3 + grow), 0.4, 1.8 * p.ears, dim(0.55));
        r.disc(side * (ex + 0.3 + grow), 0.4, 0.7, dim(0.9, T.HOT));
        break;
      case "bolts":
        r.seg(side * (ex - 0.6), 0.6, side * (ex + 0.6 + grow), 0.6, 0.6, dim(0.6));
        r.box(side * (ex + 1.1 + grow), 0.6, 1.6 * p.ears, 1.6 * p.ears, 0.3, dim(0.85, T.HOT));
        break;
      case "cat": {
        const ax = side * (g.halfWidth - 5);
        const ay = topEdge(look.head, g, side * (g.halfWidth - 5)) + 0.4;
        const bx = side * (g.halfWidth - 1);
        const by = topEdge(look.head, g, side * (g.halfWidth - 1.5)) + 0.6;
        const tx = side * (g.halfWidth - 2.2);
        const ty = Math.min(ay, by) - 3.4 * p.ears;
        r.seg(ax, ay, tx, ty, 0.8, dim(0.72));
        r.seg(tx, ty, bx, by, 0.8, dim(0.72));
        r.dot((ax + bx + tx) / 3, (ay + by + ty) / 3, dim(0.7, T.HOT));
        break;
      }
    }
  }
}

function neck(r: BotGrid, look: BotLook, g: HeadGeometry, t: number): void {
  const y = look.body === "float" ? g.bottom + 0.9 : 7.3;
  switch (look.neck) {
    case "none":
      break;
    case "bowtie":
      for (const side of [-1, 1]) {
        r.seg(0, y, side * 2.2, y - 1, 0.8, dim(0.9, T.HOT));
        r.seg(side * 2.2, y - 1, side * 2.2, y + 1, 0.8, dim(0.9, T.HOT));
        r.seg(side * 2.2, y + 1, 0, y, 0.8, dim(0.9, T.HOT));
      }
      r.disc(0, y, 0.6, lit(T.HOT, 0.6));
      break;
    case "scarf": {
      r.seg(-4.2, y, 4.2, y, 1.4, dim(0.92, T.HOT));
      const sway = Math.sin(t * 2.4) * 0.8;
      r.seg(3.2, y + 0.4, 4.6 + sway, y + 3.2, 1.1, dim(0.85, T.HOT));
      r.dot(4.8 + sway, y + 3.9, dim(0.6, T.HOT));
      break;
    }
    case "tie":
      r.disc(0, y + 0.3, 0.7, lit(T.HOT, 0.4));
      r.seg(0, y + 0.8, 0, y + 3.4, 1.2, dim(0.92, T.HOT));
      r.dot(0, y + 4, dim(0.7, T.HOT));
      break;
    case "medal":
      r.seg(-1.8, y - 0.4, 0, y + 1.6, 0.6, dim(0.8, T.RED));
      r.seg(1.8, y - 0.4, 0, y + 1.6, 0.6, dim(0.8, T.RED));
      r.disc(0, y + 2.5, 1.1, lit(T.AMBER, 1));
      if (bMod(t, 3.1) < 0.25) r.dot(-0.4, y + 2.1, lit(T.HOT, 0));
      break;
  }
}

// --- Headwear and face props ------------------------------------------------------------------

function styleHat(r: BotGrid, h: BotLook["hat"], g: HeadGeometry, t: number): void {
  const top = g.top;
  const felt = dim(0.55);
  const rim = dim(0.92, T.HOT);
  switch (h) {
    case "none":
      break;
    case "cap":
      r.box(-0.5, top - 1.4, 14.5, 3.2, 1.6, felt);
      r.seg(-7.4, top + 0.1, 6.8, top + 0.1, 0.8, rim);
      r.seg(6.4, top + 0.1, 12.4, top + 0.9, 1.1, dim(0.8));
      r.disc(-0.5, top - 3.1, 0.6, rim);
      break;
    case "crown": {
      const gold = ink({ level: 1, tint: T.AMBER, halo: 0.8, haloLevel: 0.3 });
      r.seg(-5.6, top - 0.7, 5.6, top - 0.7, 1.2, gold);
      for (let k = -2; k <= 2; k++) {
        const cx = k * 2.6;
        const peak = top - (k === 0 ? 4.4 : 3.5);
        r.seg(cx - 1.1, top - 1.1, cx, peak, 0.8, gold);
        r.seg(cx, peak, cx + 1.1, top - 1.1, 0.8, gold);
      }
      for (const k of [-1, 1]) r.dot(k * 2.6, top - 0.7, lit(T.RED, 0));
      r.dot(0, top - 0.7, lit(T.WATER, 0));
      const n = Math.trunc(t / 1.4);
      if (bMod(t, 1.4) < 0.25) r.text("+", ((n % 5) - 2) * 2.6, top - 5.2, lit(T.HOT, 0.6));
      break;
    }
    case "tophat": {
      const h2 = Math.min(6, top - 0.3 + 12.6);
      r.seg(-6.8, top - 0.3, 6.8, top - 0.3, 1.1, dim(0.82));
      r.box(0, top - 0.6 - h2 / 2, 8.6, h2, 0.6, dim(0.24, T.DEEP));
      r.frame(0, top - 0.6 - h2 / 2, 8.6, h2, 0.6, 0.7, dim(0.72));
      r.seg(-4.2, top - 1.8, 4.2, top - 1.8, 0.9, rim);
      break;
    }
    case "beanie":
      r.box(0, top - 1.2, 16, 3.6, 1.8, felt);
      for (let k = -6; k <= 6; k += 2) r.seg(k, top - 2.4, k, top - 0.4, 0.5, dim(0.35, T.DEEP));
      r.seg(-8, top + 0.4, 8, top + 0.4, 1.2, rim);
      r.disc(Math.sin(t * 2) * 0.3, Math.max(-12.4, top - 3.8), 1.3, lit(T.HOT, 0.6));
      break;
    case "halo": {
      const cy = Math.max(-12.1, top - 5.2) + Math.sin(t * 1.5) * 0.3;
      const o = ink({ level: 1, tint: T.AMBER, halo: 1.3, haloLevel: 0.32 });
      r.shape(-5.5, cy - 2, 5.5, cy + 2, o, (x, y) => Math.abs(sdEllipse(x, y - cy, 4.3, 1.0)) - 0.35);
      break;
    }
    case "wizard": {
      const tipX = 3.6 + Math.sin(t * 1.2) * 0.3;
      const tipY = Math.max(-12.6, top - 6.6);
      for (let j = 0; j < 6; j++) {
        const k = j / 6;
        const y = bLerp(top - 0.4, tipY + 0.6, k);
        const hw = bLerp(6, 0.6, k);
        const cx = bLerp(0, tipX, k * k);
        r.seg(cx - hw, y, cx + hw, y, 0.9, dim(j === 0 ? 0.7 : 0.45));
      }
      r.seg(-8.5, top - 0.2, 8.5, top - 0.2, 1.0, dim(0.82));
      r.text("+", 0.4, top - 2.8, lit(T.AMBER, 0.8));
      r.disc(tipX + 0.6, tipY, 0.6, lit(T.HOT, 0.6));
      break;
    }
    case "viking":
      r.box(0, top - 1.0, 15, 3.4, 1.7, dim(0.62));
      r.seg(-7.4, top + 0.3, 7.4, top + 0.3, 0.9, dim(0.85));
      for (let k = -5; k <= 5; k += 2.5) r.dot(k, top + 0.3, dim(0.4, T.DEEP));
      for (const side of [-1, 1]) {
        r.seg(side * 7, top - 0.8, side * 9.8, top - 2.6, 1.3, dim(0.95, T.HOT));
        r.seg(side * 9.8, top - 2.6, side * 10.6, top - 5.2, 0.9, dim(0.95, T.HOT));
        r.dot(side * 10.7, top - 5.8, dim(0.7, T.HOT));
      }
      break;
    case "party": {
      const h2 = Math.min(6.4, top + 12.4);
      for (let j = 0; j < 6; j++) {
        const k = j / 6;
        const y = bLerp(top - 0.3, top - h2 + 0.4, k);
        const hw = bLerp(3.6, 0.4, k);
        r.seg(-hw - 0.6, y, hw - 0.6, y, 0.9, j % 2 === 0 ? dim(0.9, T.HOT) : dim(0.4));
      }
      r.disc(-0.6, top - h2 - 0.4, 1.0, lit(T.AMBER, 0.7));
      break;
    }
  }
}

function faceGear(r: BotGrid, p: BotPose, look: BotLook, g: HeadGeometry, t: number): void {
  const lx = p.look.x * 0.9;
  const cy = -0.5 + g.faceDY + p.look.y * 0.6;
  const sides = look.eyes === "cyclops" ? [0] : [-1, 1];
  const rim = dim(0.9, T.HOT);
  switch (look.face) {
    case "none":
    case "mask":
      break;
    case "glasses":
      for (const side of sides) r.ring(side * g.eyeDX + lx, cy, 2.7, 0.6, rim);
      if (sides.length === 2) r.seg(-g.eyeDX + 2.7 + lx, cy - 0.4, g.eyeDX - 2.7 + lx, cy - 0.4, 0.6, rim);
      break;
    case "shades":
      for (const side of sides) {
        const cx = side * g.eyeDX + lx;
        const w = sides.length === 1 ? 7 : 4.8;
        r.box(cx, cy + 0.2, w, 3.2, 1, dim(0.16, T.DEEP));
        r.frame(cx, cy + 0.2, w, 3.2, 1, 0.6, rim);
        const k = bMod(t, 4.5);
        if (k < 0.5) {
          const gx = cx - 2 + k * 8;
          r.seg(gx, cy - 0.8, gx + 0.8, cy + 0.8, 0.5, lit(T.HOT, 0));
        }
      }
      if (sides.length === 2) r.seg(-g.eyeDX + 2.4 + lx, cy - 0.6, g.eyeDX - 2.4 + lx, cy - 0.6, 0.6, rim);
      break;
    case "monocle": {
      const cx = (sides.length === 1 ? 0 : g.eyeDX) + lx;
      r.ring(cx, cy, 2.8, 0.7, lit(T.HOT, 0.5));
      for (let k = 0; k < 4; k++) r.dot(cx + 2.4 + k * 0.4, cy + 2.6 + k * 0.9, dim(0.6, T.HOT));
      break;
    }
    case "mustache": {
      const mx = lx * 0.6;
      const my = 1.8 + g.faceDY + p.look.y * 0.4;
      for (const side of [-1, 1]) {
        r.seg(mx + side * 0.3, my, mx + side * 2.5, my + 0.5, 1.0, dim(0.95, T.HOT));
        r.seg(mx + side * 2.5, my + 0.5, mx + side * 3.4, my - 0.5, 0.7, dim(0.95, T.HOT));
      }
      break;
    }
  }
}

/** Very light scanlines on the lower face screen. */
function screen(r: BotGrid, p: BotPose, t: number, h: Head): void {
  const g = p.screenGlow;
  for (let j = 1; j <= 4; j++) {
    for (let i = -7; i <= 7; i++) {
      if (!(headSdf(h, i, j) + 2.2 < 0)) continue;
      const u = i / 7;
      const v = j / 4;
      const a = Math.sin(u * 3 + t * 0.6) * 0.5 + Math.sin(v * 4 - t * 0.45 + u * 2) * 0.5;
      const val = (0.5 + 0.5 * a) * v * 0.08 * g;
      if (val > 0.02) r.dot(i, j, ink({ level: val, tint: T.DEEP, additive: true }));
    }
  }
}

function face(r: BotGrid, p: BotPose, look: BotLook, g: HeadGeometry, t: number): void {
  const lx = p.look.x * 1.5;
  const ly = p.look.y * 1.1;
  const eye = lit(T.EMBER, 1.3);
  const sc = p.eyeScale;
  const cy0 = -0.5 + ly + g.faceDY;
  const cyclops = look.eyes === "cyclops";
  const open = p.eyeOpen;

  if (look.face === "mask") {
    r.box(lx * 0.3, cy0, 2 * (g.halfWidth - 1.6), 3.4, 1.5, dim(0.32, T.DEEP));
    for (const side of [-1, 1]) r.dot(side * (g.halfWidth - 1.4), cy0 + 0.6, dim(0.5, T.DEEP));
  }

  const styled = p.eyes === "normal" || p.eyes === "focus" || p.eyes === "wide";
  if (look.eyes === "visor" && styled) {
    // Visor: a bar, a sweeping bright dot
    const h = p.eyes === "focus" ? 1.5 : p.eyes === "wide" ? 2.8 : 2.2;
    r.box(lx * 0.4, cy0, 2 * (g.eyeDX + 2.6), Math.max(0.6, h * open), 0.8, dim(0.3, T.DEEP));
    r.frame(lx * 0.4, cy0, 2 * (g.eyeDX + 2.6), Math.max(0.6, h * open), 0.8, 0.5, dim(0.55));
    const sx = bClamp(lx * 2.2 + Math.sin(t * 1.9) * 2.4, -g.eyeDX - 1.4, g.eyeDX + 1.4);
    r.ellipse(sx, cy0, 1.9 * sc, Math.max(0.5, h * 0.42 * open), lit(T.EMBER, 1.8));
  } else {
    for (const side of cyclops ? [0] : [-1, 1]) {
      const cx = side * g.eyeDX + lx;
      const cy = cy0;
      const k = cyclops ? 1.4 : 1.0;
      switch (p.eyes) {
        case "normal":
        case "focus":
        case "wide":
          styledEye(r, look.eyes, p.eyes, cx, cy, sc * k, open, eye, p.look);
          break;
        case "closed":
          r.arc(cx, cy - 1.0 * k, 1.9 * k, 0.4, Math.PI - 0.4, 0.9, eye);
          break;
        case "happy":
          r.arc(cx, cy + 1.3 * k, 1.9 * k, Math.PI + 0.4, 2 * Math.PI - 0.4, 0.9, eye);
          break;
        case "cross":
          r.seg(cx - 1.5 * k, cy - 1.5 * k, cx + 1.5 * k, cy + 1.5 * k, 0.8, eye);
          r.seg(cx - 1.5 * k, cy + 1.5 * k, cx + 1.5 * k, cy - 1.5 * k, 0.8, eye);
          break;
        case "heart":
          r.sprite(SPRITES.heart, cx, cy, eye);
          break;
        case "squint": {
          // `> <`: effort
          const d = cyclops ? 1.0 : -side;
          r.seg(cx - 1.2 * d, cy - 1.2, cx + 1.0 * d, cy, 0.8, eye);
          r.seg(cx + 1.0 * d, cy, cx - 1.2 * d, cy + 1.2, 0.8, eye);
          break;
        }
      }
    }
  }

  const mx = lx * 0.5;
  const my = 3 + ly * 0.4 + g.faceDY;
  const mouth = lit(T.EMBER, 1.0);
  switch (p.mouth) {
    case "none":
      break;
    case "line":
      switch (look.mouth) {
        case "none":
          break;
        case "grill":
          for (let i = -2; i <= 2; i++) r.seg(mx + i * 1.1, my - 0.6, mx + i * 1.1, my + 0.6, 0.5, mouth);
          break;
        case "classic":
        case "fangs":
          r.seg(mx - p.mouthW * 0.7, my, mx + p.mouthW * 0.7, my, 0.7, mouth);
          break;
      }
      break;
    case "open": {
      const h = 0.6 + 1.2 * p.mouthOpen;
      r.ellipse(mx, my, p.mouthW, h, mouth);
      if (h > 1.1) r.ellipse(mx, my, Math.max(0.4, p.mouthW - 1), h - 0.9, CLEAR);
      break;
    }
    case "o":
      r.ring(mx, my, 0.6 + 0.6 * p.mouthOpen, 0.8, mouth);
      break;
    case "smile":
      r.arc(mx, my - 1.5, p.mouthW, 0.5, Math.PI - 0.5, 0.8, mouth);
      break;
    case "frown":
      r.arc(mx, my + 1.8, p.mouthW * 0.9, Math.PI + 0.6, 2 * Math.PI - 0.6, 0.8, mouth);
      break;
    case "zigzag": {
      let x = mx - 3.0;
      let up = true;
      while (x < mx + 3) {
        r.seg(x, my + (up ? -0.5 : 0.5), x + 1, my + (up ? 0.5 : -0.5), 0.6, mouth);
        x += 1;
        up = !up;
      }
      break;
    }
    case "wave":
      for (let i = -4; i <= 4; i++) {
        const a = p.wave * (0.4 + 0.6 * Math.abs(Math.sin(i * 1.7 + p.mouthOpen * 9)));
        const h = Math.max(0.3, a * 1.4);
        r.seg(mx + i, my - h, mx + i, my + h, 0.6, mouth);
      }
      break;
  }
  if (look.mouth === "fangs" && (p.mouth === "line" || p.mouth === "smile")) {
    const fy = p.mouth === "smile" ? my + 0.2 : my + 0.4;
    for (const side of [-1, 1]) r.seg(mx + side * 1.0, fy, mx + side * 0.8, fy + 1.0, 0.6, dim(0.95, T.HOT));
  }

  if (p.blush) {
    for (const side of [-1, 1]) {
      const bx = side * (g.eyeDX + 2) + lx * 0.5;
      const by = 2 + ly * 0.4 + g.faceDY;
      r.seg(bx - 0.6, by, bx + 0.6, by, 0.6, dim(0.62, T.HOT));
    }
  }
}

/** A resting eye (normal, focused, wide) in the chosen style. */
function styledEye(
  r: BotGrid,
  style: BotLook["eyes"],
  e: EyesPose,
  cx: number,
  cy: number,
  s: number,
  open: number,
  eye: Ink,
  look: { x: number; y: number },
): void {
  switch (style) {
    case "classic":
    case "visor":
      if (e === "focus") r.ellipse(cx, cy + 0.5, 1.7 * s, Math.max(0.55, 1.1 * open), eye);
      else if (e === "wide") {
        r.ellipse(cx, cy, 2.2 * s, 2.6 * s, eye);
        r.dot(cx - 1, cy - 1, CLEAR);
      } else r.ellipse(cx, cy, 1.7 * s, Math.max(0.55, 2.2 * s * open), eye);
      break;
    case "dots": {
      const rad = e === "wide" ? 1.6 : e === "focus" ? 0.8 : 1.1;
      if (open > 0.45) r.disc(cx, cy + (e === "focus" ? 0.5 : 0), rad * s, eye);
      else r.seg(cx - 1.1, cy, cx + 1.1, cy, 0.7, eye);
      break;
    }
    case "cyclops": {
      const rx = e === "wide" ? 2.2 : 1.8;
      const ry = e === "focus" ? 1.0 : e === "wide" ? 2.4 : 2.0;
      r.ellipse(cx, cy, rx * s, Math.max(0.55, ry * s * open), eye);
      if (open > 0.5 && e !== "focus") r.disc(cx + look.x * 0.9, cy + look.y * 0.5, 0.75, CLEAR);
      break;
    }
    case "sleepy":
      r.ellipse(cx, cy + 0.5, 1.7 * s, Math.max(0.5, (e === "wide" ? 1.6 : 1.1) * s * open), eye);
      r.seg(cx - 2, cy - 0.5, cx + 2, cy - 0.5, 0.6, dim(0.75, T.HOT));
      break;
    case "anime": {
      const ry = e === "focus" ? 1.5 : e === "wide" ? 3.0 : 2.6;
      r.ellipse(cx, cy, 2.0 * s, Math.max(0.55, ry * s * open), eye);
      if (open > 0.6 && e !== "focus") {
        r.dot(cx - 0.7, cy - 1.0, CLEAR);
        r.dot(cx + 0.6, cy + 0.9, CLEAR);
      }
      break;
    }
    case "pixel": {
      const w = e === "wide" ? 3.6 : 3.0;
      const h = e === "focus" ? 1.4 : w;
      r.box(cx, cy + (e === "focus" ? 0.5 : 0), w * s, Math.max(1, h * s * open), 0, eye);
      break;
    }
  }
}

/** Hats worn by moods (nightcap, headband, headset), fitted to the top of the head. */
function poseHat(r: BotGrid, p: BotPose, t: number, g: HeadGeometry): void {
  const saved = r.xf.clone();
  r.xf.oy += (g.top + 6) * r.xf.sy;
  switch (p.hat) {
    case "none":
      break;
    case "nightcap":
      // Nightcap drooping to the side, pompom at the tip.
      r.seg(-8, -6, 8, -6, 0.8, dim(0.95, T.HOT));
      for (let j = 0; j < 4; j++) {
        const y = -7 - j;
        r.seg(-7 + j * 3, y, 7 + j * 0.4, y, 0.8, dim(j === 0 ? 0.62 : 0.5));
      }
      r.seg(8, -10, 10, -8.6, 0.7, dim(0.5));
      r.disc(10.6, -7.6 + Math.sin(t * 1.3) * 0.2, 1.0, lit(T.HOT, 0.8));
      break;
    case "headband":
      r.seg(-8, -5, 8, -5, 0.8, dim(1, T.HOT));
      r.seg(9, -5, 11.5, -3 + Math.sin(t * 6) * 0.6, 0.6, dim(0.8, T.HOT));
      break;
    case "headphones":
      r.arc(0, 0, 11, Math.PI + 0.35, 2 * Math.PI - 0.35, 0.8, dim(0.72));
      for (const side of [-1, 1]) r.box(side * 10.5, 0, 2, 5, 0.8, dim(0.95, T.HOT));
      break;
  }
  r.xf = saved;
}
