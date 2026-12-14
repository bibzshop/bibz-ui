// Copied from Myne (packages/ui/src/lib/persona/body.ts), Leo's own code.
import type { PersonaPart as PersonaPartId } from "../types";

import type { Frame, PixelShape } from "./pixel-frame";
import { BODY, GRID, METAL, Role, SEC, taper } from "./pixel-raster";

const sdfRoundRect = (x: number, y: number, hw: number, hh: number, rad: number) => {
  const qx = Math.abs(x) - hw + rad;
  const qy = Math.abs(y) - hh + rad;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
};
const sdfEllipse = (x: number, y: number, rx: number, ry: number) =>
  (Math.hypot(x / rx, y / ry) - 1) * Math.min(rx, ry);

export const SHAPES: Record<PersonaPartId<"shape">, PixelShape> = {
  round: {
    sdf: (x, y) => Math.hypot(x, y) - 15,
    top: -15,
    bottom: 15,
    side: 15,
    h: 15,
    faceY: -1,
    faceW: 22,
  },
  blob: {
    sdf: (x, y, t) => {
      const a = Math.atan2(y, x);
      return Math.hypot(x, y) - (15 + 1.4 * Math.sin(3 * a + t * 1.7) + 0.8 * Math.sin(5 * a - t * 2.3));
    },
    top: -16,
    bottom: 16,
    side: 15,
    h: 15,
    faceY: -1,
    faceW: 22,
  },
  egg: {
    sdf: (x, y) => sdfEllipse(x, y, 13, 17),
    top: -17,
    bottom: 17,
    side: 13,
    h: 17,
    faceY: -3,
    faceW: 20,
  },
  box: {
    sdf: (x, y) => sdfRoundRect(x, y, 16, 14, 5),
    top: -14,
    bottom: 14,
    side: 16,
    h: 14,
    faceY: -2,
    faceW: 24,
  },
  tv: {
    sdf: (x, y) => sdfRoundRect(x, y, 19, 12, 3),
    top: -12,
    bottom: 12,
    side: 19,
    h: 12,
    faceY: -1,
    faceW: 28,
  },
  capsule: {
    sdf: (x, y) => sdfRoundRect(x, y, 12, 17, 11),
    top: -17,
    bottom: 17,
    side: 12,
    h: 17,
    faceY: -5,
    faceW: 18,
  },
  bean: {
    sdf: (x, y) => Math.min(Math.hypot(x, y + 4) - 13, sdfEllipse(x, y - 6, 15, 10)),
    top: -17,
    bottom: 16,
    side: 15,
    h: 16,
    faceY: -5,
    faceW: 20,
  },
  ghost: {
    sdf: (x, y, t) =>
      y < -2
        ? Math.hypot(x, y + 2) - 14
        : Math.max(Math.abs(x) - 14, y - (13 + Math.round(Math.sin(x * 0.55 + t * 4) * 1.5))),
    top: -16,
    bottom: 14,
    side: 14,
    h: 15,
    faceY: -3,
    faceW: 20,
  },
  pear: {
    sdf: (x, y) => Math.min(Math.hypot(x, y + 7) - 10, sdfEllipse(x, y - 5, 16, 11)),
    top: -17,
    bottom: 16,
    side: 16,
    h: 16,
    faceY: -6,
    faceW: 18,
  },
  dome: {
    sdf: (x, y) => (y < 0 ? Math.hypot(x, y) - 16 : Math.max(Math.abs(x) - 16, y - 11)),
    top: -16,
    bottom: 11,
    side: 16,
    h: 14,
    faceY: -3,
    faceW: 24,
  },
};

export function drawBody(f: Frame): void {
  const { r, shape, cx, cy, t } = f;
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const d = shape.sdf(dx, dy, t);
      if (d > 0) continue;
      // A rounded bevel from the silhouette inward, plus a top-left key light.
      const depth = Math.min(1, -d / 6);
      const bevel = Math.sqrt(depth * (2 - depth));
      const v = 0.12 + 0.62 * bevel + 0.42 * ((-dx / shape.side) * 0.45 - (dy / shape.h) * 0.6);
      r.put(x, y, r.dith(x, y, v, BODY));
    }
  }
}

const isBodyRole = (v: number) => v === Role.BodyDark || v === Role.Body || v === Role.BodyLight;
const SMALL_HEART = ["##.##", "#####", ".###.", "..#.."];

export const PATTERNS: Record<PersonaPartId<"pattern">, (f: Frame) => void> = {
  plain: () => {},
  stripes: ({ r, cy }) => {
    for (let y = 0; y < GRID; y += 1) {
      if ((((y - cy) % 6) + 6) % 6 >= 2) continue;
      for (let x = 0; x < GRID; x += 1) {
        const v = r.get(x, y);
        if (isBodyRole(v))
          r.put(x, y, v === Role.BodyDark ? Role.SecDark : v === Role.BodyLight ? Role.SecLight : Role.Sec);
      }
    }
  },
  checker: ({ r }) => {
    for (let y = 0; y < GRID; y += 1) {
      for (let x = 0; x < GRID; x += 1) {
        const v = r.get(x, y);
        if (isBodyRole(v) && ((x >> 2) + (y >> 2)) & 1) r.put(x, y, v === Role.BodyDark ? Role.Body : Role.BodyLight);
      }
    }
  },
  spots: (f) => {
    for (const [ox, oy, rad] of [
      [-8, 5, 2.6],
      [7, 9, 2],
      [9, -5, 1.6],
      [-3, 12, 1.6],
      [-10, -4, 1.4],
    ] as const) {
      if (f.inBody(f.cx + ox, f.cy + oy)) f.r.sphere(f.cx + ox, f.cy + oy, rad, SEC);
    }
  },
  belly: (f) => {
    const { r, cx, cy, shape, t } = f;
    const by = cy + Math.round(shape.bottom * 0.5) - 1;
    for (let y = by - 3; y <= by + 3; y += 1) {
      for (let x = cx - 5; x <= cx + 5; x += 1) {
        const corner = Math.abs(x - cx) === 5 && Math.abs(y - by) === 3;
        if (!corner && f.inBody(x, y)) r.put(x, y, Role.Ink);
      }
    }
    r.sprite(cx, by, Math.sin(t * 6) > 0 ? SMALL_HEART : ["#.#", "###", ".#."], { "#": Role.Eye });
  },
  bolts: (f) => {
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      const x = f.cx + sx * (f.side - 4);
      const y = f.cy + sy * (f.shape.h - 5);
      if (!f.inBody(x, y)) continue;
      f.r.put(x, y, Role.MetalLight);
      f.r.put(x + 1, y + 1, Role.MetalDark);
    }
  },
  seam: ({ r, cx, cy, shape }) => {
    for (let y = cy + shape.top; y <= cy + shape.bottom; y += 1)
      if (isBodyRole(r.get(cx, y))) r.put(cx, y, Role.BodyDark);
    for (let y = cy + shape.top + 3; y < cy + shape.bottom; y += 4) {
      if (isBodyRole(r.get(cx + 2, y))) {
        r.put(cx + 2, y, Role.MetalLight);
        r.put(cx - 2, y, Role.MetalLight);
      }
    }
  },
  stars: (f) => {
    for (const [ox, oy] of [
      [-9, 6],
      [8, 10],
      [10, -7],
      [-4, 13],
      [-11, -6],
    ] as const) {
      if (f.inBody(f.cx + ox, f.cy + oy))
        f.r.sprite(f.cx + ox, f.cy + oy, [".#.", "###", ".#."], {
          "#": Role.Gold,
        });
    }
  },
  heart: (f) => f.r.sprite(f.cx + 6, f.cy + Math.round(f.shape.bottom * 0.55), SMALL_HEART, { "#": Role.Pink }),
  number: (f) => {
    const y = f.cy + Math.round(f.shape.bottom * 0.55);
    f.r.sprite(f.cx + 5, y, ["###", "#.#", "#.#", "#.#", "###"], {
      "#": Role.White,
    });
    f.r.sprite(f.cx + 9, y, [".#.", "##.", ".#.", ".#.", "###"], {
      "#": Role.White,
    });
  },
};

/** How far below the body the feet reach — sets where the ground shadow falls. */
export const FEET_DEPTH: Record<PersonaPartId<"feet">, number> = {
  none: 5,
  stubs: 2,
  boots: 3,
  wheels: 5,
  unicycle: 11,
  jet: 8,
  legs: 6,
  spring: 8,
  tracks: 5,
  tentacles: 8,
  hover: 9,
};

export const FEET: Record<PersonaPartId<"feet">, (f: Frame) => void> = {
  none: () => {},
  stubs: ({ r, cx, bottom }) => {
    for (const s of [-1, 1]) r.rectShaded(cx + s * 6 - (s < 0 ? 3 : 0), bottom - 1, 4, 3, BODY);
  },
  boots: ({ r, cx, bottom }) => {
    for (const s of [-1, 1]) {
      r.rectShaded(cx + s * 5 - (s < 0 ? 4 : 0), bottom - 1, 5, 3, SEC);
      r.rect(cx + s * 5 - (s < 0 ? 5 : 0), bottom + 2, 6, 1, Role.Ink);
    }
  },
  wheels: ({ r, cx, bottom, t }) => {
    for (const s of [-1, 1]) {
      const x = cx + s * 7;
      const y = bottom + 2;
      r.disc(x, y, 3.2, Role.Ink);
      r.disc(x, y, 1, Role.MetalLight);
      const a = t * 6 * s;
      r.put(x + Math.round(Math.cos(a) * 2.2), y + Math.round(Math.sin(a) * 2.2), Role.MetalDark);
    }
  },
  unicycle: ({ r, cx, bottom, t }) => {
    r.line(cx - 1, bottom, cx - 1, bottom + 4, Role.MetalLight);
    r.line(cx + 1, bottom, cx + 1, bottom + 4, Role.MetalLight);
    const y = bottom + 7;
    r.disc(cx, y, 4.2, Role.Ink);
    r.disc(cx, y, 1.2, Role.MetalLight);
    const a = t * 5;
    r.put(cx + Math.round(Math.cos(a) * 3), y + Math.round(Math.sin(a) * 3), Role.MetalDark);
    r.put(cx - Math.round(Math.cos(a) * 3), y - Math.round(Math.sin(a) * 3), Role.MetalDark);
  },
  jet: ({ r, cx, bottom, t, state }) => {
    const y0 = bottom + 1;
    r.rect(cx - 3, y0 - 1, 7, 2, Role.MetalDark);
    const len = 4 + Math.round(Math.abs(Math.sin(t * 13)) * 3) + (state === "speak" ? 1 : 0);
    for (let k = 0; k < len; k += 1) {
      const w = Math.round(3 * (1 - k / len));
      for (let i = -w; i <= w; i += 1) {
        const core = k < len * 0.4 && Math.abs(i) < w;
        r.put(
          cx + i,
          y0 + 1 + k,
          core ? Role.FlameLight : r.dith(cx + i, y0 + k, 0.7 - k / len, [Role.None, Role.Flame, Role.FlameLight]),
        );
      }
    }
  },
  legs: ({ r, cx, bottom }) => {
    for (const s of [-1, 1]) {
      r.line(cx + s * 4, bottom, cx + s * 4, bottom + 4, Role.Ink);
      r.rectShaded(cx + s * 4 - (s < 0 ? 2 : 0), bottom + 4, 3, 2, BODY);
    }
  },
  spring: ({ r, cx, bottom, cy, cy0 }) => {
    const y0 = bottom + 1;
    const len = 6 + (cy - cy0);
    for (let k = 0; k < len; k += 1) {
      r.put(cx + (k % 2 ? 2 : -2), y0 + k, Role.MetalLight);
      r.put(cx + (k % 2 ? 1 : -1), y0 + k, Role.MetalDark);
    }
    r.rect(cx - 4, y0 + len, 9, 1, Role.MetalDark);
  },
  tracks: ({ r, cx, bottom, t }) => {
    const y0 = bottom + 1;
    for (let y = y0 - 1; y <= y0 + 3; y += 1) {
      for (let x = cx - 12; x <= cx + 12; x += 1) {
        const rim = y === y0 - 1 || y === y0 + 3;
        if (rim && (x === cx - 12 || x === cx + 12)) continue;
        r.put(x, y, rim ? ((x + Math.floor(t * 8)) % 3 === 0 ? Role.MetalLight : Role.Ink) : Role.MetalDark);
      }
    }
    for (const ox of [-8, 0, 8]) r.disc(cx + ox, y0 + 1, 1, Role.MetalLight);
  },
  tentacles: ({ r, cx, bottom, t }) => {
    // Four of them, the outer pair splayed, each swaying on its own beat and curling at the tip.
    for (const [ox, lean, len] of [
      [-8, -5, 7],
      [-3, -1.5, 9],
      [3, 1.5, 9],
      [8, 5, 7],
    ] as const) {
      const beat = t * 3 + ox;
      taper(
        r,
        (q) => [
          cx + ox + lean * q * q + Math.sin(beat + q * 3.5) * 1.6 * q,
          bottom - 2 + q * (len + 1) - Math.max(0, q - 0.8) * 6,
        ],
        2,
        0.7,
        BODY,
      );
      r.put(cx + ox + Math.sign(ox), bottom + 2, Role.SecLight);
      r.put(cx + ox + Math.sign(ox) + Math.round(lean * 0.2), bottom + 5, Role.SecLight);
    }
  },
  hover: ({ r, cx, bottom, t }) => {
    // An anti-gravity ring: a metal hoop seen from above, its core glowing, three lights running round it.
    const y0 = bottom + 4;
    const pulse = 0.55 + 0.35 * Math.sin(t * 5);
    for (let y = y0 - 2; y <= y0 + 2; y += 1) {
      for (let x = cx - 10; x <= cx + 10; x += 1) {
        const d = ((x - cx) / 10.4) ** 2 + ((y - y0) / 2.6) ** 2;
        if (d > 1) continue;
        if (d > 0.52) r.put(x, y, y < y0 ? Role.MetalDark : r.dith(x, y, 0.75 - (x - cx) * 0.05, METAL));
        else r.put(x, y, r.th(x, y) < pulse ? Role.Eye : Role.EyeDark);
      }
    }
    for (let i = 0; i < 3; i += 1) {
      const a = t * 4 + (i * Math.PI * 2) / 3;
      if (Math.sin(a) > -0.2) r.put(cx + Math.cos(a) * 9.4, y0 + Math.sin(a) * 2.2, Role.White);
    }
  },
};

/** After the outline: the rings of force a hover disc pushes down, narrowing and thinning as they fall. */
export function drawFeetFx(f: Frame): void {
  if (f.look.feet !== "hover") return;
  const { r, cx, bottom, t } = f;
  for (let k = 0; k < 3; k += 1) {
    const q = (t * 1.1 + k / 3) % 1;
    const rx = 9 - q * 5;
    const y0 = bottom + 8 + q * 6;
    for (let a = 0; a < Math.PI * 2; a += 0.12) {
      const x = Math.round(cx + Math.cos(a) * rx);
      const y = Math.round(y0 + Math.sin(a) * 1.2);
      if (r.th(x, y) < 1 - q) r.putEmpty(x, y, q < 0.4 ? Role.Eye : Role.Fx);
    }
  }
}

export function drawShadow(f: Frame): void {
  const { r, cx, cy, cy0, shape, look } = f;
  const gy = cy0 + shape.bottom + FEET_DEPTH[look.feet] + 2;
  if (gy >= GRID) return;
  const rx = Math.max(6, 13 + (cy - cy0) * 0.6);
  for (let y = gy - 1; y <= gy + 1; y += 1) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
      const d = ((x - cx) / rx) ** 2 + ((y - gy) / 1.6) ** 2;
      if (d <= 1 && r.th(x, y) < 0.62 - d * 0.3) r.putEmpty(x, y, Role.Shadow);
    }
  }
}

/** Activity effects: sound rings while listening, thought bubbles while thinking. */
export function drawStateFx(f: Frame): void {
  const { r, cx, cy, t, state, side, level } = f;
  if (state === "listen") {
    // Louder voice → the rings reach further and print denser.
    const reach = 8 + level * 8;
    for (const off of [0, reach / 2]) {
      const phase = (t * 9 + off) % reach;
      const rad = side + 5 + phase;
      const fade = (1 - phase / reach) * (0.55 + level * 0.6);
      for (let a = 0; a < Math.PI * 2; a += 0.03) {
        const x = Math.round(cx + Math.cos(a) * rad);
        const y = Math.round(cy + Math.sin(a) * rad * 0.95);
        if (r.th(x, y) < fade * 0.7) r.putEmpty(x, y, Role.Fx);
      }
    }
  }
  if (state === "think") {
    const count = 1 + (Math.floor(t * 2.5) % 3);
    const bubbles = [
      [cx + side + 1, f.top + 3, 1],
      [cx + side + 4, f.top - 1, 1.4],
      [cx + side + 8, f.top - 6, 2.2],
    ] as const;
    for (let i = 0; i < Math.min(count, 3); i += 1) {
      const b = bubbles[i];
      if (!b) continue;
      r.disc(b[0], b[1], b[2] + 1, Role.Ink);
      r.disc(b[0], b[1], b[2], Role.White);
    }
  }
}
