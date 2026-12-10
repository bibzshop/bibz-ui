/**
 * Pure grid manipulation utilities: drawing, flood fill, Bresenham lines,
 * rectangles, symmetry projection, transforms, resizing, and ASCII encoding.
 */

import type { GridSize, SymmetryMode } from "./types";

export function createEmptyGrid(size: GridSize): boolean[] {
  return new Array<boolean>(size * size).fill(false);
}

export function cloneGrid(grid: readonly boolean[]): boolean[] {
  return grid.slice();
}

export function indexOf(size: number, x: number, y: number): number {
  return y * size + x;
}

export function inBounds(size: number, x: number, y: number): boolean {
  return x >= 0 && x < size && y >= 0 && y < size;
}

export function getCell(grid: readonly boolean[], size: number, x: number, y: number): boolean {
  if (!inBounds(size, x, y)) return false;
  return Boolean(grid[y * size + x]);
}

export function symmetryPoints(x: number, y: number, size: number, symmetry: SymmetryMode): [number, number][] {
  const mx = size - 1 - x;
  const my = size - 1 - y;
  switch (symmetry) {
    case "x":
      return x === mx
        ? [[x, y]]
        : [
            [x, y],
            [mx, y],
          ];
    case "y":
      return y === my
        ? [[x, y]]
        : [
            [x, y],
            [x, my],
          ];
    case "xy": {
      const pts: [number, number][] = [
        [x, y],
        [mx, y],
        [x, my],
        [mx, my],
      ];
      const seen = new Set<number>();
      return pts.filter(([px, py]) => {
        const key = py * size + px;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    default:
      return [[x, y]];
  }
}

export function applyPoints(
  grid: readonly boolean[],
  size: number,
  points: readonly [number, number][],
  value: boolean,
  symmetry: SymmetryMode = "none",
): boolean[] {
  const next = grid.slice();
  for (const [x, y] of points) {
    for (const [sx, sy] of symmetryPoints(x, y, size, symmetry)) {
      if (inBounds(size, sx, sy)) {
        next[sy * size + sx] = value;
      }
    }
  }
  return next;
}

/** Bresenham integer line rasterization. */
export function linePoints(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const pts: [number, number][] = [];
  let cx = x0;
  let cy = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  for (;;) {
    pts.push([cx, cy]);
    if (cx === x1 && cy === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
  return pts;
}

/** Outline (or filled) rectangle between two corners. */
export function rectPoints(x0: number, y0: number, x1: number, y1: number, filled = false): [number, number][] {
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1);
  const maxY = Math.max(y0, y1);
  const pts: [number, number][] = [];

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (filled || x === minX || x === maxX || y === minY || y === maxY) {
        pts.push([x, y]);
      }
    }
  }
  return pts;
}

/** Breadth-first flood fill; respects active symmetry by seeding reflected origins. */
export function floodFill(
  grid: readonly boolean[],
  size: number,
  startX: number,
  startY: number,
  symmetry: SymmetryMode = "none",
): boolean[] {
  if (!inBounds(size, startX, startY)) return grid.slice();
  const target = grid[startY * size + startX];
  const replacement = !target;
  const next = grid.slice();
  const seeds = symmetryPoints(startX, startY, size, symmetry);

  for (const [sx, sy] of seeds) {
    if (!inBounds(size, sx, sy)) continue;
    if (next[sy * size + sx] !== target) continue;
    const queue: [number, number][] = [[sx, sy]];
    next[sy * size + sx] = replacement;
    let head = 0;
    while (head < queue.length) {
      const current = queue[head++];
      if (!current) continue;
      const [cx, cy] = current;
      const neighbors: [number, number][] = [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1],
      ];
      for (const [nx, ny] of neighbors) {
        if (inBounds(size, nx, ny) && next[ny * size + nx] === target) {
          next[ny * size + nx] = replacement;
          queue.push([nx, ny]);
        }
      }
    }
  }
  return next;
}

export function shiftGrid(grid: readonly boolean[], size: number, dx: number, dy: number, wrap = false): boolean[] {
  const next = new Array<boolean>(size * size).fill(false);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!grid[y * size + x]) continue;
      let nx = x + dx;
      let ny = y + dy;
      if (wrap) {
        nx = ((nx % size) + size) % size;
        ny = ((ny % size) + size) % size;
        next[ny * size + nx] = true;
      } else if (inBounds(size, nx, ny)) {
        next[ny * size + nx] = true;
      }
    }
  }
  return next;
}

export function rotateGrid90(grid: readonly boolean[], size: number): boolean[] {
  const next = new Array<boolean>(size * size).fill(false);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (grid[y * size + x]) {
        const nx = size - 1 - y;
        const ny = x;
        next[ny * size + nx] = true;
      }
    }
  }
  return next;
}

export function flipGridX(grid: readonly boolean[], size: number): boolean[] {
  const next = new Array<boolean>(size * size).fill(false);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      next[y * size + (size - 1 - x)] = Boolean(grid[y * size + x]);
    }
  }
  return next;
}

export function flipGridY(grid: readonly boolean[], size: number): boolean[] {
  const next = new Array<boolean>(size * size).fill(false);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      next[(size - 1 - y) * size + x] = Boolean(grid[y * size + x]);
    }
  }
  return next;
}

export function invertGrid(grid: readonly boolean[]): boolean[] {
  return grid.map((v) => !v);
}

/** Area-averaged resampling so switching between 8/12/16/24 preserves iconography cleanly. */
export function resizeGrid(grid: readonly boolean[], oldSize: number, newSize: GridSize): boolean[] {
  if (oldSize === newSize) return grid.slice();
  const next = new Array<boolean>(newSize * newSize).fill(false);
  const ratio = oldSize / newSize;

  for (let y = 0; y < newSize; y++) {
    for (let x = 0; x < newSize; x++) {
      if (newSize > oldSize) {
        // Upscaling: nearest-neighbor preserves crisp pixel art edges.
        const sx = Math.min(oldSize - 1, Math.floor((x + 0.5) * ratio));
        const sy = Math.min(oldSize - 1, Math.floor((y + 0.5) * ratio));
        next[y * newSize + x] = Boolean(grid[sy * oldSize + sx]);
      } else {
        // Downscaling: area coverage threshold >= 0.4 so thin strokes survive.
        const xStart = Math.floor(x * ratio);
        const xEnd = Math.min(oldSize, Math.ceil((x + 1) * ratio));
        const yStart = Math.floor(y * ratio);
        const yEnd = Math.min(oldSize, Math.ceil((y + 1) * ratio));
        let hits = 0;
        let total = 0;
        for (let sy = yStart; sy < yEnd; sy++) {
          for (let sx = xStart; sx < xEnd; sx++) {
            total++;
            if (grid[sy * oldSize + sx]) hits++;
          }
        }
        next[y * newSize + x] = total > 0 && hits / total >= 0.4;
      }
    }
  }
  return next;
}

export function countActiveCells(grid: readonly boolean[]): number {
  let count = 0;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i]) count++;
  }
  return count;
}

export function countNeighbors(grid: readonly boolean[], size: number, x: number, y: number): number {
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (getCell(grid, size, x + dx, y + dy)) n++;
    }
  }
  return n;
}

export function encodeGridToStrings(grid: readonly boolean[], size: number): string[] {
  const rows: string[] = [];
  for (let y = 0; y < size; y++) {
    let line = "";
    for (let x = 0; x < size; x++) {
      line += grid[y * size + x] ? "#" : ".";
    }
    rows.push(line);
  }
  return rows;
}

export function decodeStringsToGrid(rows: readonly string[], targetSize: GridSize): boolean[] {
  const srcSize = rows.length;
  const raw = new Array<boolean>(srcSize * srcSize).fill(false);
  for (let y = 0; y < srcSize; y++) {
    const row = rows[y] ?? "";
    for (let x = 0; x < srcSize; x++) {
      const ch = row[x];
      raw[y * srcSize + x] = ch === "#" || ch === "1" || ch === "X" || ch === "x";
    }
  }
  return resizeGrid(raw, srcSize, targetSize);
}
