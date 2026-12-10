/**
 * Procedural Pattern / Glyph Generator and One-Click Animation Generators.
 * Deterministic via seeded PRNG so users can iterate, explore sets of cohesive
 * icons, or generate ready-to-tweak multi-frame animations from any base frame.
 */

import { countNeighbors, createEmptyGrid, inBounds, rotateGrid90, shiftGrid } from "./grid-ops";
import type { AnimationPreset, GeneratorConfig, GeneratorSymmetry, GridSize } from "./types";

/** FNV-1a string hash → 32-bit unsigned seed. */
export function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

/** Fast deterministic PRNG (Mulberry32). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeedString(): string {
  const words = ["bibz", "mono", "flux", "nova", "echo", "rune", "grid", "pulse", "koda", "vect", "node", "zest"];
  const w = words[Math.floor(Math.random() * words.length)];
  const n = Math.floor(100 + Math.random() * 899);
  return `${w}-${n}`;
}

function mirrorInto(grid: boolean[], size: number, x: number, y: number, symmetry: GeneratorSymmetry, val = true) {
  const set = (px: number, py: number) => {
    if (inBounds(size, px, py)) grid[py * size + px] = val;
  };
  const mx = size - 1 - x;
  const my = size - 1 - y;
  switch (symmetry) {
    case "vertical":
      set(x, y);
      set(mx, y);
      break;
    case "horizontal":
      set(x, y);
      set(x, my);
      break;
    case "quad":
      set(x, y);
      set(mx, y);
      set(x, my);
      set(mx, my);
      break;
    case "radial":
      set(x, y);
      set(mx, y);
      set(x, my);
      set(mx, my);
      set(y, x);
      set(my, x);
      set(y, mx);
      set(my, mx);
      break;
  }
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** Generate a cohesive procedural icon or geometric pattern on the grid. */
export function generatePattern(size: GridSize, config: GeneratorConfig): boolean[] {
  const rand = mulberry32(hashSeed(`${config.seed}:${config.style}:${config.symmetry}:${size}`));
  const grid = createEmptyGrid(size);
  const { style, symmetry, density } = config;
  const half = Math.ceil(size / 2);
  const center = (size - 1) / 2;

  if (style === "identicon") {
    // Cohesive blocky emblem with padded margin and center-weighted probability
    const pad = size >= 16 ? 2 : 1;
    const xLimit = symmetry === "horizontal" ? size - pad : half;
    const yLimit = symmetry === "vertical" ? size - pad : half;

    // Coarse cell scaling on larger grids so identicons look bold & readable
    const step = size >= 24 ? 2 : 1;
    for (let y = pad; y < yLimit; y += step) {
      for (let x = pad; x < xLimit; x += step) {
        const dx = Math.abs(x - center) / (size / 2);
        const dy = Math.abs(y - center) / (size / 2);
        const radialWeight = 1.15 - Math.sqrt(dx * dx + dy * dy) * 0.55;
        if (rand() < density * radialWeight) {
          for (let oy = 0; oy < step; oy++) {
            for (let ox = 0; ox < step; ox++) {
              mirrorInto(grid, size, x + ox, y + oy, symmetry, true);
            }
          }
        }
      }
    }
    return grid;
  }

  if (style === "runic") {
    // Crisp cyber-runic strokes: orthogonal and 45-degree walkers mirrored across symmetry
    const pad = size >= 16 ? 2 : 1;
    const strokes = Math.max(3, Math.round(3 + density * (size * 0.65)));
    const dirs: readonly [number, number][] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
      [1, 1],
      [-1, 1],
    ];
    for (let s = 0; s < strokes; s++) {
      let x = pad + Math.floor(rand() * Math.max(1, half - pad + 1));
      let y = pad + Math.floor(rand() * Math.max(1, (symmetry === "vertical" ? size - pad * 2 : half - pad) + 1));
      const len = 2 + Math.floor(rand() * Math.max(2, Math.floor(size * 0.42)));
      const dir = dirs[Math.floor(rand() * dirs.length)] ?? ([1, 0] as const);
      const [dx, dy] = dir;
      for (let k = 0; k < len; k++) {
        if (x >= pad && x < size - pad && y >= pad && y < size - pad) {
          mirrorInto(grid, size, x, y, symmetry, true);
        }
        x += dx;
        y += dy;
      }
    }
    return grid;
  }

  if (style === "dither") {
    // Ordered Bayer 4×4 halftone dither modulated by seeded wave field
    const freq = 1.2 + rand() * 2.4;
    const phase = rand() * Math.PI * 2;
    const mode = Math.floor(rand() * 3);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const sx = symmetry === "vertical" || symmetry === "quad" || symmetry === "radial" ? Math.abs(x - center) : x;
        const sy = symmetry === "horizontal" || symmetry === "quad" || symmetry === "radial" ? Math.abs(y - center) : y;
        const nx = sx / (size / 2);
        const ny = sy / (size / 2);
        const r = Math.sqrt(nx * nx + ny * ny);
        let field = 0;
        if (mode === 0) {
          // Radial gradient + ripple
          field = 1.15 - r * 0.95 + Math.sin(r * freq * Math.PI + phase) * 0.25;
        } else if (mode === 1) {
          // Interference wave
          field = 0.55 + 0.45 * Math.cos(nx * freq * Math.PI + phase) * Math.cos(ny * freq * Math.PI + phase);
        } else {
          // Diamond falloff
          field = 1.2 - (Math.abs(nx) + Math.abs(ny)) * 0.72;
        }
        const scaled = field * (0.4 + density * 1.05);
        const threshold = ((BAYER_4X4[y % 4]?.[x % 4] ?? 0) + 0.5) / 16;
        if (scaled > threshold) {
          mirrorInto(grid, size, x, y, symmetry, true);
        }
      }
    }
    return grid;
  }

  if (style === "orbital") {
    // Concentric rings, crosshairs, orbital pips & radar arcs
    const ringCount = 1 + Math.floor(rand() * 2) + (size >= 16 ? 1 : 0);
    const radii: number[] = [];
    for (let i = 0; i < ringCount; i++) {
      radii.push(size * (0.18 + (i + 0.5) * (0.28 / ringCount)) + (rand() - 0.5) * 0.8);
    }
    const arcCutoff = 0.15 + (1 - density) * 0.45;
    const angleOffset = rand() * Math.PI * 2;
    const showAxes = rand() > 0.35;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - center;
        const dy = y - center;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx) + angleOffset;

        // Center core
        if (dist <= (size >= 16 ? 1.5 : 0.9) && density > 0.25) {
          mirrorInto(grid, size, x, y, symmetry, true);
          continue;
        }
        // Rings with optional seeded gaps
        for (const r of radii) {
          if (Math.abs(dist - r) < 0.58) {
            const wave = (Math.sin(angle * 2 + r) + 1) / 2;
            if (wave > arcCutoff) {
              mirrorInto(grid, size, x, y, symmetry, true);
            }
          }
        }
        // Optional subtle reticle ticks
        if (showAxes && (Math.abs(dx) < 0.55 || Math.abs(dy) < 0.55) && dist > size * 0.25 && dist < size * 0.48) {
          if (Math.round(dist) % 2 === 0) {
            mirrorInto(grid, size, x, y, symmetry, true);
          }
        }
      }
    }
    return grid;
  }

  // "matrix": Nothing-style dot-matrix badge with corner brackets + structured data clusters
  const inset = size >= 16 ? 1 : 0;
  const cornerLen = Math.max(2, Math.floor(size / 5));
  for (let i = 0; i < cornerLen; i++) {
    mirrorInto(grid, size, inset + i, inset, "quad", true);
    mirrorInto(grid, size, inset, inset + i, "quad", true);
  }
  const innerPad = inset + 2;
  const xEnd = symmetry === "horizontal" ? size - innerPad : half;
  const yEnd = symmetry === "vertical" ? size - innerPad : half;
  for (let y = innerPad; y < yEnd; y++) {
    for (let x = innerPad; x < xEnd; x++) {
      const keep = (x + y) % 2 === 0 ? rand() < density * 1.15 : rand() < density * 0.55;
      if (keep) {
        mirrorInto(grid, size, x, y, symmetry, true);
      }
    }
  }
  return grid;
}

/** Generate a cohesive deck of variations from adjacent seeds. */
export function generatePatternDeck(
  size: GridSize,
  config: GeneratorConfig,
  count = 8,
): { seed: string; grid: boolean[] }[] {
  const results: { seed: string; grid: boolean[] }[] = [];
  for (let i = 0; i < count; i++) {
    const seed = i === 0 ? config.seed : `${config.seed}-${i + 1}`;
    results.push({ seed, grid: generatePattern(size, { ...config, seed }) });
  }
  return results;
}

/** Morphological dilation (1-step orthogonal). */
function dilate(grid: readonly boolean[], size: number): boolean[] {
  const next = grid.slice();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (grid[y * size + x]) continue;
      const hasCard =
        (x > 0 && grid[y * size + x - 1]) ||
        (x < size - 1 && grid[y * size + x + 1]) ||
        (y > 0 && grid[(y - 1) * size + x]) ||
        (y < size - 1 && grid[(y + 1) * size + x]);
      if (hasCard) next[y * size + x] = true;
    }
  }
  return next;
}

/** Morphological erosion (removes outermost sparse cells while preserving core). */
function erode(grid: readonly boolean[], size: number): boolean[] {
  const next = createEmptyGrid(size as GridSize);
  let active = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!grid[y * size + x]) continue;
      if (countNeighbors(grid, size, x, y) >= 5) {
        next[y * size + x] = true;
        active++;
      }
    }
  }
  // Fallback for thin 1px icons: checkerboard thin instead of erasing everything
  if (active === 0) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (grid[y * size + x] && (x + y) % 2 === 0) {
          next[y * size + x] = true;
        }
      }
    }
  }
  return next;
}

/** One-click animation frame generators from a single base icon frame. */
export function generateAnimationFrames(
  base: readonly boolean[],
  size: GridSize,
  preset: AnimationPreset,
): boolean[][] {
  const f0 = base.slice();

  switch (preset) {
    case "pulse": {
      const expanded = dilate(f0, size);
      const contracted = erode(f0, size);
      return [f0, expanded, f0, contracted];
    }

    case "bounce": {
      const lift = size >= 16 ? 2 : 1;
      return [
        f0,
        shiftGrid(f0, size, 0, -1),
        shiftGrid(f0, size, 0, -lift),
        shiftGrid(f0, size, 0, -1),
        f0,
        shiftGrid(f0, size, 0, 1),
      ];
    }

    case "blink": {
      const half = f0.map((v, idx) => {
        if (!v) return false;
        const x = idx % size;
        const y = Math.floor(idx / size);
        return (BAYER_4X4[y % 4]?.[x % 4] ?? 0) < 8;
      });
      const dim = f0.map((v, idx) => {
        if (!v) return false;
        const x = idx % size;
        const y = Math.floor(idx / size);
        return (BAYER_4X4[y % 4]?.[x % 4] ?? 0) < 3;
      });
      return [f0, f0, half, dim, createEmptyGrid(size), half];
    }

    case "scanline": {
      const total = 8;
      const band = Math.max(2, Math.ceil(size / 4));
      const frames: boolean[][] = [];
      for (let i = 0; i < total; i++) {
        const scanY = Math.floor((i / total) * size);
        const next = f0.slice();
        for (let y = 0; y < size; y++) {
          const dist = Math.abs(y - scanY);
          if (dist === 0) {
            for (let x = 0; x < size; x++) {
              // Invert cells along the bright scan head for a crisp retro CRT sweep
              if (f0[y * size + x]) next[y * size + x] = (x + i) % 2 === 0;
            }
          } else if (dist < band) {
            for (let x = 0; x < size; x++) {
              if (!f0[y * size + x] && y === scanY && (x + y) % 3 === 0) {
                next[y * size + x] = true;
              }
            }
          }
        }
        frames.push(next);
      }
      return frames;
    }

    case "shimmer": {
      const total = 6;
      const frames: boolean[][] = [];
      for (let i = 0; i < total; i++) {
        const diag = Math.floor((i / total) * (size * 2));
        const next = f0.slice();
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const d = x + y;
            if (Math.abs(d - diag) <= 1 && f0[y * size + x]) {
              next[y * size + x] = false;
            }
          }
        }
        frames.push(next);
      }
      return frames;
    }

    case "spin90": {
      const r1 = rotateGrid90(f0, size);
      const r2 = rotateGrid90(r1, size);
      const r3 = rotateGrid90(r2, size);
      return [f0, r1, r2, r3];
    }

    case "wave": {
      const total = 6;
      const amp = size >= 16 ? 1.4 : 0.9;
      const frames: boolean[][] = [];
      for (let i = 0; i < total; i++) {
        const phase = (i / total) * Math.PI * 2;
        const next = createEmptyGrid(size);
        for (let x = 0; x < size; x++) {
          const dy = Math.round(Math.sin((x / size) * Math.PI * 2 + phase) * amp);
          for (let y = 0; y < size; y++) {
            if (f0[y * size + x] && inBounds(size, x, y + dy)) {
              next[(y + dy) * size + x] = true;
            }
          }
        }
        frames.push(next);
      }
      return frames;
    }

    case "draw-in": {
      // Collect active indices sorted by distance from center + top-to-bottom sweep
      const active: number[] = [];
      for (let i = 0; i < f0.length; i++) {
        if (f0[i]) active.push(i);
      }
      const total = 8;
      const frames: boolean[][] = [];
      for (let step = 1; step <= total; step++) {
        const next = createEmptyGrid(size);
        const cutoff = step === total ? active.length : Math.ceil((step / (total - 1)) * active.length);
        for (let k = 0; k < Math.min(cutoff, active.length); k++) {
          const idx = active[k];
          if (idx !== undefined) next[idx] = true;
        }
        frames.push(next);
      }
      return frames;
    }
  }
}

export const GENERATOR_STYLES: readonly { id: GeneratorConfig["style"]; label: string; hint: string }[] = [
  { id: "identicon", label: "Identicon", hint: "Bold symmetrical emblem" },
  { id: "runic", label: "Runic Glyph", hint: "Tech strokes & cyber sigils" },
  { id: "dither", label: "Dither", hint: "Bayer 4×4 halftone field" },
  { id: "orbital", label: "Orbital", hint: "Rings, reticles & radar pips" },
  { id: "matrix", label: "Matrix Badge", hint: "Corner brackets & dot clusters" },
];

export const ANIMATION_PRESETS: readonly { id: AnimationPreset; label: string }[] = [
  { id: "pulse", label: "Pulse" },
  { id: "bounce", label: "Bounce" },
  { id: "blink", label: "Blink" },
  { id: "scanline", label: "Scanline" },
  { id: "shimmer", label: "Shimmer" },
  { id: "spin90", label: "Spin 90°" },
  { id: "wave", label: "Wave" },
  { id: "draw-in", label: "Draw-in" },
];
