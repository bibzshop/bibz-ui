// The mascot's body in dots: screen head, antenna, ears, torso, arms. Coordinates in cells,
// origin at the head's centre, y down.
// Copied from Maestro (packages/ui/src/bot/rig.ts), Leo's own code.

import { geometry, type Head, type HeadGeometry, halfAt, headSdf, topEdge } from "./anatomy";
import {
  type BotGrid,
  bClamp,
  bHash,
  bLerp,
  bMod,
  bTri,
  CLEAR,
  dim,
  type Ink,
  ink,
  lit,
  SPRITES,
  sdEllipse,
  T,
} from "./grid";
import {
  drawArm,
  drawBack,
  drawBotKindBack,
  drawBotKindFront,
  drawItem,
  drawKindHead,
  drawKindScreen,
  drawKindTrail,
  drawLegs,
  drawPattern,
  drawPlate,
  legLift,
} from "./rig-parts";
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
  /** -1…1: lifts the left foot, then the right one. */
  step: number;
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
    step: 0,
  };
}

const PIVOT_Y = 11.5;

/** Applies the pose's space (after `stageSpace`). `lift`: how far its legs raise the body. */
function enter(r: BotGrid, p: BotPose, lift: number): void {
  r.stageSpace();
  r.xf.ox += p.x;
  r.xf.oy += p.y - lift;
  r.xf.px = 0;
  r.xf.py = PIVOT_Y + lift;
  r.xf.sy = p.squash;
  r.xf.sx = 2 - p.squash;
  r.xf.angle = p.tilt;
  r.fade = p.visible;
}

/** Draws the body. `held`: held props, drawn before the hands. */
export function drawRig(r: BotGrid, p: BotPose, t: number, look: BotLook, held?: (r: BotGrid) => void): void {
  if (!(p.visible > 0.01)) return;
  const lift = legLift(look);
  enter(r, p, lift);
  const g = geometry(look.head);

  drawBack(r, look, g, t);
  drawBotKindBack(r, look, g, t);
  antenna(r, p, look, g, t, lift);
  ears(r, p, look, g, lift);

  // Neck, torso and light (or thruster when floating)
  if (look.body === "float") {
    if (look.legs !== "none") drawNeckStub(r, g);
    else if (look.kind === "robot" || look.kind === "humanoid") thruster(r, g, t);
    else drawKindTrail(r, look, g, t);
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
  drawLegs(r, look, g, t, p.step);
  neck(r, look, g, t);

  // Head: outline, dark frame, highlight, black screen
  head(r, look, g);
  drawKindScreen(r, look, g, t);
  drawPattern(r, look, g, t);
  if (p.screenGlow > 0) screen(r, p, t, look.head);
  drawPlate(r, look, g, -0.5 + g.faceDY + p.look.y * 0.6, t);

  face(r, p, look, g, t);
  faceGear(r, p, look, g, t);
  drawKindHead(r, look, g, p.hat !== "none");
  if (p.hat !== "none") poseHat(r, p, t, g);
  else styleHat(r, look, g, t, lift);

  held?.(r);

  // Arms and hands, and what the right one holds
  if (p.arms) {
    const tip = drawArm(r, look, g, 1, p.rHand, t);
    drawItem(r, look.item, tip.x, tip.y, t);
    if (look.item !== "none" && look.arms !== "none") r.disc(tip.x, tip.y, 0.9, dim(0.9, T.HOT));
    drawArm(r, look, g, -1, p.lHand, t);
  }
  drawBotKindFront(r, look, g, t);
  r.fade = 1;
}

/** A floating bot's thruster. */
function thruster(r: BotGrid, g: HeadGeometry, t: number): void {
  for (let k = 0; k < 3; k++) {
    const fl = bHash(Math.trunc(t * 18) + k * 7);
    r.dot(
      (k - 1) * 0.9,
      g.bottom + 1.4 + (k % 2) * 0.6 + fl * 0.8,
      ink({ level: 0.35 + 0.5 * fl, tint: k === 1 ? T.HOT : T.AMBER, additive: true }),
    );
  }
}

/** The hip of a head that walks on its own legs. */
function drawNeckStub(r: BotGrid, g: HeadGeometry): void {
  r.box(0, g.bottom + 0.5, 6, 1, 0.4, dim(0.62));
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

function antenna(r: BotGrid, p: BotPose, look: BotLook, g: HeadGeometry, t: number, lift: number): void {
  const top = Math.max(g.top, topEdge(look.head, g, 0));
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
    case "propeller": {
      const y = Math.max(-12.4 + lift, top - 3.2);
      const w = 4.6 * Math.cos(t * (6 + 8 * p.antenna));
      r.seg(0, top - 0.8, 0, y, 0.6, dim(0.62));
      r.seg(-w, y - 0.2 * Math.sign(w), w, y + 0.2 * Math.sign(w), 0.9, lit(T.HOT, 0.6));
      r.seg(-w * 0.2, y + 0.8, w * 0.2, y + 0.8, 0.5, dim(0.4));
      r.disc(0, y, 0.6, glow);
      break;
    }
  }
}

function ears(r: BotGrid, p: BotPose, look: BotLook, g: HeadGeometry, lift: number): void {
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
      case "bunny": {
        const x = side * 3.4;
        const y0 = topEdge(look.head, g, x) + 0.4;
        const len = Math.min(5.8 * p.ears, y0 + 12.4 - lift);
        const tx = x + side * (1.2 + grow * 2);
        r.seg(x, y0, tx, y0 - len, 3, dim(0.78));
        r.seg(x, y0 - 0.4, tx, y0 - len + 1.2, 1, dim(0.95, T.HOT));
        break;
      }
      case "bear": {
        const x = side * (g.halfWidth - 2.6);
        const y = topEdge(look.head, g, x) - 0.4;
        r.disc(x, y, 2.3 * p.ears, dim(0.68));
        r.disc(x, y, 0.9, dim(0.95, T.HOT));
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
    case "collar":
      for (const side of [-1, 1]) {
        r.seg(side * 0.5, y + 0.2, side * 3.4, y - 0.8, 0.9, dim(0.95, T.HOT));
        r.seg(side * 3.4, y - 0.8, side * 2.6, y + 1.4, 0.9, dim(0.95, T.HOT));
        r.seg(side * 2.6, y + 1.4, side * 0.5, y + 0.2, 0.9, dim(0.95, T.HOT));
      }
      break;
    case "badge": {
      const gold = ink({ level: 1, tint: T.AMBER, halo: 0.9, haloLevel: 0.3 });
      r.sprite([".#.", "###", "###", ".#."], -2.4, y + 2, gold);
      if (bMod(t, 2.6) < 0.3) r.dot(-2.4, y + 1.6, lit(T.HOT, 0));
      break;
    }
    case "necklace":
      for (let k = -3; k <= 3; k++) r.dot(k * 1.1, y + 1.5 - (k * k) / 6, dim(0.95, k % 2 === 0 ? T.HOT : T.AMBER));
      r.disc(0, y + 2.6, 0.9, lit(T.WATER, 0.9));
      break;
    case "cape":
      r.seg(-3.4, y, 3.4, y, 1, dim(0.95, T.HOT));
      r.disc(0, y + 0.2, 0.7, lit(T.AMBER, 0.6));
      break;
  }
}

// --- Headwear and face props ------------------------------------------------------------------

function styleHat(r: BotGrid, look: BotLook, g: HeadGeometry, t: number, lift: number): void {
  const h = look.hat;
  const top = g.top;
  /** The highest row a hat may reach. */
  const sky = -12.6 + lift;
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
      const h2 = Math.min(6, top - 0.3 - sky);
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
      r.disc(Math.sin(t * 2) * 0.3, Math.max(sky + 0.2, top - 3.8), 1.3, lit(T.HOT, 0.6));
      break;
    case "halo": {
      const cy = Math.max(sky + 0.5, top - 5.2) + Math.sin(t * 1.5) * 0.3;
      const o = ink({ level: 1, tint: T.AMBER, halo: 1.3, haloLevel: 0.32 });
      r.shape(-5.5, cy - 2, 5.5, cy + 2, o, (x, y) => Math.abs(sdEllipse(x, y - cy, 4.3, 1.0)) - 0.35);
      break;
    }
    case "wizard": {
      const tipX = 3.6 + Math.sin(t * 1.2) * 0.3;
      const tipY = Math.max(sky, top - 6.6);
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
      const h2 = Math.min(6.4, top - sky - 0.2);
      for (let j = 0; j < 6; j++) {
        const k = j / 6;
        const y = bLerp(top - 0.3, top - h2 + 0.4, k);
        const hw = bLerp(3.6, 0.4, k);
        r.seg(-hw - 0.6, y, hw - 0.6, y, 0.9, j % 2 === 0 ? dim(0.9, T.HOT) : dim(0.4));
      }
      r.disc(-0.6, top - h2 - 0.4, 1.0, lit(T.AMBER, 0.7));
      break;
    }
    case "cowboy": {
      const h2 = Math.min(4.2, top - sky - 0.4);
      r.box(0, top - 0.4 - h2 / 2, 9, h2, 1.6, felt);
      r.frame(0, top - 0.4 - h2 / 2, 9, h2, 1.6, 0.7, dim(0.78));
      r.dot(0, top - 0.4 - h2, CLEAR);
      r.seg(-4, top - 1.5, 4, top - 1.5, 0.9, rim);
      r.seg(-9.6, top - 0.2, 9.6, top - 0.2, 1.1, dim(0.9));
      for (const side of [-1, 1]) r.seg(side * 9.6, top - 0.2, side * 11.6, top - 1.8, 1, dim(0.9));
      break;
    }
    case "chef": {
      const y = Math.max(sky + 2.4, top - 4.4);
      for (const [dx, dy, rad] of [
        [-3.4, 0.6, 2.2],
        [3.4, 0.6, 2.2],
        [0, 0, 2.6],
      ] as const) {
        r.disc(dx, y + dy, rad, dim(0.3));
        r.ring(dx, y + dy, rad, 0.7, dim(0.9, T.HOT));
      }
      r.box(0, top - 1.1, 9.4, 2.4, 0.5, dim(0.3));
      r.frame(0, top - 1.1, 9.4, 2.4, 0.5, 0.7, dim(0.9, T.HOT));
      for (let k = -3; k <= 3; k += 2) r.dot(k, top - 1.1, dim(0.6));
      break;
    }
    case "headphones":
      r.shape(-g.halfWidth - 3, g.top - 3, g.halfWidth + 3, 1, dim(0.78), (x, y) =>
        Math.max(Math.abs(headSdf(look.head, x, y) - 1.5) - 0.45, y + 0.4),
      );
      for (const side of [-1, 1]) {
        const x = side * (halfAt(look.head, g, 0.6) + 1.3);
        r.box(x, 0.6, 2.4, 5.2, 0.9, dim(0.95, T.HOT));
        r.dot(x, 0.6 + Math.sin(t * 6 + side) * 1.2, dim(0.3, T.DEEP));
      }
      break;
    case "horns":
      for (const side of [-1, 1]) {
        const x = side * (g.halfWidth - 3.6);
        const y = topEdge(look.head, g, x) + 0.3;
        r.seg(x, y, x + side * 2.4, y - 2, 1.6, dim(0.95, T.HOT));
        r.seg(x + side * 2.4, y - 2, x + side * 1.8, Math.max(sky, y - 4.6), 1, dim(0.95, T.HOT));
      }
      break;
    case "beret":
      r.ellipse(-1.4, top - 1.3, 8, 2.1, felt);
      r.shape(
        -10,
        top - 4,
        8,
        top + 1,
        dim(0.85),
        (x, y) => Math.abs(sdEllipse(x + 1.4, y - top + 1.3, 8, 2.1)) - 0.35,
      );
      r.seg(-6.4, top + 0.2, 6.2, top + 0.2, 0.9, rim);
      r.seg(-1.4, top - 3.4, -0.6, top - 4.6, 0.7, rim);
      break;
    case "bow": {
      const x = g.halfWidth * 0.45;
      const y = topEdge(look.head, g, x) - 1.2;
      for (const side of [-1, 1]) {
        r.seg(x, y, x + side * 3.2, y - 1.8, 0.9, rim);
        r.seg(x + side * 3.2, y - 1.8, x + side * 3.2, y + 1.6, 0.9, rim);
        r.seg(x + side * 3.2, y + 1.6, x, y, 0.9, rim);
        r.dot(x + side * 2, y, dim(0.6, T.HOT));
      }
      r.disc(x, y, 0.9, lit(T.AMBER, 0.5));
      break;
    }
    case "flower": {
      const x = g.halfWidth * 0.4;
      const y0 = topEdge(look.head, g, x);
      const sway = Math.sin(t * 1.4) * 0.4;
      const y = Math.max(sky + 2.4, y0 - 3.4);
      r.seg(x, y0, x + sway, y, 0.6, dim(0.85, T.LEAF));
      r.seg(x, y0 - 0.8, x - 2, y0 - 1.6, 1, dim(0.85, T.LEAF));
      for (let k = 0; k < 5; k++) {
        const a = (k * 2 * Math.PI) / 5 + t * 0.5;
        r.disc(x + sway + Math.cos(a) * 1.8, y + Math.sin(a) * 1.8, 1, rim);
      }
      r.disc(x + sway, y, 0.9, lit(T.AMBER, 0.5));
      break;
    }
    case "mohawk":
      for (let k = -4; k <= 4; k++) {
        const x = k * 1.2;
        const y0 = topEdge(look.head, g, x);
        const tip = Math.max(sky, y0 - 4.8 + Math.abs(k) * 0.7);
        r.seg(x, y0, x + 0.5, tip, 1.1, k % 2 === 0 ? lit(T.HOT, 0.5) : dim(0.7, T.HOT));
      }
      break;
    case "helmet":
      r.shape(-g.halfWidth - 3, g.top - 3, g.halfWidth + 3, 0, felt, (x, y) => {
        const d = headSdf(look.head, x, y);
        return Math.max(d - 1.9, -d - 0.3, y + 1.6);
      });
      r.shape(-g.halfWidth - 3, g.top - 3, g.halfWidth + 3, 0, dim(0.9), (x, y) =>
        Math.max(Math.abs(headSdf(look.head, x, y) - 1.9) - 0.35, y + 1.6),
      );
      for (const side of [-1, 1]) {
        const x = side * (halfAt(look.head, g, -1.6) + 1);
        r.seg(x - side * 1.4, -1.4, x + side * 1.2, -1.4, 1, rim);
      }
      r.seg(0, top - 2.2, 0, top - 0.2, 1.4, rim);
      r.seg(-2.4, Math.max(sky, top - 3), 2.4, Math.max(sky, top - 3), 0.9, lit(T.AMBER, 0.4));
      break;
    case "hood": {
      const cloth = (x: number, y: number) => {
        const d = headSdf(look.head, x, y);
        return Math.max(d - 2.1, -d - 0.3, y - g.bottom + 1.5);
      };
      r.shape(-g.halfWidth - 3, g.top - 3, g.halfWidth + 3, g.bottom, dim(0.5, T.HOT), cloth);
      r.shape(-g.halfWidth - 3, g.top - 3, g.halfWidth + 3, g.bottom, dim(0.92, T.HOT), (x, y) =>
        Math.max(Math.abs(headSdf(look.head, x, y) - 2.1) - 0.35, y - g.bottom + 1.5),
      );
      const tip = Math.max(sky, top - 4);
      r.seg(-0.6, top - 1.8, 2, tip, 1.3, dim(0.92, T.HOT));
      for (const side of [-1, 1]) r.seg(side * 2.2, g.bottom + 0.4, side * 2.2, g.bottom + 2.4, 0.6, dim(0.9, T.HOT));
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
    case "eyepatch": {
      const cx = (sides.length === 1 ? 0 : g.eyeDX) + lx;
      const hw = halfAt(look.head, g, cy - 2);
      r.seg(-hw + 1, cy - 3.2, hw - 1, cy - 1.4, 0.6, dim(0.7, T.HOT));
      r.box(cx, cy + 0.2, 5, 4.4, 1.6, CLEAR);
      r.box(cx, cy + 0.2, 4.6, 4, 1.6, rim);
      r.dot(cx - 0.8, cy - 0.6, dim(0.5, T.DEEP));
      break;
    }
    case "blush":
      for (const side of [-1, 1]) {
        const bx = side * (g.eyeDX + 2.4) + lx * 0.5;
        const by = 2.2 + g.faceDY + p.look.y * 0.4;
        r.ellipse(bx, by, 1.7, 1, ink({ level: 0.4, tint: T.RED, additive: true }));
        r.seg(bx - 0.6, by, bx + 0.6, by, 0.6, ink({ level: 0.8, tint: T.RED, additive: true }));
      }
      break;
    case "freckles":
      for (const side of [-1, 1]) {
        const bx = side * (g.eyeDX + 2) + lx * 0.5;
        const by = 2 + g.faceDY + p.look.y * 0.4;
        for (const [dx, dy] of [
          [-1, 0],
          [0, 1],
          [1, 0],
        ] as const) {
          r.dot(bx + dx, by + dy, dim(0.8, T.AMBER));
        }
      }
      break;
    case "bandaid": {
      const bx = -(g.eyeDX + 1.6) + lx * 0.4;
      const by = 2.8 + g.faceDY;
      r.seg(bx - 1.5, by - 0.9, bx + 1.5, by + 0.9, 1.5, dim(0.95, T.HOT));
      r.dot(bx, by, CLEAR);
      r.seg(bx - 1.1, by + 1, bx + 1.1, by - 1, 0.5, dim(0.5, T.HOT));
      break;
    }
    case "goggles": {
      const hw = halfAt(look.head, g, cy);
      for (const side of [-1, 1]) r.seg(side * (g.eyeDX + 2.6), cy, side * (hw - 1), cy, 1.2, dim(0.6));
      for (const side of sides) {
        const cx = side * g.eyeDX + lx;
        r.ring(cx, cy, 3.1, 1.1, lit(T.HOT, 0.4));
        r.dot(cx - 1.6, cy - 1.6, dim(0.7, T.WATER));
      }
      if (sides.length === 2) r.seg(-g.eyeDX + 3 + lx, cy, g.eyeDX - 3 + lx, cy, 1, rim);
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
          styledEye(r, look.eyes, p.eyes, cx, cy, sc * k, open, eye, p.look, side, t);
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
        default:
          styledMouth(r, look.mouth, mx, my, p.mouthW, mouth);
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
  side: number,
  t: number,
): void {
  const shut = open < 0.45;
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
    case "tall":
      r.ellipse(cx, cy, (e === "wide" ? 1.5 : 1.1) * s, Math.max(0.55, (e === "focus" ? 1.6 : 3) * s * open), eye);
      break;
    case "big": {
      const rad = (e === "wide" ? 3 : 2.6) * s;
      r.ellipse(cx, cy, rad, Math.max(0.55, rad * (e === "focus" ? 0.6 : 1) * open), eye);
      if (!shut && e !== "focus") {
        r.disc(cx + look.x * 0.9, cy + look.y * 0.7, 1.0, CLEAR);
        r.dot(cx + look.x * 0.9 - 1, cy + look.y * 0.7 - 1, dim(0.9, T.HOT));
      }
      break;
    }
    case "line":
      if (e === "wide") r.ellipse(cx, cy, 2 * s, 0.9, eye);
      else r.seg(cx - 1.9 * s, cy + (e === "focus" ? 0.5 : 0), cx + 1.9 * s, cy + (e === "focus" ? 0.5 : 0), 0.8, eye);
      break;
    case "happy":
      if (shut) r.seg(cx - 1.6, cy, cx + 1.6, cy, 0.7, eye);
      else r.arc(cx, cy + 1.3 * s, (e === "wide" ? 2.3 : 1.9) * s, Math.PI + 0.4, 2 * Math.PI - 0.4, 0.9, eye);
      break;
    case "x": {
      const d = (e === "wide" ? 1.9 : 1.5) * s * (shut ? 0.3 : 1);
      r.seg(cx - 1.5 * s, cy - d, cx + 1.5 * s, cy + d, 0.8, eye);
      r.seg(cx - 1.5 * s, cy + d, cx + 1.5 * s, cy - d, 0.8, eye);
      break;
    }
    case "heart":
      if (shut) r.seg(cx - 1.6, cy, cx + 1.6, cy, 0.7, eye);
      else r.sprite(e === "wide" ? HEART_BIG : SPRITES.heart, cx, cy, ink({ level: 1, tint: T.RED, halo: 1.2 }));
      break;
    case "star":
      if (shut) r.seg(cx - 1.6, cy, cx + 1.6, cy, 0.7, eye);
      else {
        const tw = 0.5 + 0.5 * Math.sin(t * 3 + side);
        r.sprite(STAR, cx, cy, ink({ level: 1, tint: T.AMBER, halo: 0.8 + tw, haloLevel: 0.35 }));
      }
      break;
    case "angry":
    case "sad": {
      const up = style === "angry" ? 1 : -1;
      r.ellipse(cx, cy + 0.4, 1.8 * s, Math.max(0.55, (e === "focus" ? 1.2 : 2.1) * s * open), eye);
      const ax = cx - side * 2.6;
      const bx = cx + side * 2.6;
      const ay = cy - 1.7 + up * 0.9;
      const by = cy - 1.7 - up * 0.9;
      r.seg(ax, ay - 0.9, bx, by - 0.9, 1.5, CLEAR);
      if (style === "angry") r.seg(ax, ay - 1.2, bx, by - 1.2, 0.7, dim(0.95, T.HOT));
      if (style === "sad" && side >= 0) {
        const k = bMod(t * 0.5, 1);
        r.dot(cx + side * 1.6, cy + 2.6 + k * 2.4, ink({ level: 1 - k * 0.7, tint: T.WATER, additive: true }));
      }
      break;
    }
    case "spiral": {
      if (shut) {
        r.seg(cx - 1.6, cy, cx + 1.6, cy, 0.7, eye);
        break;
      }
      const a = t * 4 * (side < 0 ? -1 : 1);
      r.arc(cx, cy, 2.3 * s, a, a + 4.6, 0.7, eye);
      r.arc(cx, cy, 1 * s, a + Math.PI, a + Math.PI + 4, 0.6, eye);
      break;
    }
    case "dollar":
      if (shut) r.seg(cx - 1.6, cy, cx + 1.6, cy, 0.7, eye);
      else r.sprite(DOLLAR, cx, cy, ink({ level: 1, tint: T.AMBER, halo: 1 }));
      break;
    case "scan": {
      const h = (e === "focus" ? 2.6 : e === "wide" ? 4.8 : 4) * s;
      r.frame(cx, cy, 3.6 * s, h, 0.8, 0.5, dim(0.8));
      const y = cy + (bTri(t * 1.6 + (side > 0 ? 0.3 : 0)) - 0.5) * (h - 1.4);
      r.seg(cx - 1.3 * s, y, cx + 1.3 * s, y, 0.8, eye);
      break;
    }
  }
}

const HEART_BIG = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."] as const;
const STAR = ["..#..", "..#..", "#####", ".###.", ".#.#.", "#...#"] as const;
const DOLLAR = ["..#..", ".###.", "#.#..", ".###.", "..#.#", ".###.", "..#.."] as const;

/** A resting mouth in the chosen style (the moods draw their own). */
function styledMouth(r: BotGrid, style: BotLook["mouth"], mx: number, my: number, w: number, mouth: Ink): void {
  switch (style) {
    case "smile":
      r.arc(mx, my - 1.5, w, 0.5, Math.PI - 0.5, 0.8, mouth);
      break;
    case "small":
      r.seg(mx - 0.7, my, mx + 0.7, my, 0.7, mouth);
      break;
    case "o":
      r.ring(mx, my + 0.2, 1, 0.7, mouth);
      break;
    case "grin":
      r.arc(mx, my - 1.2, 3.1, 0.3, Math.PI - 0.3, 0.8, mouth);
      r.seg(mx - 3, my - 0.4, mx + 3, my - 0.4, 0.7, mouth);
      r.seg(mx - 1.6, my + 0.6, mx + 1.6, my + 0.6, 0.6, dim(0.9, T.HOT));
      break;
    case "teeth":
      r.box(mx, my + 0.2, 6, 2.4, 0.6, lit(T.HOT, 0.6));
      for (const dx of [-2, 0, 2]) r.dot(mx + dx, my + 0.8, CLEAR);
      for (const dx of [-1, 1]) r.dot(mx + dx, my - 0.4, CLEAR);
      break;
    case "cat":
      for (const side of [-1, 1]) r.arc(mx + side * 1.2, my - 0.4, 1.2, 0.15, Math.PI - 0.15, 0.7, mouth);
      r.dot(mx, my - 1.2, dim(0.95, T.HOT));
      break;
    case "zigzag":
      for (let k = -2; k < 2; k++) {
        const up = k % 2 === 0 ? -0.6 : 0.6;
        r.seg(mx + k * 1.2, my + up, mx + (k + 1) * 1.2, my - up, 0.6, mouth);
      }
      break;
    case "tongue":
      r.seg(mx - w * 0.8, my - 0.2, mx + w * 0.8, my - 0.2, 0.7, mouth);
      r.box(mx + 0.6, my + 0.9, 2, 1.8, 0.9, ink({ level: 1, tint: T.RED }));
      break;
    case "mustache":
      for (const side of [-1, 1]) {
        r.seg(mx + side * 0.3, my - 0.6, mx + side * 2.6, my, 1.1, dim(0.95, T.HOT));
        r.seg(mx + side * 2.6, my, mx + side * 3.6, my - 1.1, 0.7, dim(0.95, T.HOT));
      }
      break;
    case "pout":
      r.arc(mx, my + 1.6, 1.6, Math.PI + 0.6, 2 * Math.PI - 0.6, 0.8, mouth);
      r.dot(mx, my + 1.4, dim(0.7, T.HOT));
      break;
    default:
      break;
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
