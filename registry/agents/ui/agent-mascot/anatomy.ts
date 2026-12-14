// The head's outline for each `head` value: its signed distance, its box and where the face sits.
// Coordinates in cells, origin at the head's centre, y down.
import { sdBox, sdEllipse } from "./grid";
import type { BotLook } from "./types";

export type Head = BotLook["head"];

export interface HeadGeometry {
  halfWidth: number;
  top: number;
  bottom: number;
  /** Face vertical offset and eye spacing. */
  faceDY: number;
  eyeDX: number;
}

const GEOMETRY: Record<Head, HeadGeometry> = {
  classic: { halfWidth: 9, top: -6, bottom: 6, faceDY: 0, eyeDX: 4 },
  round: { halfWidth: 9.8, top: -7, bottom: 7, faceDY: 0, eyeDX: 4 },
  tv: { halfWidth: 9, top: -6.5, bottom: 6.5, faceDY: 0, eyeDX: 4 },
  capsule: { halfWidth: 10.5, top: -5, bottom: 5, faceDY: -0.6, eyeDX: 4.4 },
  dome: { halfWidth: 8, top: -8.5, bottom: 6, faceDY: 0.4, eyeDX: 3.6 },
  blob: { halfWidth: 10, top: -6.6, bottom: 6.4, faceDY: 0.2, eyeDX: 4 },
  egg: { halfWidth: 8.6, top: -7.6, bottom: 6.4, faceDY: 0.6, eyeDX: 3.6 },
  bean: { halfWidth: 9.4, top: -7, bottom: 6.4, faceDY: 0, eyeDX: 3.8 },
  ghost: { halfWidth: 8.4, top: -7.6, bottom: 6.6, faceDY: -0.4, eyeDX: 3.6 },
  pear: { halfWidth: 9.6, top: -7.4, bottom: 6.2, faceDY: 1, eyeDX: 3.8 },
};

export function geometry(h: Head): HeadGeometry {
  return GEOMETRY[h] ?? GEOMETRY.classic;
}

/** Smooth union of two distances. */
function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Signed distance to the head outline (negative inside). */
export function headSdf(h: Head, x: number, y: number): number {
  switch (h) {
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
    case "blob": {
      const a = Math.atan2(y, x);
      return sdEllipse(x, y, 9.3, 6.1) - 0.55 * Math.sin(a * 3 + 0.9) - 0.3 * Math.sin(a * 5 + 2);
    }
    case "egg":
      return sdEllipse(x, y + 0.6, 8.6 - 2.2 * Math.max(0, -(y + 0.6) / 7), 7);
    case "bean": {
      const k = (y + 0.3) / 6.7;
      return sdEllipse(x - 2.2 * k * k + 0.9, y + 0.3, 8.4, 6.7);
    }
    case "ghost": {
      const dome = Math.hypot(x, y + 0.2) - 7.4;
      const base = sdBox(x, y - 3.2, 7.4, 3.4, 0.6);
      return Math.max(Math.min(dome, base), y - 5.6 - 0.9 * Math.cos(x * 1.26));
    }
    case "pear":
      return smin(Math.hypot(x, y + 2.4) - 5, sdEllipse(x, y - 1.6, 9.6, 4.6), 3.5);
    default:
      return sdBox(x, y, 9, 6, 3);
  }
}

/** Y of the head's top edge at x. */
export function topEdge(h: Head, g: HeadGeometry, x: number): number {
  switch (h) {
    case "classic":
    case "tv":
    case "capsule":
      return g.top;
    case "round":
      return -7 * Math.sqrt(Math.max(0, 1 - (x / 9.8) * (x / 9.8)));
    case "dome":
      return -0.5 - Math.sqrt(Math.max(0, 64 - x * x));
    default: {
      let y = g.top - 1;
      while (y < 0 && headSdf(h, x, y) > 0) y += 0.25;
      return y;
    }
  }
}

/** Half width of the head at height y (0 above or below it). */
export function halfAt(h: Head, g: HeadGeometry, y: number): number {
  let x = g.halfWidth + 1;
  while (x > 0 && headSdf(h, x, y) > 0) x -= 0.25;
  return x;
}
