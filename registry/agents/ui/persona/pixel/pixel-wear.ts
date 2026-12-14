// Copied from Myne (packages/ui/src/lib/persona/wear.ts), Leo's own code.
import type { PersonaPart as PersonaPartId } from "../types";

import type { Frame } from "./pixel-frame";
import {
  BODY,
  EYE_RAMP,
  GOLD,
  GRID,
  INK_RAMP,
  METAL,
  PINK_RAMP,
  Role,
  type RoleMap,
  SEC,
  taper,
  WHITE,
} from "./pixel-raster";

/** Fills a dome (half-ellipse) sitting on the head — caps, beanies, helmets. */
function dome(f: Frame, halfW: number, from: number, to: number, base: number, ramp: typeof SEC, lit = 0.6) {
  const { r, cx } = f;
  for (let y = from; y <= to; y += 1) {
    const k = (y - base) / (base - from);
    const hw = Math.round(halfW * Math.sqrt(Math.max(0, 1 - k * k)));
    for (let x = cx - hw; x <= cx + hw; x += 1) r.put(x, y, r.dith(x, y, lit - ((x - cx) / halfW) * 0.4, ramp));
  }
}

/** Half-width of the head a few rows below its top: where a hat's brim lands. */
const headWidth = (f: Frame) => f.halfAt(f.shape.top + 4) + 1;

/** How many cells each hat rises above the head: what a head crop has to leave room for. */
export const HAT_RISE: Record<PersonaPartId<"hat">, number> = {
  none: 0,
  antenna: 10,
  twin: 9,
  propeller: 6,
  cap: 6,
  beanie: 11,
  tophat: 11,
  crown: 11,
  party: 16,
  cowboy: 8,
  wizard: 17,
  chef: 14,
  headphones: 3,
  cat: 6,
  bunny: 12,
  bear: 3,
  sprout: 10,
  halo: 9,
  horns: 3,
  beret: 7,
  viking: 9,
  bow: 4,
  flower: 5,
  mohawk: 6,
  helmet: 3,
  hood: 8,
};

export const HATS: Record<PersonaPartId<"hat">, (f: Frame) => void> = {
  none: () => {},
  antenna: ({ r, cx, top, state }) => {
    r.line(cx, top, cx, top - 6, Role.MetalDark);
    r.sphere(cx, top - 8, 2, state === "listen" ? EYE_RAMP : SEC);
  },
  twin: ({ r, cx, top, state, t }) => {
    for (const s of [-1, 1]) {
      r.line(cx + s * 4, top + 1, cx + s * 8, top - 6, Role.MetalDark);
      r.sphere(cx + s * 8, top - 7, 1.6, SEC);
      if (state === "listen") r.put(cx + s * 8, top - 7, Math.floor(t * 6) % 2 ? Role.White : Role.Eye);
    }
  },
  propeller: ({ r, cx, top, t, state }) => {
    r.line(cx, top, cx, top - 3, Role.MetalDark);
    const spin = state === "idle" ? 6 : state === "think" ? 16 : 10;
    const frame = Math.floor(t * spin) % 3;
    const w = [8, 4, 1][frame] ?? 8;
    for (let x = -w; x <= w; x += 1) r.put(cx + x, top - 5, x < 0 ? Role.Sec : Role.SecLight);
    if (frame === 2) {
      r.put(cx, top - 6, Role.Sec);
      r.put(cx, top - 4, Role.Sec);
    }
    r.put(cx, top - 5, Role.Gold);
  },
  cap: (f) => {
    const w = headWidth(f);
    dome(f, w, f.top - 5, f.top + 3, f.top + 3, SEC);
    f.r.rect(f.cx, f.top + 3, w + 7, 2, Role.SecDark);
    f.r.put(f.cx, f.top - 6, Role.SecLight);
  },
  beanie: (f) => {
    const w = headWidth(f);
    dome(f, w, f.top - 6, f.top + 3, f.top + 4, SEC, 0.55);
    for (let y = f.top + 2; y <= f.top + 4; y += 1) {
      const hw = f.halfAt(y - f.cy) + 1;
      for (let x = f.cx - hw; x <= f.cx + hw; x += 1) f.r.put(x, y, x % 2 ? Role.SecLight : Role.Sec);
    }
    f.r.sphere(f.cx, f.top - 8, 2.6, WHITE);
  },
  tophat: ({ r, cx, top }) => {
    r.rect(cx - 11, top, 23, 2, Role.Ink);
    for (let y = top - 11; y < top; y += 1) {
      for (let x = cx - 7; x <= cx + 7; x += 1)
        r.put(x, y, y >= top - 3 ? Role.Sec : r.dith(x, y, 0.3 - (x - cx) * 0.04, INK_RAMP));
    }
  },
  crown: ({ r, cx, top }) => {
    for (let y = top - 3; y <= top + 1; y += 1)
      for (let x = cx - 9; x <= cx + 9; x += 1) r.put(x, y, r.dith(x, y, 0.6 - (x - cx) * 0.03, GOLD));
    for (const px of [-9, -4, 0, 4, 9]) {
      const h = px === 0 ? 7 : 5;
      for (let k = 0; k < h; k += 1)
        for (let i = -1; i <= 1; i += 1) if (Math.abs(i) <= (h - k) / 2.5) r.put(cx + px + i, top - 4 - k, Role.Gold);
    }
    r.put(cx, top - 1, Role.Pink);
    r.put(cx - 5, top - 1, Role.Eye);
    r.put(cx + 5, top - 1, Role.Eye);
  },
  party: ({ r, cx, top }) => {
    for (let k = 0; k < 14; k += 1) {
      const w = Math.round(7 * (1 - k / 14));
      for (let x = -w; x <= w; x += 1) r.put(cx + x, top + 1 - k, ((x + k) >> 1) % 2 ? Role.Sec : Role.SecLight);
    }
    r.sphere(cx, top - 14, 1.8, GOLD);
  },
  cowboy: ({ r, cx, top }) => {
    for (let x = -19; x <= 19; x += 1) {
      const y = top + 1 - Math.round(Math.max(0, Math.abs(x) - 12) * 0.45);
      r.put(cx + x, y, Role.SecDark);
      r.put(cx + x, y + 1, Role.SecDark);
    }
    for (let y = top - 7; y <= top; y += 1) {
      for (let x = cx - 8; x <= cx + 8; x += 1) {
        if (y === top - 7 && Math.abs(x - cx) < 2) continue;
        r.put(x, y, r.dith(x, y, 0.55 - (x - cx) * 0.04, SEC));
      }
    }
    r.rect(cx - 8, top - 1, 17, 1, Role.Ink);
  },
  wizard: ({ r, cx, top }) => {
    for (let k = 0; k < 18; k += 1) {
      const w = Math.round(10 * (1 - k / 18));
      const lean = Math.round((k / 18) ** 2 * 7);
      for (let x = -w; x <= w; x += 1) r.put(cx + x + lean, top + 1 - k, r.dith(cx + x, top - k, 0.45 - x * 0.05, SEC));
    }
    r.rect(cx - 12, top + 1, 25, 2, Role.SecDark);
    r.sprite(cx - 3, top - 7, [".#.", "###", ".#."], { "#": Role.Gold });
    r.put(cx + 4, top - 12, Role.Gold);
  },
  chef: ({ r, cx, top }) => {
    for (const [ox, oy, rad] of [
      [-6, -7, 4.5],
      [0, -9, 5],
      [6, -7, 4.5],
    ] as const)
      r.sphere(cx + ox, top + oy, rad, WHITE);
    for (let y = top - 4; y <= top; y += 1)
      for (let x = cx - 8; x <= cx + 8; x += 1) r.put(x, y, r.dith(x, y, 0.85 - (x - cx) * 0.03, WHITE));
  },
  headphones: ({ r, cx, cy, top, side, fy, state }) => {
    const rx = side + 1;
    for (let a = Math.PI; a <= Math.PI * 2; a += 0.04)
      r.put(cx + Math.cos(a) * rx, cy - 2 + Math.sin(a) * (cy - 2 - top + 3), Role.MetalDark);
    for (const s of [-1, 1]) {
      for (let y = fy - 4; y <= fy + 4; y += 1)
        for (let i = 0; i < 4; i += 1) r.put(cx + s * (side - 1 + i), y, r.dith(cx + s * i, y, 0.55 - i * 0.08, SEC));
    }
    if (state === "listen") {
      r.put(cx + side + 4, fy - 6, Role.Eye);
      r.put(cx + side + 5, fy - 7, Role.Eye);
    }
  },
  cat: ({ r, cx, top }) => {
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k += 1) {
        const w = Math.round((9 - k) / 2.4);
        for (let i = -w; i <= w; i += 1)
          r.put(cx + s * 9 + i + s * Math.round(k * 0.2), top + 3 - k, r.dith(cx + i, top - k, 0.5 - s * 0.2, BODY));
      }
      for (let k = 1; k < 5; k += 1) r.put(cx + s * 9 + s * Math.round(k * 0.2), top + 2 - k, Role.Pink);
    }
  },
  bunny: ({ r, cx, top, state }) => {
    for (const s of [-1, 1]) {
      const flop = s > 0 && state !== "listen" ? 3 : 0;
      for (let k = 0; k < 14; k += 1) {
        const off = k > 8 ? Math.round(((k - 8) * flop) / 6) * s : 0;
        for (let i = -2; i <= 2; i += 1)
          if (Math.abs(i) < 2 || (k > 1 && k < 12))
            r.put(cx + s * 5 + i + off, top + 2 - k, r.dith(cx + i, top - k, 0.55 - i * 0.1, BODY));
        if (k > 2 && k < 11) r.put(cx + s * 5 + off, top + 2 - k, Role.Pink);
      }
    }
  },
  bear: ({ r, cx, top }) => {
    for (const s of [-1, 1]) {
      r.sphere(cx + s * 10, top + 2, 4.2, BODY);
      r.disc(cx + s * 10, top + 2, 1.6, Role.BodyDark);
    }
  },
  sprout: ({ r, cx, top, t }) => {
    const sway = Math.round(Math.sin(t * 2));
    r.line(cx, top, cx + sway, top - 6, Role.LeafDark);
    for (const [ox, oy, s] of [
      [-4, -7, -1],
      [4, -8, 1],
    ] as const) {
      for (let i = 0; i < 5; i += 1) {
        for (let j = -1; j <= 1; j += 1) {
          if (Math.abs(j) > (i === 0 || i === 4 ? 0 : 1)) continue;
          r.put(cx + sway + ox + s * (i - 2), top + oy + j, j < 0 ? Role.Leaf : Role.LeafDark);
        }
      }
    }
  },
  halo: ({ r, cx, top, t }) => {
    const y = top - 6 + Math.round(Math.sin(t * 2.5));
    r.ring(cx, y, 8, 2, Role.Gold);
    r.put(cx - 3, y - 2, Role.FlameLight);
    r.put(cx + 3, y - 2, Role.FlameLight);
  },
  horns: ({ r, cx, top }) => {
    for (const s of [-1, 1]) {
      for (let k = 0; k < 6; k += 1) {
        for (let i = 0; i <= Math.round((6 - k) / 2.5); i += 1)
          r.put(
            cx + s * (8 + Math.round(k * 0.6)) + s * i,
            top + 3 - k,
            r.dith(cx + i, top - k, 0.85 - k * 0.08, WHITE),
          );
      }
    }
  },
  beret: ({ r, cx, top }) => {
    for (let y = top - 3; y <= top + 2; y += 1) {
      const k = (y - (top - 0.5)) / 3;
      const hw = Math.round(15 * Math.sqrt(Math.max(0, 1 - k * k)));
      for (let x = cx + 2 - hw; x <= cx + 2 + hw; x += 1) r.put(x, y, r.dith(x, y, 0.45 - (x - cx) * 0.03, SEC));
    }
    r.line(cx + 2, top - 4, cx + 3, top - 6, Role.SecDark);
  },
  viking: (f) => {
    const { r, cx, top } = f;
    const w = headWidth(f);
    dome(f, w, top - 6, top + 3, top + 3, METAL, 0.7);
    r.rect(cx - w, top + 2, 2 * w + 1, 2, Role.GoldDark);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 8; k += 1) {
        for (let i = 0; i <= Math.round((8 - k) / 3); i += 1)
          r.put(
            cx + s * (w - 1 + Math.round(k * 0.5)) + s * i,
            top - 1 - k + Math.round(Math.max(0, 4 - k) * 0.6),
            Role.White,
          );
      }
    }
  },
  bow: ({ r, cx, top }) =>
    r.sprite(cx + 5, top - 1, ["ss...ss", "slss.ls", ".sdddss", "slss.ls", "ss...ss"], {
      s: Role.Sec,
      l: Role.SecLight,
      d: Role.SecDark,
    }),
  flower: ({ r, cx, top }) => {
    const x = cx + 6;
    const y = top - 2;
    for (const [ox, oy] of [
      [0, -2],
      [2, 0],
      [0, 2],
      [-2, 0],
    ] as const)
      r.sphere(x + ox, y + oy, 1.6, PINK_RAMP);
    r.disc(x, y, 1, Role.Gold);
    r.line(x, y + 3, x - 1, y + 5, Role.LeafDark);
  },
  mohawk: ({ r, cx, top, t }) => {
    for (let k = -6; k <= 6; k += 1) {
      const h = Math.round(6 - Math.abs(k) * 0.5 + Math.sin(t * 3 + k) * 0.6);
      for (let j = 0; j < h; j += 1)
        r.put(cx + k, top + 1 - j + Math.round(Math.abs(k) * 0.4), j % 3 === 0 ? Role.SecDark : Role.Sec);
    }
  },
  helmet: (f) => {
    // A hard shell following the head down to the brow, cheek guards lower, a stripe over the crown.
    const { r, cx, cy, shape, t } = f;
    const brow = f.ey - 4;
    const cheek = Math.round(f.fw * 0.5) - 1;
    for (let y = f.top - 3; y <= f.ey + 4; y += 1) {
      for (let x = 0; x < GRID; x += 1) {
        const dx = x - cx;
        const d = shape.sdf(dx, y - cy, t);
        if (d > 1.7 || (y > brow && Math.abs(dx) < cheek)) continue;
        const edge = d > 0.7 || y === f.ey + 4 || (y === brow && Math.abs(dx) < cheek) || Math.abs(dx) === cheek;
        if (Math.abs(dx) <= 1 && y <= brow) r.put(x, y, dx === 1 ? Role.MetalLight : Role.White);
        else if (edge && y >= brow) r.put(x, y, Role.SecDark);
        else r.put(x, y, r.dith(x, y, 0.62 - (dx / shape.side) * 0.45 - ((y - f.top) / shape.h) * 0.25, SEC));
      }
    }
    for (const s of [-1, 1]) r.put(cx + s * (cheek + 2), f.ey + 2, Role.Gold);
  },
  hood: (f) => {
    // Cloth wrapped round the head and open on the face, its inside in shadow, a peak falling back.
    const { r, cx, cy, shape, t } = f;
    const open = (x: number, y: number) => ((x - cx) / (f.fw * 0.5 + 1)) ** 2 + ((y - f.fy - 1) / 8) ** 2;
    for (let k = 0; k < 6; k += 1) {
      const w = Math.round((6 - k) / 1.5);
      for (let i = -w; i <= w; i += 1)
        r.put(cx + 2 + i + Math.round(k * 0.7), f.top - 2 - k, r.dith(cx + i, f.top - k, 0.5 - i * 0.12, SEC));
    }
    const hem = Math.min(f.my + 4, cy + Math.round(shape.bottom * 0.5));
    for (let y = f.top - 3; y <= hem; y += 1) {
      for (let x = 0; x < GRID; x += 1) {
        const dx = x - cx;
        if (shape.sdf(dx, y - cy, t) > 2.6) continue;
        const o = open(x, y);
        if (o <= 1) continue;
        const fold = y === hem || (x + y * 2) % 9 === 0;
        r.put(x, y, o < 1.35 ? Role.SecDark : r.dith(x, y, 0.58 - (dx / shape.side) * 0.4 - (fold ? 0.3 : 0), SEC));
      }
    }
  },
};

/* ── neck ─────────────────────────────────────────────────────────────── */

/** Under the mouth when the body is tall enough, otherwise just above the bottom. */
const neckY = (f: Frame) => (f.inBody(f.cx, f.my + 5) ? f.my + 4 : f.bottom - 4);
const NECK_MAP: RoleMap = {
  s: Role.Sec,
  d: Role.SecDark,
  l: Role.SecLight,
  g: Role.Gold,
  w: Role.White,
  e: Role.Eye,
  i: Role.Ink,
};

/** The one neck piece drawn BEHIND the body. */
export function drawNeckBack(f: Frame): void {
  if (f.look.neck !== "cape") return;
  const { r, cx, cy, side, t, bottom } = f;
  for (let y = cy - 2; y <= bottom + 3; y += 1) {
    const w = side + 2 + Math.round((y - cy) * 0.25) + Math.round(Math.sin(t * 3 + y * 0.4));
    for (let x = cx - w; x <= cx + w; x += 1) r.put(x, y, r.dith(x, y, 0.45 - ((x - cx) / w) * 0.25, SEC));
  }
}

export const NECK: Record<PersonaPartId<"neck">, (f: Frame) => void> = {
  none: () => {},
  cape: (f) => f.r.sprite(f.cx, neckY(f), ["#.#", ".#."], { "#": Role.Gold }),
  bowtie: (f) => f.r.sprite(f.cx, neckY(f), ["s.....s", "ll...ss", "sssdsss", "ss...ss", "s.....s"], NECK_MAP),
  tie: (f) => {
    const ny = neckY(f);
    f.r.sprite(f.cx, ny, ["dddd", ".ds."], NECK_MAP);
    for (let k = 0; k < 6; k += 1) {
      const w = k < 5 ? 1 : 0;
      for (let i = -w; i <= w; i += 1) f.r.put(f.cx + i, ny + 2 + k, k % 2 ? Role.SecLight : Role.Sec);
    }
  },
  scarf: (f) => {
    const { r, cx, cy, t } = f;
    const ny = neckY(f);
    for (let y = ny; y <= ny + 2; y += 1) {
      const hw = f.halfAt(y - cy) + 1;
      for (let x = cx - hw; x <= cx + hw; x += 1) r.put(x, y, ((x + y) >> 1) % 2 ? Role.Sec : Role.SecLight);
    }
    const tx = cx + 5 + Math.round(Math.sin(t * 3));
    for (let y = ny + 3; y < ny + 8; y += 1) {
      r.put(tx, y, Role.Sec);
      r.put(tx + 1, y, Role.SecDark);
    }
    r.put(tx, ny + 8, Role.SecLight);
    r.put(tx + 1, ny + 8, Role.SecLight);
  },
  collar: (f) => {
    const ny = neckY(f);
    for (let y = ny; y <= ny + 1; y += 1) {
      const hw = f.halfAt(y - f.cy);
      for (let x = f.cx - hw; x <= f.cx + hw; x += 1) f.r.put(x, y, y === ny ? Role.SecLight : Role.SecDark);
    }
    f.r.sphere(f.cx, ny + 3, 1.8, GOLD);
    f.r.put(f.cx, ny + 4, Role.GoldDark);
  },
  medal: (f) => {
    const ny = neckY(f);
    f.r.line(f.cx - 4, ny, f.cx, ny + 4, Role.Sec);
    f.r.line(f.cx + 4, ny, f.cx, ny + 4, Role.SecDark);
    f.r.sphere(f.cx, ny + 6, 2.2, GOLD);
    f.r.put(f.cx, ny + 6, Role.GoldDark);
  },
  badge: (f) => {
    const ny = neckY(f);
    f.r.sprite(f.cx + 5, ny + 2, ["wwwwwww", "weeeeew", "wiw.iiw", "wwwwwww"], NECK_MAP);
    f.r.put(f.cx + 5, ny - 1, Role.MetalDark);
  },
  necklace: (f) => {
    const ny = neckY(f);
    for (let x = -6; x <= 6; x += 2) f.r.put(f.cx + x, ny + Math.round((1 - (x / 6) ** 2) * 2), Role.Gold);
    f.r.sphere(f.cx, ny + 4, 1.4, EYE_RAMP);
  },
};

/* ── hands ────────────────────────────────────────────────────────────── */

export const HANDS: Record<PersonaPartId<"hands">, (f: Frame) => void> = {
  none: () => {},
  wings: ({ r, cx, cy, side, t, state }) => {
    const up = Math.floor(t * (state === "speak" ? 10 : 5)) % 2 === 1;
    const rows = up ? ["..##", ".###", "####", "###.", "#..."] : ["....", "####", "####", ".###", "..##"];
    for (const s of [-1, 1]) {
      const x = cx + s * (side + 1);
      r.sprite(s < 0 ? x - 4 : x + 1, cy - 3, rows, { "#": Role.SecLight }, { corner: true, flip: s < 0 });
      for (let k = 0; k < 3; k += 1) r.put(x + s * (1 + k), cy + (up ? 0 : 1), Role.Sec);
    }
  },
  nubs: (f) => eachHand(f, (hx, hy) => f.r.sphere(hx, hy, 2, BODY)),
  tiny: (f) => eachHand(f, (hx, hy) => f.r.sphere(hx, hy, 1.2, BODY)),
  gloves: (f) =>
    eachHand(f, (hx, hy, right) => {
      f.r.sphere(hx, hy, 2.3, WHITE);
      f.r.put(hx + (right ? -2 : 2), hy - 2, Role.White);
    }),
  arms: (f) =>
    eachHand(f, (hx, hy, _right, sx, sy) => {
      f.r.line(sx, sy, hx, hy, Role.Ink);
      f.r.sphere(hx, hy, 2, BODY);
    }),
  robot: (f) =>
    eachHand(f, (hx, hy, _right, sx, sy) => {
      f.r.line(sx, sy, hx, hy, Role.MetalDark);
      f.r.line(sx, sy + 1, hx, hy + 1, Role.MetalLight);
      f.r.sprite(hx, hy, ["#.#", "#.#", "###"], { "#": Role.MetalLight });
    }),
  claws: (f) =>
    eachHand(f, (hx, hy, _right, sx, sy) => {
      f.r.line(sx, sy, hx, hy, Role.MetalDark);
      f.r.sprite(hx, hy - 1, ["##.##", "#...#", "##.##"], {
        "#": Role.MetalDark,
      });
    }),
  tentacles: (f) =>
    eachHand(f, (hx, hy, right, sx, sy) => {
      // From the shoulder to where the hand would be, bowing out, waving, and curling past it.
      const s = right ? 1 : -1;
      const beat = f.t * 3.2 + (right ? 1.7 : 0);
      const len = Math.hypot(hx - sx, hy - sy) || 1;
      const nx = -(hy - sy) / len;
      const ny = (hx - sx) / len;
      const path = (q: number): readonly [number, number] => {
        const bow = Math.sin(q * Math.PI) * 2.5 * s + Math.sin(beat + q * 4) * 1.8 * q;
        const curl = Math.max(0, q - 0.75) * 4;
        return [
          sx + (hx + s * 4 - sx) * q + nx * bow - s * curl * curl * 2,
          sy + (hy + 3 - sy) * q + ny * bow - curl * 4,
        ];
      };
      taper(f.r, path, 2.3, 0.8, BODY, 32);
      for (const q of [0.35, 0.55, 0.75]) {
        const [px, py] = path(q);
        f.r.put(px, py + 1, Role.SecLight);
      }
    }),
};

function eachHand(f: Frame, draw: (hx: number, hy: number, right: boolean, sx: number, sy: number) => void) {
  draw(f.handL[0], f.handL[1], false, f.cx - f.side + 1, f.cy + 2);
  draw(f.handR[0], f.handR[1], true, f.cx + f.side - 1, f.cy + 2);
}

/* ── held items (anchored to the right hand) ──────────────────────────── */

const ITEM_MAP: RoleMap = {
  w: Role.White,
  m: Role.MetalLight,
  d: Role.MetalDark,
  s: Role.Sec,
  S: Role.SecLight,
  D: Role.SecDark,
  g: Role.Gold,
  G: Role.GoldDark,
  i: Role.Ink,
  p: Role.Pink,
  e: Role.Eye,
};

export const ITEMS: Record<PersonaPartId<"item">, (f: Frame) => void> = {
  none: () => {},
  mug: ({ r, handR: [ax, ay], t }) => {
    r.sprite(ax, ay - 4, ["wwwwm.", "wsswmm", "wwwwm.", "wwwwm.", ".wwm.."], ITEM_MAP, { corner: true });
    const puff = Math.floor(t * 3) % 2;
    r.put(ax + 1 + puff, ay - 6, Role.MetalLight);
    r.put(ax + 2 - puff, ay - 8, Role.MetalLight);
  },
  book: ({ r, handR: [ax, ay] }) =>
    r.sprite(ax - 2, ay - 7, ["DssssSw", "DsSSSsw", "DssssSw", "DsSSssw", "DssssSw", "DssssSw", "DDDDDDw"], ITEM_MAP, {
      corner: true,
    }),
  wrench: ({ r, handR: [ax, ay] }) => {
    r.line(ax, ay, ax + 4, ay - 6, Role.MetalLight);
    r.sprite(ax + 5, ay - 8, ["m.m", "mmm", ".m."], ITEM_MAP);
  },
  wand: ({ r, handR: [ax, ay], t }) => {
    r.line(ax, ay, ax + 3, ay - 7, Role.Ink);
    const tw = Math.floor(t * 4) % 2;
    r.sprite(ax + 3, ay - 9, [".g.", "ggg", ".g."], ITEM_MAP);
    r.put(ax + 6, ay - 11 + tw, Role.FlameLight);
    r.put(ax, ay - 10 - tw, Role.FlameLight);
  },
  flag: ({ r, handR: [ax, ay], t }) => {
    r.line(ax + 1, ay + 1, ax + 1, ay - 12, Role.MetalLight);
    for (let i = 0; i < 7; i += 1) {
      const wave = Math.round(Math.sin(t * 5 + i * 0.8) * 0.8);
      for (let j = 0; j < 4; j += 1) r.put(ax + 2 + i, ay - 12 + j + wave, j < 2 ? Role.Sec : Role.SecLight);
    }
  },
  balloon: ({ r, handR: [ax, ay], t }) => {
    const b = Math.round(Math.sin(t * 1.8));
    for (let k = 0; k < 9; k += 1) r.put(ax + Math.round(Math.sin(k * 0.6)), ay - k, Role.Ink);
    r.ellipse(ax + 1, ay - 14 + b, 3.5, 4.5, SEC);
    r.put(ax, ay - 16 + b, Role.White);
    r.put(ax + 1, ay - 9 + b, Role.SecDark);
  },
  clipboard: ({ r, handR: [ax, ay] }) =>
    r.sprite(ax - 2, ay - 7, ["..dd..", "GwwwwG", "GiiiwG", "GwwwwG", "GiiwwG", "GwwwwG", "GGGGGG"], ITEM_MAP, {
      corner: true,
    }),
  popcorn: ({ r, handR: [ax, ay] }) =>
    r.sprite(ax - 2, ay - 8, [".w.gw.", "wgwwgw", "pwpwpw", "pwpwpw", "pwpwpw", ".wpwp."], ITEM_MAP, { corner: true }),
  magnifier: ({ r, handR: [ax, ay] }) => {
    r.line(ax, ay, ax + 2, ay - 3, Role.MetalDark);
    r.ring(ax + 4, ay - 6, 2.8, 2.8, Role.MetalLight);
    r.put(ax + 3, ay - 7, Role.White);
  },
  pencil: ({ r, handR: [ax, ay] }) => {
    for (let k = 0; k < 8; k += 1) {
      const tip = k < 1 ? Role.Ink : k < 2 ? Role.FlameLight : k < 7 ? Role.Gold : Role.Pink;
      r.put(ax + k * 0.6, ay - k, tip);
      r.put(ax + 1 + k * 0.6, ay - k, k >= 2 && k < 7 ? Role.GoldDark : tip);
    }
  },
  coin: ({ r, handR: [ax, ay], t }) => {
    const w = [2.6, 1.6, 0.6, 1.6][Math.floor(t * 4) % 4] ?? 2.6;
    r.ellipse(ax + 1, ay - 4, w, 2.6, GOLD);
  },
  letter: ({ r, handR: [ax, ay] }) =>
    r.sprite(ax - 2, ay - 6, ["wwwwwww", "mwwwwwm", "wmwwwmw", "wwmpmww", "wwwwwww"], ITEM_MAP, { corner: true }),
  calendar: ({ r, handR: [ax, ay] }) =>
    r.sprite(ax - 2, ay - 7, [".d..d.", "ssssss", "wwwwww", "wiwiwi", "wwwwww", "wiwpwi", "wwwwww"], ITEM_MAP, {
      corner: true,
    }),
  flower: ({ r, handR: [ax, ay] }) => {
    r.line(ax, ay, ax + 1, ay - 7, Role.LeafDark);
    r.put(ax - 1, ay - 4, Role.Leaf);
    for (const [ox, oy] of [
      [0, -2],
      [2, 0],
      [0, 2],
      [-2, 0],
    ] as const)
      r.sphere(ax + 1 + ox, ay - 9 + oy, 1.4, PINK_RAMP);
    r.put(ax + 1, ay - 9, Role.Gold);
  },
};
