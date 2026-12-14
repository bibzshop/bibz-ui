// The moods: each one's pose, props and animation, plus the look's tic (`trait`).
// Copied from Maestro (packages/ui/src/bot/moods.ts), Leo's own code.

import { BOT_COLS, BOT_HOME_X, BOT_HOME_Y, BOT_ROWS } from "./constants";
import {
  BotGrid,
  bClamp,
  bEase,
  bHash,
  bHop,
  bLerp,
  bMod,
  bRamp,
  bTri,
  bWindow,
  dim,
  ink,
  lit,
  SPRITES,
  T,
  type TintId,
} from "./grid";
import { type BotPose, drawRig, newPose } from "./rig";
import type { BotLook, BotMood, BotWorkMode } from "./types";

/** What composing one frame takes. */
export interface BotFrameInput {
  look: BotLook;
  mood: BotMood;
  work: BotWorkMode;
  /** Global time (breathing, blinking). */
  t: number;
  /** Seconds spent in the mood. */
  local: number;
  seed: number;
  /** Gaze toward the pointer (-1…1); absent: it looks around. */
  gaze: { x: number; y: number } | null;
  hover: boolean;
  /** Seconds since the last click. */
  pokeAge: number | null;
  /** Microphone level 0…1 (listening). */
  level: number;
  /** False: no tic (reduced motion). */
  tic: boolean;
}

type Layer = (r: BotGrid) => void;

export function composeBot(f: BotFrameInput): BotGrid {
  const r = new BotGrid();
  const p = basePose(f);
  const back: Layer[] = [];
  const held: Layer[] = [];
  const front: Layer[] = [];

  switch (f.mood) {
    case "idle":
      neutral(f, p);
      break;
    case "sleeping":
      sleeping(f, p, front);
      break;
    case "working":
      if (f.work === "typing") typing(f, p, back, held);
      else thinking(f, p, front);
      break;
    case "attention":
      attention(f, p, front);
      break;
    case "celebrating":
      celebrating(f, p, front);
      break;
    case "listening":
      listening(f, p, front);
      break;
    case "eating":
      eating(f, p, front);
      break;
    case "error":
      error(f, p, front);
      break;
  }
  hovered(f, p);
  poke(f, p, front);
  const glitching = f.tic ? trait(f, p, back, front) : false;
  if (f.look.body === "float") p.y -= 1.2;

  r.stageSpace();
  if (p.visible > 0.3) {
    const lift = Math.max(0, -p.y - 0.3) + (f.look.body === "float" ? 1.5 : 0);
    r.ellipse(p.x, 12.5, Math.max(3, 7.5 - lift * 0.8), 0.7, dim(Math.max(0.08, 0.26 - lift * 0.04), T.DEEP));
  }
  for (const l of back) {
    r.stageSpace();
    l(r);
  }
  drawRig(
    r,
    p,
    f.t,
    f.look,
    held.length === 0
      ? undefined
      : (rr) => {
          for (const l of held) l(rr);
        },
  );
  for (const l of front) {
    r.stageSpace();
    l(r);
  }
  if (glitching) glitch(r, f.t);
  return r;
}

// --- Animation tic (trait) --------------------------------------------------------------------

/** Applies the look's tic to the pose and adds its layers. Returns true during a glitch. */
function trait(f: BotFrameInput, p: BotPose, back: Layer[], front: Layer[]): boolean {
  const t = f.t;
  const calm = f.mood !== "sleeping";
  switch (f.look.trait) {
    case "none":
      break;
    case "bounce": {
      const k = bMod(t + (f.seed % 3), 3.4);
      if (calm && k < 0.7) {
        p.y -= bHop(bMod(k, 0.35) / 0.35) * (k < 0.35 ? 1.6 : 0.8);
        if (bMod(k, 0.35) < 0.05) p.squash = 0.92;
      }
      break;
    }
    case "float":
      p.y += -0.8 + Math.sin(t * 1.3) * 0.7;
      break;
    case "wobble":
      p.tilt += Math.sin(t * 2.2) * 0.05;
      break;
    case "glitch":
      return bMod(t + (f.seed % 5), 2.9) < 0.2;
    case "sparkle":
      front.push((r) => {
        for (let i = 0; i < 5; i++) {
          const period = 1.6 + bHash(i * 9) * 1.2;
          const n = Math.trunc((t + bHash(i) * 5) / period);
          const k = bMod(t + bHash(i) * 5, period) / period;
          if (!(k < 0.5)) continue;
          const a = bHash(n * 13 + i) * 2 * Math.PI;
          const rad = 11 + bHash(n * 7 + i) * 6;
          const x = Math.cos(a) * rad * 1.3;
          const y = Math.sin(a) * rad * 0.55 - 2;
          const level = bHop(k / 0.5);
          r.dot(x, y, ink({ level, tint: T.HOT, halo: 1.2, haloLevel: 0.4 * level }));
          if (level > 0.6) {
            for (const [dx, dy] of [
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1],
            ] as const) {
              r.dot(x + dx, y + dy, ink({ level: level * 0.55, tint: T.HOT, additive: true }));
            }
          }
        }
      });
      break;
    case "orbit": {
      const a = t * 1.7;
      const x = Math.cos(a) * 13.5 + p.x;
      const y = Math.sin(a) * 3.2 - 1.5 + p.y;
      const behind = Math.sin(a) < 0;
      const px = p.x;
      const py = p.y;
      const layer: Layer = (r) => {
        for (let k = 1; k <= 4; k++) {
          const b = a - k * 0.16;
          r.dot(
            Math.cos(b) * 13.5 + px,
            Math.sin(b) * 3.2 - 1.5 + py,
            ink({ level: (0.4 - k * 0.08) * (behind ? 0.6 : 1), tint: T.HOT, additive: true }),
          );
        }
        r.disc(x, y, 0.8, behind ? dim(0.45) : lit(T.HOT, 1.2));
      };
      if (behind) back.push(layer);
      else front.push(layer);
      break;
    }
    case "aura": {
      const bx = p.x;
      const by = p.y;
      back.push((r) => {
        const cx = BOT_HOME_X + bx;
        const cy = BOT_HOME_Y + by;
        r.field(0, 0, BOT_COLS - 1, BOT_ROWS - 1, T.HOT, true, (i, j) => {
          const dx = (i - cx) / 1.35;
          const dy = j - cy + 1;
          const d = Math.hypot(dx, dy);
          const ring = 1 - Math.abs(d - 11.5 - Math.sin(t * 1.8) * 0.8) / 3;
          if (!(ring > 0)) return null;
          return ring * (0.22 + 0.12 * Math.sin(t * 3 - d * 0.8));
        });
      });
      break;
    }
  }
  return false;
}

/** Glitch: shifted rows, a few cold dots. */
function glitch(r: BotGrid, t: number): void {
  const n = Math.trunc(t * 40);
  const cols = BOT_COLS;
  for (let band = 0; band < 3; band++) {
    const j0 = Math.trunc(bHash(n + band * 31) * (BOT_ROWS - 3));
    const shift = Math.trunc((bHash(n + band * 17) * 2 - 1) * 3);
    if (shift === 0) continue;
    for (let j = j0; j < Math.min(BOT_ROWS, j0 + 2); j++) {
      const row = r.level.slice(j * cols, (j + 1) * cols);
      const tints = r.tint.slice(j * cols, (j + 1) * cols);
      for (let i = 0; i < cols; i++) {
        const src = i - shift;
        const k = j * cols + i;
        if (src >= 0 && src < cols) {
          r.level[k] = row[src] ?? 0;
          r.tint[k] = tints[src] ?? 0;
        } else r.level[k] = 0;
      }
    }
  }
  for (let k = 0; k < 10; k++) {
    const i = Math.trunc(bHash(n * 3 + k) * cols);
    const j = Math.trunc(bHash(n * 5 + k) * BOT_ROWS);
    const idx = j * cols + i;
    if ((r.level[idx] ?? 0) > 0.3) r.tint[idx] = k % 2 === 0 ? T.WATER : T.RED;
  }
}

// --- Base: breathing, blinking, gaze --------------------------------------------------------

function basePose(f: BotFrameInput): BotPose {
  const p = newPose();
  const t = f.t;
  p.y = Math.sin(t * 1.7) * 0.28;
  p.antenna = 0.62 + 0.3 * Math.sin(t * 2.3);
  p.eyeOpen = blink(t);
  p.look = f.gaze ?? wander(t);
  p.lHand.y += Math.sin(t * 1.7 + 0.8) * 0.18;
  p.rHand.y += Math.sin(t * 1.7 + 1.1) * 0.18;
  return p;
}

/** Blinks at irregular intervals, sometimes double. */
export function blink(t: number): number {
  const period = 3.4;
  const n = Math.floor(t / period);
  let best = 1;
  for (const k of [n - 1, n]) {
    const start = k * period + bHash(k) * 1.9;
    for (const off of bHash(k + 77) > 0.78 ? [0, 0.3] : [0]) {
      const dt = t - start - off;
      if (dt > 0 && dt < 0.17) best = Math.min(best, Math.max(0.06, 1 - bHop(dt / 0.17)));
    }
  }
  return best;
}

/** Wandering gaze: small saccades toward random points. */
export function wander(t: number): { x: number; y: number } {
  const period = 2.7;
  const n = Math.floor(t / period);
  const k = bRamp(bMod(t, period), 0, 0.22);
  const target = (i: number): [number, number] => [(bHash(i) * 2 - 1) * 0.85, (bHash(i + 31) * 2 - 1) * 0.55];
  const a = target(n - 1);
  const b = target(n);
  return { x: bLerp(a[0], b[0], k), y: bLerp(a[1], b[1], k) };
}

// --- Moods ------------------------------------------------------------------------------------

function neutral(f: BotFrameInput, p: BotPose): void {
  const L = f.local;
  const t = f.t;
  p.tilt = Math.sin(t * 0.5) * 0.03;
  // A small hop now and then
  const hop = bMod(L + (f.seed % 5), 12.5);
  if (hop < 0.5) p.y -= bHop(hop / 0.5) * 2.2;
  else if (hop < 0.68) p.squash = 0.93;
  // A rare yawn
  const y = bMod(L + 14 + (f.seed % 7), 26);
  if (y < 2.6) {
    const k = bWindow(y, 0, 2.6, 0.7);
    p.mouth = "open";
    p.mouthW = 1.5;
    p.mouthOpen = k;
    p.eyes = k > 0.6 ? "closed" : "normal";
    p.eyeOpen = 1 - 0.7 * k;
    p.squash = 1 + 0.04 * k;
    p.lHand = { x: bLerp(-6.4, -11, k), y: bLerp(10.4, 3.5, k) };
    p.rHand = { x: bLerp(6.4, 11, k), y: bLerp(10.4, 3.5, k) };
    p.look = { x: 0, y: -0.4 * k };
  }
  if (f.hover) {
    p.mouth = "smile";
    p.blush = true;
  }
}

function sleeping(f: BotFrameInput, p: BotPose, front: Layer[]): void {
  const L = f.local;
  const t = f.t;
  p.eyes = "closed";
  p.mouth = "o";
  p.mouthOpen = 0.25 + 0.25 * Math.sin(t * 0.9);
  p.y = 0.6 + Math.sin(t * 0.9) * 0.45;
  p.tilt = 0.07;
  p.antenna = 0.1 + 0.08 * Math.sin(t * 0.9);
  p.hat = "nightcap";
  p.screenGlow = 0.35;
  p.look = { x: 0, y: 0.5 };
  p.lHand = { x: -5.8, y: 10.9 };
  p.rHand = { x: 5.8, y: 10.9 };
  front.push((r) => {
    for (let j = 0; j < 3; j++) {
      const ph = bMod(L * 0.32 + j / 3, 1);
      const x = 9.5 + ph * 8 + Math.sin(ph * 6) * 0.8;
      const y = -5 - ph * 7;
      r.text(j === 1 ? "Z" : "z", x, y, ink({ level: 0.25 + 0.75 * Math.sin(ph * Math.PI), tint: T.HOT }));
    }
  });
}

function thinking(f: BotFrameInput, p: BotPose, front: Layer[]): void {
  const L = f.local;
  const t = f.t;
  p.look = { x: Math.sin(t * 0.7) * 0.55, y: -1 };
  p.mouth = "line";
  p.mouthW = 1.4;
  p.tilt = -0.05 + Math.sin(t * 0.8) * 0.02;
  p.rHand = { x: 2.6, y: 7.4 + Math.sin(t * 5) * 0.2 }; // finger on the chin
  p.antenna = 0.5 + 0.5 * Math.sin(t * 3);
  front.push((r) => {
    r.disc(8.6, -7.0, 0.55, dim(0.7, T.HOT));
    r.disc(10.6, -9.0, 0.85, dim(0.8, T.HOT));
    r.box(16.5, -9.2, 11, 6.4, 3, dim(0.16));
    r.frame(16.5, -9.2, 11, 6.4, 3, 0.8, dim(0.75, T.HOT));
    if (Math.trunc(L / 4) % 2 === 0) {
      const n = Math.trunc(L * 2.6) % 4;
      for (let k = 0; k < 3; k++) r.disc(14 + k * 2.5, -9.2, 0.6, k < n ? lit(T.HOT, 0.8) : dim(0.3));
    } else {
      // Spinning gear
      const a = t * 2.2;
      r.ring(16.5, -9.2, 1.4, 0.9, lit(T.HOT, 0.6));
      for (let k = 0; k < 6; k++) {
        const ang = a + (k * Math.PI) / 3;
        r.dot(16.5 + Math.cos(ang) * 2.5, -9.2 + Math.sin(ang) * 2.5, lit(T.HOT));
      }
    }
  });
}

function typing(f: BotFrameInput, p: BotPose, back: Layer[], held: Layer[]): void {
  const L = f.local;
  const t = f.t;
  p.eyes = "focus";
  p.look = { x: (bTri(t * 0.9) * 2 - 1) * 0.7, y: 0.7 };
  p.mouth = "line";
  p.mouthW = 1.2;
  p.antenna = Math.sin(t * 14) > 0 ? 1 : 0.2;
  p.lHand = { x: -3.6 + Math.sin(t * 13) * 0.6, y: 9.9 - Math.max(0, Math.sin(t * 17)) * 0.7 };
  p.rHand = {
    x: 3.6 + Math.sin(t * 11 + 1) * 0.6,
    y: 9.9 - Math.max(0, Math.sin(t * 19 + 2)) * 0.7,
  };
  held.push((r) => {
    r.box(0, 11.2, 15, 2.4, 0.8, dim(0.28));
    r.frame(0, 11.2, 15, 2.4, 0.8, 0.6, dim(0.6));
    const hit = Math.trunc(t * 9);
    for (let i = -6; i <= 6; i += 2) {
      const on = Math.trunc(bHash(hit + i * 7) * 4) === 0;
      r.dot(i, 11.2, on ? lit(T.HOT, 0.8) : dim(0.45));
    }
  });
  // A small terminal filling up beside it
  back.push((r) => {
    r.box(-16.5, -2.5, 10.5, 10, 1.2, dim(0));
    r.frame(-16.5, -2.5, 10.5, 10, 1.2, 0.7, dim(0.55));
    const speed = 1.3;
    const cur = Math.trunc(L * speed);
    const prog = bMod(L * speed, 1);
    for (let row = 0; row < 4; row++) {
      const n = cur - 3 + row;
      if (n < 0) continue;
      const y = -5.5 + row * 2;
      r.dot(-20, y, dim(0.9, T.HOT));
      const len = 2 + Math.trunc(bHash(n) * 5);
      const shown = row === 3 ? Math.trunc(len * prog) : len;
      for (let i = 0; i < shown; i++) r.dot(-18.5 + i, y, dim(0.62));
      if (row === 3 && bMod(t, 0.5) < 0.3) r.dot(-18.5 + shown, y, lit(T.HOT, 0));
    }
  });
}

function attention(f: BotFrameInput, p: BotPose, front: Layer[]): void {
  const L = f.local;
  const t = f.t;
  p.eyes = "wide";
  p.mouth = "o";
  p.mouthOpen = 0.35;
  const b = Math.abs(Math.sin((L * Math.PI) / 0.9));
  p.y -= b * 1.5;
  if (b < 0.15) p.squash = 0.95;
  p.rHand = { x: 9.5 + Math.sin(t * 11) * 1.0, y: -3 + Math.cos(t * 11) * 0.5 }; // waving
  p.antenna = bMod(t, 0.5) < 0.25 ? 1 : 0.4;
  const bx = p.x;
  const by = p.y;
  front.push((r) => {
    if (bMod(t, 0.6) < 0.42) {
      r.box(bx + 15, by - 9.6, 1.8, 4.6, 0.4, lit(T.EMBER, 1.4));
      r.box(bx + 15, by - 5.4, 1.8, 1.6, 0.4, lit(T.EMBER, 1.4));
    }
    const ph = bMod(t * 1.6, 1);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + 0.4;
      const rr = 4 + ph * 2.5;
      r.dot(bx + 15 + Math.cos(a) * rr, by - 8 + Math.sin(a) * rr, ink({ level: 0.6 * (1 - ph), additive: true }));
    }
  });
}

function celebrating(f: BotFrameInput, p: BotPose, front: Layer[]): void {
  const L = f.local;
  const t = f.t;
  const seed = f.seed;
  const k = bMod(L, 0.95) / 0.95;
  p.y -= bHop(k) * 3.2;
  if (k < 0.07 || k > 0.95) p.squash = 0.9;
  p.eyes = "happy";
  p.mouth = "smile";
  p.mouthW = 2.4;
  p.blush = true;
  p.lHand = { x: -9, y: -1.5 + Math.sin(t * 12) * 0.7 };
  p.rHand = { x: 9, y: -1.5 + Math.sin(t * 12 + 2) * 0.7 };
  p.antenna = 1;
  front.push((r) => {
    const tints: TintId[] = [T.EMBER, T.HOT, T.AMBER, T.LEAF, T.WATER, T.HOT];
    for (let i = 0; i < 30; i++) {
      const delay = bHash(seed + i * 3) * 0.9;
      const lt = L - delay;
      if (!(lt > 0)) continue;
      const speed = 8 + bHash(i * 11 + seed) * 7;
      const y = -14 + bHash(i * 5) * 3 + lt * speed;
      if (!(y < 13)) continue;
      const x = (bHash(i * 7 + seed) * 2 - 1) * 22 + Math.sin(lt * 4 + i) * 1.3;
      r.dot(x, y, lit(tints[i % tints.length], 0));
    }
    for (let q = 0; q < 4; q++) {
      const n = Math.trunc(L * 3) + q * 17;
      const x = (bHash(n) * 2 - 1) * 18;
      const y = -10 + bHash(n + 3) * 10;
      if (Math.abs(x) > 10) r.text("+", x, y, lit(T.HOT, 1));
    }
  });
}

function listening(f: BotFrameInput, p: BotPose, front: Layer[]): void {
  const t = f.t;
  const lv = bClamp(f.level * 1.5);
  p.ears = 1.4 + lv * 0.45;
  p.mouth = "wave";
  p.wave = 0.2 + lv * 0.9;
  p.mouthOpen = t * 0.8;
  p.eyeScale = 1.06;
  p.antenna = 0.4 + 0.6 * lv;
  if (f.gaze === null) p.look = { x: 0, y: -0.1 };
  const bx = p.x;
  const by = p.y;
  front.push((r) => {
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const ph = bMod(t * (0.9 + lv * 0.8) + k / 3, 1);
        const rad = 12 + ph * 8.5;
        const c = side > 0 ? 0 : Math.PI;
        const span = 0.42 + 0.1 * lv;
        const level = (1 - ph) * (0.35 + 0.65 * lv);
        r.arc(bx, by + 0.4, rad, c - span, c + span, 0.8, ink({ level, tint: T.HOT, additive: true }));
      }
    }
  });
}

function eating(f: BotFrameInput, p: BotPose, front: Layer[]): void {
  const L = f.local;
  const bx = p.x;
  const by = p.y;
  if (L < 0.45) {
    const e = bEase(L / 0.42);
    p.eyes = "wide";
    p.eyeScale = 0.9;
    p.look = { x: 1 - e, y: 0.4 * e };
    p.mouth = "open";
    p.mouthW = 2.8;
    p.mouthOpen = bRamp(L, 0, 0.3);
    front.push((r) => {
      if (e < 0.97) r.sprite(SPRITES.file, bx + bLerp(17, 0, e), by + bLerp(-5, 3, e), lit(T.HOT, 0.8));
    });
  } else if (L < 1.2) {
    const c = (L - 0.45) / 0.25; // 3 bites
    const chew = Math.abs(Math.sin(c * Math.PI));
    p.eyes = "squint";
    p.mouth = "open";
    p.mouthW = 2.2;
    p.mouthOpen = 0.1 + 0.5 * chew;
    p.y += chew * 0.4;
    p.squash = 1 - chew * 0.03;
    front.push((r) => {
      for (let i = 0; i < 3; i++) {
        const ph = bMod(c + i * 0.33, 1);
        r.dot(
          bx + (bHash(i + Math.trunc(c)) * 2 - 1) * 3,
          by + 5 + ph * 6,
          ink({ level: 0.7 * (1 - ph), tint: T.HOT, additive: true }),
        );
      }
    });
  } else {
    p.eyes = "happy";
    p.mouth = "smile";
    p.mouthW = 2.4;
    p.blush = true;
  }
}

function error(f: BotFrameInput, p: BotPose, front: Layer[]): void {
  const L = f.local;
  const t = f.t;
  p.eyes = "cross";
  p.mouth = "zigzag";
  const sc = bMod(L, 1.7);
  if (sc < 0.7) {
    const k = 1 - sc / 0.7;
    p.x = Math.sin(sc * 38) * 1.0 * k;
    p.tilt = Math.sin(sc * 38) * 0.05 * k;
  }
  p.antenna = bHash(Math.trunc(t * 14)) > 0.5 ? 1 : 0.05;
  p.screenGlow = bHash(Math.trunc(t * 10) + 5) > 0.7 ? 2.2 : 0.3;
  const bx = p.x;
  const by = p.y;
  front.push((r) => {
    // Sparks around the antenna and ears
    const spots: [number, number][] = [
      [0, -9.6],
      [-10.4, 0],
      [10.4, 0],
    ];
    for (let k = 0; k < 8; k++) {
      const n = Math.trunc(t * 13) + k * 13;
      if (!(bHash(n) > 0.4)) continue;
      const s = spots[k % spots.length] as [number, number];
      const x = bx + s[0] + (bHash(n + 1) * 2 - 1) * 3.2;
      const y = by + s[1] + (bHash(n + 2) * 2 - 1) * 2.6;
      r.dot(x, y, lit(k % 2 === 0 ? T.HOT : T.AMBER, 1.2));
    }
    // Rising smoke
    for (let k = 0; k < 4; k++) {
      const ph = bMod(L * 0.45 + k * 0.25, 1);
      const x = bx + 2.5 + Math.sin(ph * 5 + k) * 1.6 - (k % 2) * 4;
      r.disc(x, by - 8 - ph * 6, 1 + ph * 1.6, ink({ level: 0.42 * (1 - ph), tint: T.SMOKE, additive: true }));
    }
  });
}

/** Hover: it looks at you and smiles, whatever it does (unless sleeping, eating or broken). */
function hovered(f: BotFrameInput, p: BotPose): void {
  if (!f.hover || !f.gaze || ["sleeping", "eating", "error"].includes(f.mood) || !(p.visible > 0.5)) return;
  p.look = f.gaze;
  if (p.eyes === "focus" || p.eyes === "squint") p.eyes = "normal";
  if (p.mouth === "line" || p.mouth === "frown" || p.mouth === "zigzag") {
    p.mouth = "smile";
    p.mouthW = 2;
  }
}

/** Click: wiggle, laughing eyes, a small heart. */
function poke(f: BotFrameInput, p: BotPose, front: Layer[]): void {
  const a = f.pokeAge;
  if (a === null || !(a < 1.2) || f.mood === "error") return;
  p.tilt += Math.sin(a * 24) * 0.17 * Math.exp(-a * 3.5);
  p.squash *= 1 - 0.05 * Math.exp(-a * 6);
  if (f.mood !== "sleeping" && f.mood !== "eating") {
    p.eyes = "happy";
    p.mouth = "smile";
    p.mouthW = 2.2;
    p.blush = true;
  }
  const bx = p.x;
  front.push((r) => {
    r.sprite(SPRITES.heart, bx + 12, -6 - a * 4, ink({ level: 1 - a / 1.2, tint: T.HOT, halo: 0.8 }));
  });
}
