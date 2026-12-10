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
  QUAT_IDENTITY,
  quatAlignToFront,
  quatFromAxisAngle,
  quatMultiply,
  quatRotateVec3,
  quatSlerp,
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

  it("places Fibonacci points on the unit sphere without polar pinching and aligns any point to +Z pole-free", () => {
    const pts = fibonacciSphere(48);
    expect(pts).toHaveLength(48);
    for (const p of pts) {
      expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(1, 5);
      // No exact poles at y === ±1
      expect(Math.abs(p.y)).toBeLessThan(0.995);

      // Legacy Euler helper
      const { theta, phi } = orbitForPoint(p);
      const front = rotateOrbit(p, theta, phi);
      expect(front.z).toBeGreaterThan(0.999);

      // Pole-free quaternion alignment
      const q = quatAlignToFront(p);
      const aligned = quatRotateVec3(p, q);
      expect(aligned.z).toBeGreaterThan(0.999);
      expect(Math.abs(aligned.x)).toBeLessThan(0.001);
      expect(Math.abs(aligned.y)).toBeLessThan(0.001);
    }

    // Quaternion SLERP mid-point stays unit length and rotates smoothly past the top
    const rotOverTop = quatFromAxisAngle(1, 0, 0, Math.PI * 0.75);
    const mid = quatSlerp(QUAT_IDENTITY, rotOverTop, 0.5);
    expect(Math.hypot(mid[0], mid[1], mid[2], mid[3])).toBeCloseTo(1, 5);
    const composed = quatMultiply(rotOverTop, QUAT_IDENTITY);
    expect(quatRotateVec3({ x: 0, y: 0, z: 1 }, composed).z).toBeCloseTo(Math.cos(Math.PI * 0.75), 4);
  });
});
