import { describe, expect, it } from "vitest";
import {
  cellCenter,
  centreScale,
  fibonacciSphere,
  lensFor,
  lensInverse,
  lensRadius,
  nearestCell,
  orbitForPoint,
  projectSheet,
  rotateOrbit,
  tileAt,
} from "./math";

describe("constellation-grid math", () => {
  it("inverts lensRadius accurately across the viewport", () => {
    const lens = lensFor(1280, 720);
    for (const r of [10, 60, 140, 320, 600]) {
      const d = lensRadius(r, lens);
      const back = lensInverse(d, lens);
      expect(Math.abs(back - r)).toBeLessThan(0.05);
    }
    expect(projectSheet(0, 0, lens).scale).toBeCloseTo(centreScale(lens), 4);
  });

  it("maps brick cells back to their exact nearest cell and wraps tile indices", () => {
    for (const [col, row] of [
      [0, 0],
      [3, 1],
      [-2, 5],
      [4, -3],
    ] as const) {
      const c = cellCenter(col, row);
      expect(nearestCell(c.x, c.y)).toEqual({ col, row });
      const idx = tileAt(col, row, 12);
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(12);
    }
  });

  it("places Fibonacci points on the unit sphere and orbits any point to +Z", () => {
    const pts = fibonacciSphere(24);
    expect(pts).toHaveLength(24);
    for (const p of pts) {
      expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(1, 5);
      const { theta, phi } = orbitForPoint(p);
      const front = rotateOrbit(p, theta, phi);
      expect(front.z).toBeGreaterThan(0.999);
      expect(Math.abs(front.x)).toBeLessThan(0.001);
      expect(Math.abs(front.y)).toBeLessThan(0.001);
    }
  });
});
