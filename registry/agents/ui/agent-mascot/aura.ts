// What lives around the mascot: sparks, a satellite, a pulsing glow (the tics' effects), and the
// auras built on them (stars, flames, bubbles, glitch, rings, nebula). Layers in stage space.
import { BOT_COLS, BOT_HOME_X, BOT_HOME_Y, BOT_ROWS } from "./constants";
import { type BotGrid, bHash, bHop, bMod, dim, ink, lit, sdEllipse, T } from "./grid";
import type { BotLook } from "./types";

export type Layer = (r: BotGrid) => void;

/** Sparks that pop around the figure. */
export function sparkles(t: number): Layer {
  return (r) => {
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
  };
}

/** A satellite circling the head at (px, py): behind it half of the time. */
export function orbiter(t: number, px: number, py: number): { layer: Layer; behind: boolean } {
  const a = t * 1.7;
  const x = Math.cos(a) * 13.5 + px;
  const y = Math.sin(a) * 3.2 - 1.5 + py;
  const behind = Math.sin(a) < 0;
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
  return { layer, behind };
}

/** A soft ring of light breathing behind the figure at (bx, by). */
export function pulse(t: number, bx: number, by: number): Layer {
  return (r) => {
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
  };
}

/** Glitch: shifted rows, a few cold dots. */
export function glitch(r: BotGrid, t: number): void {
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

/** Fixed stars around the figure, each on its own twinkle. */
function stars(t: number, seed: number): Layer {
  return (r) => {
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * 2 * Math.PI + bHash(k + seed) * 0.5;
      const x = Math.cos(a) * (15 + bHash(k * 5 + seed) * 5);
      const y = Math.sin(a) * (8.5 + bHash(k * 7) * 2.5) - 1.5;
      const tw = Math.max(0, Math.sin(t * (1.1 + bHash(k * 3) * 1.6) + k * 2.1));
      const tint = k % 3 === 0 ? T.HOT : T.AMBER;
      if (tw > 0.55 && k % 2 === 0) r.text("+", x, y, ink({ level: 1, tint, halo: 1.2, haloLevel: 0.35 * tw }));
      else r.dot(x, y, ink({ level: 0.35 + 0.65 * tw, tint, additive: true }));
    }
  };
}

/** A blaze rising behind the figure, taller on the sides. */
function flames(t: number, bx: number): Layer {
  return (r) => {
    for (let x = -15; x <= 15; x++) {
      const wide = Math.abs(x) / 15;
      const h =
        (3.5 + 6.5 * Math.sin(wide * Math.PI * 0.62) + 2.4 * Math.sin(x * 0.9 + t * 6) + 1.8 * Math.sin(x * 0.37 - t * 3.7)) *
        (1 - wide * wide * 0.75);
      for (let k = 0; k <= h; k++) {
        const q = k / Math.max(h, 1);
        const flick = bHash(x * 13 + k * 7 + Math.trunc(t * 12));
        if (q > 0.6 && flick < q - 0.45) continue;
        r.dot(bx + x, 12.5 - k, ink({ level: 1 - q * 0.6, tint: q < 0.3 ? T.HOT : q < 0.68 ? T.AMBER : T.RED, additive: true }));
      }
    }
  };
}

/** Bubbles rising on both sides, popping near the top. */
function bubbles(t: number, seed: number): Layer {
  return (r) => {
    for (let k = 0; k < 8; k++) {
      const period = 3.2 + bHash(k * 3 + seed) * 2.4;
      const ph = bMod(t / period + bHash(k * 11), 1);
      const side = k % 2 === 0 ? -1 : 1;
      const x = side * (12 + bHash(k * 5 + seed) * 8) + Math.sin(ph * 9 + k) * 1.1;
      const y = 12 - ph * 24;
      const rad = 0.7 + bHash(k * 7) * 1.3;
      if (ph > 0.93) {
        for (let n = 0; n < 4; n++) r.dot(x + Math.cos(n * 1.57 + 0.8) * (rad + 1), y + Math.sin(n * 1.57 + 0.8) * (rad + 1), dim(0.8, T.WATER));
        continue;
      }
      if (rad < 1) r.dot(x, y, lit(T.WATER, 0.7));
      else {
        r.ring(x, y, rad, 0.6, ink({ level: 0.95, tint: T.WATER, additive: true }));
        r.dot(x - rad * 0.5, y - rad * 0.5, ink({ level: 1, tint: T.HOT, additive: true }));
      }
    }
  };
}

/** Stray scan dashes of a signal that does not hold. */
function interference(t: number): Layer {
  return (r) => {
    const n = Math.trunc(t * 7);
    for (let k = 0; k < 5; k++) {
      const x = (bHash(n * 3 + k * 17) * 2 - 1) * 16;
      const y = Math.round((bHash(n * 5 + k * 29) * 2 - 1) * 11);
      const len = 2 + bHash(n + k) * 5;
      r.seg(x, y, x + len, y, 0.6, ink({ level: 0.85, tint: k % 2 === 0 ? T.WATER : T.RED, additive: true }));
    }
  };
}

/** Rings of light leaving the figure, one after the other. */
function rings(t: number, bx: number, by: number): Layer {
  return (r) => {
    for (let k = 0; k < 3; k++) {
      const ph = bMod(t * 0.42 + k / 3, 1);
      const rad = 9 + ph * 11;
      const o = ink({ level: 0.95 * (1 - ph) ** 0.8, tint: k % 2 === 0 ? T.HOT : T.EMBER, additive: true });
      r.shape(bx - 24, by - 16, bx + 24, by + 16, o, (x, y) => Math.abs(sdEllipse(x - bx, y - by - 1, rad * 1.3, rad * 0.78)) - 0.3);
    }
  };
}

/** Drifting clouds of two colours, with a few stars caught in them. */
function nebula(t: number, bx: number, by: number): Layer {
  const cloud = (tint: number, phase: number) => (r: BotGrid) => {
    const cx = BOT_HOME_X + bx;
    const cy = BOT_HOME_Y + by;
    r.field(0, 0, BOT_COLS - 1, BOT_ROWS - 1, tint, true, (i, j) => {
      const dx = (i - cx) / 20;
      const dy = (j - cy) / 12.5;
      const fall = 1 - (dx * dx + dy * dy);
      if (!(fall > 0)) return null;
      const n =
        Math.sin(i * 0.31 + t * 0.4 + phase) * Math.sin(j * 0.47 - t * 0.27 + phase * 2) +
        0.6 * Math.sin((i + j) * 0.21 - t * 0.2 + phase * 3) +
        0.4 * Math.sin((i - j * 1.6) * 0.4 + phase);
      const v = (n - 0.25) * 0.42 * Math.min(1, fall * 2);
      return v > 0.03 ? Math.min(0.44, v) : null;
    });
  };
  const a = cloud(T.WATER, 0);
  const b = cloud(T.RED, 2.1);
  return (r) => {
    a(r);
    b(r);
    for (let k = 0; k < 12; k++) {
      const x = (bHash(k * 3) * 2 - 1) * 20 + bx;
      const y = (bHash(k * 7) * 2 - 1) * 11.5 + by;
      const tw = Math.max(0, Math.sin(t * (1 + bHash(k) * 2) + k * 1.7));
      r.dot(x, y, ink({ level: 0.3 + 0.7 * tw, tint: k % 4 === 0 ? T.AMBER : T.HOT, additive: true }));
    }
  };
}

/** Adds the look's aura around a figure at (x, y). Returns true while the frame glitches. */
export function addAura(
  aura: BotLook["aura"],
  t: number,
  seed: number,
  x: number,
  y: number,
  back: Layer[],
  front: Layer[],
): boolean {
  switch (aura) {
    case "sparks":
      front.push(sparkles(t));
      break;
    case "orbit": {
      const o = orbiter(t, x, y);
      (o.behind ? back : front).push(o.layer);
      break;
    }
    case "stars":
      front.push(stars(t, seed));
      break;
    case "flames":
      back.push(flames(t, x));
      break;
    case "bubbles":
      front.push(bubbles(t, seed));
      break;
    case "glitch":
      front.push(interference(t));
      return bMod(t + (seed % 5), 1.9) < 0.28;
    case "rings":
      back.push(rings(t, x, y));
      break;
    case "nebula":
      back.push(nebula(t, x, y));
      break;
    default:
      break;
  }
  return false;
}
