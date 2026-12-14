// The effect that lives around a persona, in Myne's idiom (bibz's addition). An aura has up to three
// layers: `back` behind everything (it gets the ink outline: flames, the far side of an orbit),
// `front` over the character before the outline (the near side of an orbit) and `fx` after the
// outline, where it only fills empty cells unless it passes in front. `glitchAura` works on the finished frame.
import type { PersonaPart as PersonaPartId } from "../types";
import { type Frame, reach } from "./pixel-frame";
import { GOLD, GRID, hash, METAL, type Raster, Role, type Rows, SEC } from "./pixel-raster";

type Layer = (f: Frame) => void;
interface Aura {
  readonly back?: Layer;
  readonly front?: Layer;
  readonly fx?: Layer;
}

/** A sprite that only lands on empty cells. */
function stamp(r: Raster, cx: number, cy: number, rows: Rows, map: Readonly<Record<string, Role>>) {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  for (let j = 0; j < h; j += 1)
    for (let i = 0; i < w; i += 1) {
      const role = map[rows[j]?.[i] ?? "."];
      if (role !== undefined) r.putEmpty(cx - (w >> 1) + i, cy - (h >> 1) + j, role);
    }
}

/** A point around the body: `out` cells beyond the silhouette in the direction `a`. */
function around(f: Frame, a: number, out: number): readonly [number, number] {
  const d = reach(f, a) + out;
  return [Math.round(f.cx + Math.cos(a) * d), Math.round(f.cy + Math.sin(a) * d)];
}

/* ── orbit ────────────────────────────────────────────────────────────── */

const ORBIT_TILT = -0.3;
function orbitAt(f: Frame, a: number): readonly [number, number] {
  const ox = Math.cos(a) * (f.side + 11);
  const oy = Math.sin(a) * 6;
  return [
    f.cx + ox * Math.cos(ORBIT_TILT) - oy * Math.sin(ORBIT_TILT),
    f.cy + 1 + ox * Math.sin(ORBIT_TILT) + oy * Math.cos(ORBIT_TILT),
  ];
}

/** Three worlds on one tilted orbit: a ringed planet, a moon, a gold pebble. `near` picks the half drawn. */
function orbiters(f: Frame, near: boolean) {
  const { r, t } = f;
  for (let i = 0; i < 3; i += 1) {
    const a = t * 0.9 + (i * Math.PI * 2) / 3;
    if (Math.sin(a) > 0 !== near) continue;
    const [x, y] = orbitAt(f, a);
    if (i === 0) {
      r.sphere(x, y, 3, SEC);
      for (let k = -5; k <= 5; k += 1) if (Math.abs(k) > 3 || near) r.put(x + k, y + Math.round(k * 0.3), Role.Gold);
    } else if (i === 1) r.sphere(x, y, 2, METAL);
    else r.sphere(x, y, 1.4, GOLD);
  }
}

/* ── flames ───────────────────────────────────────────────────────────── */

const FIRE = [Role.FlameLight, Role.FlameLight, Role.Flame, Role.Flame, Role.Red] as const;

/** The silhouette drawn upward as tongues of fire: each column burns to its own height, and the heights run. */
function flames(f: Frame) {
  const { r, cx, cy, shape, t } = f;
  for (let x = cx - shape.side - 5; x <= cx + shape.side + 5; x += 1) {
    const dx = x - cx;
    const tongue = (0.5 + 0.5 * Math.sin(dx * 1.15 + t * 7)) * (0.5 + 0.5 * Math.sin(dx * 0.43 - t * 4.3));
    const tall = 4 + 9 * tongue;
    for (let y = cy + shape.top - 14; y <= cy + shape.bottom + 1; y += 1) {
      const dy = y - cy;
      const lean = Math.sin(y * 0.55 + t * 8) * 0.9;
      if (shape.sdf(dx, dy, t) <= 0) continue;
      let k = 1;
      while (k <= tall && shape.sdf(dx + lean * (k / tall), dy + k, t) > 1.2) k += 1;
      if (k > tall) continue;
      r.put(x, y, r.grad(x, y, (k / tall) ** 1.3, FIRE));
    }
  }
}

function embers(f: Frame) {
  const { r, cx, t, side, top } = f;
  for (let i = 0; i < 6; i += 1) {
    const q = (t * (0.5 + hash(i) * 0.4) + hash(i + 9)) % 1;
    const x = Math.round(cx + (hash(i + 3) - 0.5) * (side * 2 + 6) + Math.sin(t * 3 + i) * 2);
    const y = Math.round(top - 4 - q * 16);
    if (r.th(x, y) < 1.2 - q) r.putEmpty(x, y, q < 0.5 ? Role.FlameLight : Role.Flame);
  }
}

/* ── the others ───────────────────────────────────────────────────────── */

/** Lightning: a few forked bolts that jump to a new place several times a second, and static between them. */
function sparks(f: Frame) {
  const { r, t } = f;
  for (let i = 0; i < 6; i += 1) {
    const tick = Math.floor(t * 7 + i * 0.37);
    const seed = tick * 7 + i * 31;
    if (hash(seed) < 0.3) continue;
    const a = hash(seed + 1) * Math.PI * 2;
    let [x, y] = around(f, a, 2);
    const len = 5 + Math.floor(hash(seed + 2) * 5);
    for (let k = 0; k < len; k += 1) {
      const turn = a + (k % 2 ? 0.9 : -0.9) * (hash(seed + k) > 0.3 ? 1 : -1);
      const nx = x + Math.round(Math.cos(turn) * 2);
      const ny = y + Math.round(Math.sin(turn) * 2);
      for (let q = 0; q <= 1; q += 0.34)
        r.putEmpty(Math.round(x + (nx - x) * q), Math.round(y + (ny - y) * q), k < 3 ? Role.White : Role.Eye);
      x = nx;
      y = ny;
    }
  }
  for (let i = 0; i < 5; i += 1) {
    const tick = Math.floor(t * 4 + i * 0.6);
    const [x, y] = around(f, hash(tick * 3 + i * 17) * Math.PI * 2, 4 + hash(tick + i) * 5);
    if (i % 2) stamp(r, x, y, [".#.", "#w#", ".#."], { "#": Role.Eye, w: Role.White });
    else r.putEmpty(x, y, Role.White);
  }
}

const TWINKLE: readonly Rows[] = [
  ["#"],
  [".#.", "#w#", ".#."],
  ["..#..", "..#..", "##w##", "..#..", "..#.."],
  [".#.", "#w#", ".#."],
];

/** Four-point stars at fixed places round the body, each swelling and fading on its own beat. */
function stars(f: Frame) {
  for (let i = 0; i < 11; i += 1) {
    const a = (i / 11) * Math.PI * 2 + hash(i) * 0.5 - 2;
    const [x, y] = around(f, a, 5 + hash(i + 5) * 6);
    const beat = (f.t * (0.7 + hash(i + 11) * 0.6) + hash(i + 2)) % 1;
    if (beat > 0.88) continue;
    const rows = TWINKLE[Math.floor(beat * 4.55)] ?? TWINKLE[0];
    if (rows) stamp(f.r, x, y, rows, { "#": i % 3 ? Role.Gold : Role.FlameLight, w: Role.White });
  }
}

/** Bubbles rising past the body, wobbling, each with its glint; they pop near the top. */
function bubbles(f: Frame) {
  const { r, cx, t, side, top, bottom } = f;
  for (let i = 0; i < 8; i += 1) {
    const q = (t * (0.22 + hash(i) * 0.16) + hash(i + 7)) % 1;
    const rad = [1, 1.6, 2.4, 3][i % 4] ?? 1;
    const x = Math.round(cx + (hash(i + 3) - 0.5) * (side * 2 + 20) + Math.sin(t * 2 + i * 1.3) * 1.5);
    const y = Math.round(bottom + 5 - q * (bottom - top + 18));
    if (q > 0.93) {
      for (const [ox, oy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const)
        r.putEmpty(x + ox * (rad + 1), y + oy * (rad + 1), Role.Blue);
      continue;
    }
    for (let a = 0; a < Math.PI * 2; a += 0.3)
      r.putEmpty(Math.round(x + Math.cos(a) * rad), Math.round(y + Math.sin(a) * rad), Role.Blue);
    if (rad > 1) r.putEmpty(x - 1, y - 1, Role.White);
  }
}

/** Hoops of light climbing the body one after the other, each fitted to the width it passes. */
function rings(f: Frame) {
  const { r, cx, cy, t, top, bottom } = f;
  for (let i = 0; i < 3; i += 1) {
    const q = (t * 0.32 + i / 3) % 1;
    const y0 = bottom + 3 - q * (bottom - top + 6);
    const rx = Math.max(7, f.halfAt(Math.round(y0 - cy)) + 5);
    const fade = Math.sin(q * Math.PI) * 1.5;
    const glint = t * 3 + i * 2;
    for (let a = 0; a < Math.PI * 2; a += 0.04) {
      const x = Math.round(cx + Math.cos(a) * rx);
      const y = Math.round(y0 + Math.sin(a) * 2.4);
      if (r.th(x, y) >= fade) continue;
      const lit = Math.cos(a - glint) > 0.9;
      // The near half passes in front of the body, the far half behind it.
      if (Math.sin(a) > 0.15) r.put(x, y, lit ? Role.White : Role.Eye);
      else r.putEmpty(x, y, lit ? Role.Eye : Role.Fx);
    }
  }
}

/** Gas clouds drifting round the body in the persona's colours, thinning outward, a few stars caught in them. */
function nebula(f: Frame) {
  const { r, cx, cy, shape, t } = f;
  for (let y = 0; y < GRID; y += 1)
    for (let x = 0; x < GRID; x += 1) {
      const d = shape.sdf(x - cx, y - cy, t);
      if (d < 1 || d > 12) continue;
      // Wisps: the crests of one warped wave, kept where a slower one is high.
      const wisp =
        1 - Math.abs(Math.sin(x * 0.16 + y * 0.1 + t * 0.35 + 1.8 * Math.sin(y * 0.17 - x * 0.06 - t * 0.25)));
      const mass = 0.5 + 0.5 * Math.sin(x * 0.11 - y * 0.15 - t * 0.3 + 1.2 * Math.sin(x * 0.13 + t * 0.18));
      const density = wisp ** 1.3 * (0.35 + 0.65 * mass) * (1 - d / 12) ** 0.7 * 1.3;
      if (density < 0.14 || r.th(x, y) >= density) continue;
      r.putEmpty(x, y, density > 0.7 ? Role.Eye : mass > 0.5 ? Role.Sec : Role.Fx);
    }
  for (let i = 0; i < 7; i += 1) {
    const [x, y] = around(f, hash(i + 30) * Math.PI * 2, 4 + hash(i + 50) * 8);
    const twinkle = Math.sin(t * (2 + hash(i) * 2) + i);
    if (twinkle > 0.7 && i % 2) stamp(r, x, y, [".#.", "#w#", ".#."], { "#": Role.Eye, w: Role.White });
    else if (twinkle > -0.2) r.put(x, y, Role.White);
  }
}

export const AURAS: Record<PersonaPartId<"aura">, Aura> = {
  none: {},
  sparks: { fx: sparks },
  orbit: {
    back: (f) => orbiters(f, false),
    front: (f) => orbiters(f, true),
    fx: (f) => {
      for (let a = 0; a < Math.PI * 2; a += 0.14) {
        const [x, y] = orbitAt(f, a);
        f.r.putEmpty(Math.round(x), Math.round(y), Role.Fx);
      }
    },
  },
  stars: { fx: stars },
  flames: { back: flames, fx: embers },
  bubbles: { fx: bubbles },
  glitch: {},
  rings: { fx: rings },
  nebula: { fx: nebula },
};

/**
 * A broken signal, applied to the finished frame: red and glow fringes along bands of the outline,
 * stray blocks, and a few times a second some slices of the picture slip sideways.
 */
export function glitchAura(f: Frame): void {
  const { r, t } = f;
  const tick = Math.floor(t * 8);
  const src = r.buf.slice();
  const at = (x: number, y: number) => (x >= 0 && x < GRID ? (src[y * GRID + x] ?? 0) : 0);
  for (let y = 0; y < GRID; y += 1) {
    const band = hash((y >> 1) * 13 + Math.floor(t * 3) * 5);
    if (band < 0.45) continue;
    for (let x = 0; x < GRID; x += 1) {
      if (at(x, y)) continue;
      if (at(x + 1, y) === Role.Ink) r.put(x, y, Role.Red);
      else if (at(x - 1, y) === Role.Ink) r.put(x, y, Role.Eye);
    }
  }
  for (let i = 0; i < 3; i += 1) {
    const seed = tick * 11 + i * 5;
    const x = Math.round(f.cx + (hash(seed) - 0.5) * (f.side * 2 + 16));
    const y = Math.round(f.cy + (hash(seed + 1) - 0.5) * 40);
    for (let k = 0; k < 2 + Math.floor(hash(seed + 2) * 4); k += 1) r.putEmpty(x + k, y, i ? Role.Fx : Role.White);
  }
  if (hash(tick) < 0.45) return;
  const slipped = r.buf.slice();
  for (let i = 0; i < 3; i += 1) {
    const seed = tick * 17 + i * 3;
    const y0 = Math.floor(f.top + hash(seed) * (f.bottom - f.top));
    const shift = Math.round((hash(seed + 1) - 0.5) * 10);
    for (let y = y0; y < y0 + 1 + Math.floor(hash(seed + 2) * 4); y += 1)
      for (let x = 0; x < GRID; x += 1) {
        const from = x - shift;
        const v = from >= 0 && from < GRID && y >= 0 && y < GRID ? (slipped[y * GRID + from] ?? 0) : 0;
        if (y >= 0 && y < GRID) r.buf[y * GRID + x] = v === Role.Shadow ? Role.None : v;
      }
  }
}
