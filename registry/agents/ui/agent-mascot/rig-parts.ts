// The mascot's kit beyond the original bot: legs, arm styles, held items, back wear, screen
// patterns and plates, and what each kind adds around the same parts. Coordinates in cells, origin
// at the head's centre, y down; everything is drawn in the rig's space, so it follows the pose.
import { geometry, type HeadGeometry, halfAt, headSdf, topEdge } from "./anatomy";
import { type BotGrid, bHash, bMod, bTri, CLEAR, dim, ink, lit, sdEllipse, T } from "./grid";
import type { BotLook } from "./types";

type Legs = BotLook["legs"];
type Point = { x: number; y: number };

/** Stage y of the ground, where feet land. */
const GROUND = 12.6;
const TORSO_BOTTOM = 11;

const LEG_LENGTH: Record<Legs, number> = {
  none: 0,
  stubs: 1.6,
  boots: 2.3,
  wheels: 2.3,
  jet: 3,
  legs: 3.2,
  spring: 3.2,
  tracks: 2.5,
  tentacles: 2.8,
  hover: 2.8,
};

/** Legs that stand on the ground (the others fly). */
export function grounded(look: BotLook): boolean {
  return look.body !== "wheel" && !["none", "jet", "hover"].includes(look.legs ?? "none");
}

/** Where the legs attach: under the torso, or under the head of a floating body. */
function hip(look: BotLook, g: HeadGeometry): number {
  return look.body === "float" ? g.bottom + 0.8 : TORSO_BOTTOM;
}

/** How far the body rises (cells) so its feet land on the ground. */
export function legLift(look: BotLook): number {
  const legs = look.legs ?? "none";
  if (legs === "none" || look.body === "wheel") return 0;
  if (look.body === "float" && !grounded(look)) return 0;
  return hip(look, geometry(look.head)) + LEG_LENGTH[legs] - GROUND;
}

/** Flickering exhaust under a nozzle. */
function flame(r: BotGrid, x: number, y: number, t: number, n: number, reach: number): void {
  const fl = bHash(Math.trunc(t * 18) + n * 7);
  const len = reach * (0.55 + 0.45 * fl);
  r.seg(x, y, x, y + len * 0.45, 1.6, ink({ level: 1, tint: T.AMBER, halo: 1, haloLevel: 0.35 }));
  r.seg(x, y + len * 0.45, x, y + len, 0.8, lit(T.RED, 0));
  r.dot(x + (fl - 0.5) * 1.2, y + len + 0.7, ink({ level: 0.3 + 0.4 * fl, tint: T.RED, additive: true }));
}

/** Legs and feet. `step` (-1…1) lifts one foot, then the other. */
export function drawLegs(r: BotGrid, look: BotLook, g: HeadGeometry, t: number, step: number): void {
  const legs = look.legs ?? "none";
  if (legs === "none" || look.body === "wheel") return;
  const b = hip(look, g);
  const end = b + LEG_LENGTH[legs];
  const up = (side: number) => Math.max(0, side * step);
  switch (legs) {
    case "stubs":
      for (const side of [-1, 1]) r.box(side * 2.6, end - 0.7 - up(side) * 0.6, 3, 1.4, 0.7, lit(T.EMBER, 0));
      break;
    case "boots":
      for (const side of [-1, 1]) {
        const y = end - up(side) * 0.8;
        r.seg(side * 2.4, b, side * 2.4, y - 1.2, 0.7, dim(0.6));
        r.box(side * 2.4, y - 1.1, 1.8, 1.4, 0.3, lit(T.EMBER, 0));
        r.box(side * 3.2, y - 0.4, 3.4, 1.1, 0.5, lit(T.HOT, 0));
      }
      break;
    case "wheels":
      r.seg(-3.2, end - 1.2, 3.2, end - 1.2, 0.6, dim(0.55));
      r.seg(0, b, 0, end - 1.2, 0.6, dim(0.55));
      for (const side of [-1, 1]) {
        r.ring(side * 3.4, end - 1.2, 1.2, 0.8, lit(T.EMBER, 0));
        const a = t * 5 * side;
        r.dot(side * 3.4 + Math.cos(a) * 1.2, end - 1.2 + Math.sin(a) * 1.2, lit(T.HOT, 0));
      }
      break;
    case "jet":
      for (const side of [-1, 1]) {
        r.box(side * 2.6, b + 0.4, 2.4, 1.2, 0.4, lit(T.EMBER, 0));
        flame(r, side * 2.6, b + 1.3, t, side + 2, 2.4);
      }
      break;
    case "legs":
      for (const side of [-1, 1]) {
        const y = end - 0.4 - up(side) * 1.1;
        const kx = side * (3 + up(side) * 0.8);
        r.seg(side * 2.2, b, kx, (b + y) / 2, 0.8, lit(T.EMBER, 0));
        r.seg(kx, (b + y) / 2, side * 2.6, y, 0.8, lit(T.EMBER, 0));
        r.seg(side * 2.2, y, side * 4.6, y, 1, lit(T.HOT, 0));
      }
      break;
    case "spring": {
      const turns = 5;
      const h = (end - 0.6 - b) / turns;
      for (let k = 0; k < turns; k++) {
        const s = k % 2 === 0 ? 1 : -1;
        r.seg(-2 * s, b + k * h, 2 * s, b + (k + 1) * h, 0.6, k % 2 === 0 ? lit(T.EMBER, 0) : dim(0.6));
      }
      r.seg(-3.4, end - 0.3, 3.4, end - 0.3, 1, lit(T.HOT, 0));
      break;
    }
    case "tracks": {
      const cy = end - 1.1;
      r.seg(-2, b, -2, cy, 0.6, dim(0.5));
      r.seg(2, b, 2, cy, 0.6, dim(0.5));
      r.box(0, cy, 12, 2.4, 1.2, dim(0.14, T.DEEP));
      r.frame(0, cy, 12, 2.4, 1.2, 0.7, lit(T.EMBER, 0));
      const roll = bMod(t * 3, 2);
      for (let x = -4 + roll; x <= 4.5; x += 2) r.dot(x, cy, lit(T.HOT, 0));
      break;
    }
    case "tentacles":
      for (const k of [-3, -1, 1, 3]) {
        let px = k * 0.9;
        let py = b - 0.3;
        for (let n = 1; n <= 4; n++) {
          const q = n / 4;
          const x = k * (0.9 + q * 0.75) + Math.sin(t * 2.4 + k + n * 1.1) * 0.5 * q + Math.sign(k) * q * q * 1.2;
          const y = b + (end - b) * q - up(Math.sign(k)) * q * 0.6;
          r.seg(px, py, x, y, 1 - q * 0.4, n > 2 ? lit(T.EMBER, 0) : dim(0.75));
          px = x;
          py = y;
        }
        r.dot(px + Math.sign(k), py, lit(T.HOT, 0));
      }
      break;
    case "hover":
      r.box(0, b + 0.3, 5, 0.9, 0.4, dim(0.7));
      for (let k = 0; k < 2; k++) {
        const ph = bMod(t * 0.9 + k * 0.5, 1);
        const cy = b + 1.2 + ph * 1.7;
        const o = ink({ level: 1 - ph * 0.5, tint: ph < 0.5 ? T.HOT : T.EMBER, halo: 0.8, haloLevel: 0.25 * (1 - ph) });
        r.shape(-5.5, cy - 2, 5.5, cy + 2, o, (x, y) => Math.abs(sdEllipse(x, y - cy, 2.2 + ph * 2.2, 0.75)) - 0.3);
      }
      break;
  }
}

// --- Arms -------------------------------------------------------------------------------------

/** One arm in the look's style, shoulder to hand. Returns where it ends (what it holds sits there). */
export function drawArm(r: BotGrid, look: BotLook, g: HeadGeometry, side: number, h: Point, t: number): Point {
  const float = look.body === "float";
  // A floating head carries its arms on its sides.
  const plain = float && (look.arms ?? "classic") !== "classic";
  const sx = side * (plain ? halfAt(look.head, g, 3) + 0.4 : 4.5);
  const sy = plain ? 3.4 : 8.5;
  const dx = h.x - sx;
  const dy = h.y - sy;
  const len = Math.max(0.01, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const mx = (sx + h.x) / 2 + side * 0.8;
  const my = (sy + h.y) / 2 + 0.4;
  const limb = (level = 0.55, w = 0.6) => {
    r.seg(sx, sy, mx, my, w, dim(level));
    r.seg(mx, my, h.x, h.y, w, dim(level));
  };
  switch (look.arms ?? "classic") {
    case "none":
      return h;
    case "classic":
      if (!float) limb();
      r.disc(h.x, h.y, 1.0, dim(0.9, T.HOT));
      return h;
    case "nubs": {
      const reach = Math.min(len, 2.2);
      const e = { x: sx + ux * reach + side * 0.6, y: sy + uy * reach };
      r.seg(sx + side * 0.4, sy, e.x, e.y, 1.3, dim(0.9, T.HOT));
      return e;
    }
    case "tiny": {
      const e = { x: sx + dx * 0.5, y: sy + dy * 0.5 };
      r.seg(sx, sy, e.x, e.y, 0.6, dim(0.6));
      r.disc(e.x, e.y, 0.6, dim(0.95, T.HOT));
      return e;
    }
    case "gloves":
      limb();
      r.disc(h.x, h.y, 1.6, lit(T.HOT, 0.5));
      r.dot(h.x - side * 1.3, h.y - 1.5, dim(0.95, T.HOT));
      r.seg(
        h.x - ux * 1.9 - uy * 1.1,
        h.y - uy * 1.9 + ux * 1.1,
        h.x - ux * 1.9 + uy * 1.1,
        h.y - uy * 1.9 - ux * 1.1,
        0.6,
        CLEAR,
      );
      return h;
    case "robot": {
      r.seg(sx, sy, mx, my, 1, dim(0.7));
      r.seg(mx, my, h.x, h.y, 1, dim(0.7));
      r.disc(mx, my, 0.8, dim(0.95, T.HOT));
      const a = Math.atan2(h.y - my, h.x - mx);
      const grip = 0.55 + 0.2 * Math.sin(t * 2.2 + side);
      for (const s of [-1, 1]) {
        const jx = h.x + Math.cos(a + s * 1.2) * 1.1;
        const jy = h.y + Math.sin(a + s * 1.2) * 1.1;
        r.seg(h.x, h.y, jx, jy, 0.7, lit(T.HOT, 0.4));
        r.seg(
          jx,
          jy,
          jx + Math.cos(a + s * grip * 0.4) * 1.3,
          jy + Math.sin(a + s * grip * 0.4) * 1.3,
          0.7,
          lit(T.HOT, 0.4),
        );
      }
      return h;
    }
    case "claws": {
      limb(0.62, 0.8);
      const a = Math.atan2(h.y - my, h.x - mx);
      for (const s of [-1, 0, 1]) {
        r.seg(h.x, h.y, h.x + Math.cos(a + s * 0.7) * 1.9, h.y + Math.sin(a + s * 0.7) * 1.9, 0.6, lit(T.HOT, 0.3));
      }
      return h;
    }
    case "wings": {
      // The wing follows the hand: raised hands spread it upward.
      const raise = Math.max(-1.1, Math.min(0.5, (h.y - 10) * 0.16)) + Math.sin(t * 3.2) * 0.12;
      const wx = side * (float ? halfAt(look.head, g, 1.5) - 0.5 : 4.2);
      const wy = float ? 1.5 : 8;
      for (let k = 0; k < 4; k++) {
        const b = raise - 0.12 + k * 0.36;
        const l = (float ? 7 : 9) - k * 1.5;
        const o = k % 2 === 0 ? lit(T.HOT, 0) : dim(0.7, T.HOT);
        r.seg(wx, wy, wx + side * Math.cos(b) * l, wy + Math.sin(b) * l, 1.2, o);
      }
      return h;
    }
    case "tentacles": {
      let px = sx;
      let py = sy;
      for (let n = 1; n <= 5; n++) {
        const q = n / 5;
        const w = Math.sin(t * 2.6 + side + n * 1.3) * 0.9 * Math.sin(q * Math.PI);
        const x = sx + (dx + ux * 2) * q - uy * w + side * Math.sin(q * Math.PI) * 1.6;
        const y = sy + (dy + uy * 2) * q + ux * w;
        r.seg(px, py, x, y, 1.2 - q * 0.4, n > 2 ? lit(T.HOT, 0) : lit(T.EMBER, 0));
        px = x;
        py = y;
      }
      r.disc(px, py, 0.6, dim(0.95, T.HOT));
      return { x: px, y: py };
    }
  }
}

// --- Held items -------------------------------------------------------------------------------

/** What the right hand holds, drawn up and outward from the hand at (x, y). */
export function drawItem(r: BotGrid, item: BotLook["item"], x: number, y: number, t: number): void {
  const hot = dim(0.95, T.HOT);
  switch (item ?? "none") {
    case "none":
      break;
    case "mug":
      r.box(x + 1.6, y - 1.8, 3.6, 3.4, 0.7, dim(0.2, T.DEEP));
      r.frame(x + 1.6, y - 1.8, 3.6, 3.4, 0.7, 0.7, hot);
      r.arc(x + 3.6, y - 1.8, 1.1, -1.2, 1.2, 0.6, dim(0.8));
      for (let k = 0; k < 2; k++) {
        const ph = bMod(t * 0.6 + k * 0.5, 1);
        r.dot(
          x + 1 + k * 1.2 + Math.sin(ph * 6 + k) * 0.6,
          y - 4.4 - ph * 2.6,
          ink({ level: 0.7 * (1 - ph), tint: T.SMOKE, additive: true }),
        );
      }
      break;
    case "book":
      r.box(x + 1.6, y - 2.2, 5, 4, 0.4, dim(0.2, T.DEEP));
      r.frame(x + 1.6, y - 2.2, 5, 4, 0.4, 0.7, hot);
      r.seg(x - 0.2, y - 4, x - 0.2, y - 0.4, 0.9, lit(T.AMBER, 0.3));
      r.seg(x + 1.2, y - 2.8, x + 3, y - 2.8, 0.5, dim(0.6));
      r.seg(x + 1.2, y - 1.6, x + 2.4, y - 1.6, 0.5, dim(0.6));
      break;
    case "wrench":
      r.seg(x - 0.4, y + 0.6, x + 2.8, y - 4.8, 1.2, lit(T.HOT, 0));
      r.arc(x + 3.6, y - 6.2, 1.7, -1 + 0.8, -1 + 2 * Math.PI - 0.8, 1, lit(T.HOT, 0.4));
      break;
    case "wand": {
      r.seg(x - 0.4, y + 0.6, x + 2.6, y - 4.4, 0.8, lit(T.HOT, 0));
      const tw = 0.6 + 0.4 * Math.sin(t * 5);
      r.sprite(
        ["..#..", ".###.", "#####", ".###.", "..#.."],
        x + 3.2,
        y - 6,
        ink({ level: 1, tint: T.AMBER, halo: 1.6 * tw, haloLevel: 0.4 }),
      );
      for (let k = 0; k < 3; k++) {
        const n = Math.trunc(t * 5) + k * 11;
        r.dot(
          x + 3.2 + (bHash(n) * 2 - 1) * 4,
          y - 6 + (bHash(n + 4) * 2 - 1) * 4,
          ink({ level: 0.75, tint: T.HOT, additive: true }),
        );
      }
      break;
    }
    case "flag":
      r.seg(x, y + 0.8, x, y - 7, 0.6, dim(0.75));
      for (let i = 0; i < 5; i++) {
        const w = Math.sin(t * 4 - i * 0.9) * 0.45 * (i / 4);
        r.seg(x + 1 + i, y - 6.8 + w, x + 1 + i, y - 4.2 + w, 0.9, i % 2 === 0 ? hot : lit(T.HOT, 0));
      }
      r.dot(x, y - 7.6, lit(T.AMBER, 0));
      break;
    case "balloon": {
      const sway = Math.sin(t * 1.4) * 0.7;
      r.seg(x, y, x + 1 + sway * 0.5, y - 3, 0.4, dim(0.5));
      r.seg(x + 1 + sway * 0.5, y - 3, x + 1.6 + sway, y - 5.6, 0.4, dim(0.5));
      r.ellipse(x + 1.6 + sway, y - 8.2, 2.5, 2.9, lit(T.HOT, 0.9));
      r.dot(x + 0.6 + sway, y - 9.4, CLEAR);
      r.dot(x + 1.6 + sway, y - 5.2, hot);
      break;
    }
    case "clipboard":
      r.box(x + 1.8, y - 2.6, 4.6, 5.8, 0.5, dim(0.16, T.DEEP));
      r.frame(x + 1.8, y - 2.6, 4.6, 5.8, 0.5, 0.7, dim(0.8));
      r.seg(x + 1, y - 5.5, x + 2.6, y - 5.5, 1, lit(T.AMBER, 0.3));
      for (let k = 0; k < 3; k++) r.seg(x + 0.8, y - 3.6 + k * 1.5, x + 2.8 - (k % 2), y - 3.6 + k * 1.5, 0.5, hot);
      break;
    case "popcorn": {
      for (let i = -2; i <= 2; i++) {
        r.seg(
          x + 1.6 + i * 0.8,
          y - 2.6,
          x + 1.6 + i * 0.65,
          y + 0.6,
          0.7,
          i % 2 === 0 ? lit(T.RED, 0) : dim(0.95, T.HOT),
        );
      }
      for (const [dx, dy] of [
        [-1.2, -3.6],
        [0.2, -4.2],
        [1.5, -3.6],
      ] as const) {
        r.disc(x + 1.6 + dx, y + dy, 0.9, lit(T.AMBER, 0.4));
      }
      const pop = bMod(t * 0.9, 1);
      r.dot(x + 1.6 + (pop - 0.5) * 3, y - 5 - 4 * pop * (1 - pop) * 2.4, lit(T.AMBER, 0));
      break;
    }
    case "magnifier":
      r.seg(x - 0.2, y + 0.4, x + 1.3, y - 2.4, 0.9, dim(0.8));
      r.ring(x + 2.6, y - 4.6, 2.2, 0.8, lit(T.HOT, 0.6));
      r.dot(x + 1.8, y - 5.4, dim(0.6, T.WATER));
      r.dot(x + 2.6, y - 5.8, dim(0.4, T.WATER));
      break;
    case "pencil":
      r.seg(x - 0.3, y + 0.5, x + 2.4, y - 4, 1.2, lit(T.AMBER, 0.3));
      r.seg(x + 2.4, y - 4, x + 3.1, y - 5.2, 0.7, hot);
      r.dot(x - 0.7, y + 1.2, lit(T.RED, 0));
      break;
    case "coin": {
      const w = Math.abs(Math.cos(t * 2.2));
      r.ellipse(x + 1.6, y - 3 - Math.abs(Math.sin(t * 2.2)) * 1.2, 0.5 + 1.8 * w, 2.3, lit(T.AMBER, 1.1));
      if (w > 0.6)
        r.seg(
          x + 1.6,
          y - 4 - Math.abs(Math.sin(t * 2.2)) * 1.2,
          x + 1.6,
          y - 2 - Math.abs(Math.sin(t * 2.2)) * 1.2,
          0.5,
          CLEAR,
        );
      break;
    }
    case "letter":
      r.box(x + 2, y - 2.2, 5.8, 4, 0.3, dim(0.16, T.DEEP));
      r.frame(x + 2, y - 2.2, 5.8, 4, 0.3, 0.7, hot);
      r.seg(x - 0.6, y - 4, x + 2, y - 2, 0.6, hot);
      r.seg(x + 2, y - 2, x + 4.6, y - 4, 0.6, hot);
      r.dot(x + 2, y - 1, lit(T.RED, 0.5));
      break;
    case "calendar":
      r.box(x + 2, y - 2.6, 5.4, 5.4, 0.6, dim(0.16, T.DEEP));
      r.frame(x + 2, y - 2.6, 5.4, 5.4, 0.6, 0.7, dim(0.85));
      r.seg(x - 0.2, y - 4.4, x + 4.2, y - 4.4, 1.2, lit(T.RED, 0));
      for (const dx of [0.6, 3.4]) r.dot(x + dx, y - 5.6, hot);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 3; i++)
          r.dot(x + 0.6 + i * 1.4, y - 2.6 + j * 1.5, i + j === 2 ? lit(T.HOT, 0.4) : dim(0.5));
      break;
    case "flower": {
      const sway = Math.sin(t * 1.3) * 0.4;
      r.seg(x, y + 0.4, x + 0.8 + sway * 0.5, y - 3.8, 0.6, dim(0.85, T.LEAF));
      r.seg(x + 0.5, y - 1.6, x + 2.2, y - 2.6, 1, dim(0.85, T.LEAF));
      for (let k = 0; k < 5; k++) {
        const a = (k * 2 * Math.PI) / 5 + t * 0.4;
        r.disc(x + 1 + sway + Math.cos(a) * 1.7, y - 5.6 + Math.sin(a) * 1.7, 0.95, hot);
      }
      r.disc(x + 1 + sway, y - 5.6, 0.8, lit(T.AMBER, 0.5));
      break;
    }
  }
}

// --- Back wear --------------------------------------------------------------------------------

/** What is worn on the back (and a cape): drawn first, so only what sticks out shows. */
export function drawBack(r: BotGrid, look: BotLook, g: HeadGeometry, t: number): void {
  const float = look.body === "float";
  const ax = float ? halfAt(look.head, g, 2) : 4;
  const ay = float ? 2 : 9.4;
  if (look.neck === "cape") {
    const y0 = float ? g.bottom - 1 : 7;
    const y1 = float ? g.bottom + 5.5 : 12.2;
    const w0 = float ? g.halfWidth * 0.6 : 4.6;
    for (let y = y0; y <= y1; y += 0.9) {
      const q = (y - y0) / (y1 - y0);
      const sway = Math.sin(t * 2 + q * 2.4) * q * 0.9;
      const hw = w0 + q * 3.4;
      r.seg(-hw + sway, y, hw + sway, y, 1, dim(q > 0.85 ? 0.95 : 0.5, T.HOT));
      r.dot(-hw + sway, y, dim(0.9, T.HOT));
      r.dot(hw + sway, y, dim(0.9, T.HOT));
    }
  }
  switch (look.back ?? "none") {
    case "none":
      break;
    case "backpack":
      r.box(0, ay + 0.2, 2 * (ax + 2.6), 5, 1.8, dim(0.5));
      r.frame(0, ay + 0.2, 2 * (ax + 2.6), 5, 1.8, 0.7, lit(T.EMBER, 0));
      r.box(0, ay - 2.8, 2 * (ax + 3.4), 2, 1, lit(T.HOT, 0));
      for (const side of [-1, 1]) {
        r.dot(side * (ax + 3.4), ay - 2.8, dim(0.4, T.DEEP));
        r.dot(side * (ax + 1.6), ay + 0.6, lit(T.AMBER, 0));
      }
      break;
    case "jetpack":
      for (const side of [-1, 1]) {
        const x = side * (ax + 1.7);
        r.box(x, ay - 0.4, 2.6, 5, 1.2, dim(0.6));
        r.frame(x, ay - 0.4, 2.6, 5, 1.2, 0.6, dim(0.9));
        r.dot(x, ay - 1.6, lit(T.AMBER, 0));
        flame(r, x, ay + 2.6, t, side + 5, 2.4);
      }
      break;
    case "tail": {
      const wag = Math.sin(t * 3.4) * 1.1;
      const y = float ? g.bottom - 0.5 : 10.4;
      r.seg(ax - 0.5, y, ax + 2.6, y + 0.8, 1.2, dim(0.8));
      r.seg(ax + 2.6, y + 0.8, ax + 4.8, y - 0.8 + wag * 0.5, 1.1, dim(0.8));
      r.seg(ax + 4.8, y - 0.8 + wag * 0.5, ax + 5.2 + wag * 0.3, y - 3.2 + wag, 1, dim(0.8));
      r.disc(ax + 5.3 + wag * 0.4, y - 4 + wag, 1, lit(T.HOT, 0.6));
      break;
    }
    case "fins": {
      const flap = Math.sin(t * 2.2) * 0.5;
      for (const side of [-1, 1]) {
        const x = side * (float ? halfAt(look.head, g, 0) : g.halfWidth);
        const y = float ? 0.5 : 1;
        for (let k = 0; k < 3; k++) {
          r.seg(
            x - side,
            y - 1 + k * 1.4,
            x + side * (3.6 - k * 0.8),
            y - 3.4 + k * 2.6 + flap,
            0.9,
            dim(k === 1 ? 0.6 : 0.92, T.HOT),
          );
        }
      }
      r.seg(-2.6, g.top + 0.4, 0.6, g.top - 3.4, 1, dim(0.92, T.HOT));
      r.seg(0.6, g.top - 3.4, 2.2, g.top + 0.4, 1, dim(0.92, T.HOT));
      r.seg(0.3, g.top - 2, 0.9, g.top, 0.8, dim(0.6, T.HOT));
      break;
    }
    case "shell": {
      const cy = float ? 1 : 8.6;
      const rx = float ? g.halfWidth + 2.6 : 8;
      const ry = float ? (g.bottom - g.top) / 2 + 2 : 4;
      r.ellipse(0, cy, rx, ry, dim(0.34, T.LEAF));
      r.shape(
        -rx - 1,
        cy - ry - 1,
        rx + 1,
        cy + ry + 1,
        dim(0.9, T.LEAF),
        (x, y) => Math.abs(sdEllipse(x, y - cy, rx, ry)) - 0.4,
      );
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * 2 * Math.PI + 0.3;
        r.dot(Math.cos(a) * (rx - 1.6), cy + Math.sin(a) * (ry - 1.4), dim(0.95, T.HOT));
      }
      break;
    }
    case "tank": {
      const x = -(ax + 3.2);
      const edge = halfAt(look.head, g, ay - 7.5);
      r.box(x, ay - 0.8, 3.2, 6.6, 1.5, dim(0.5));
      r.frame(x, ay - 0.8, 3.2, 6.6, 1.5, 0.7, lit(T.EMBER, 0));
      r.seg(x - 1, ay - 0.8, x + 1, ay - 0.8, 0.8, lit(T.AMBER, 0));
      r.box(x, ay - 4.6, 1.4, 1, 0.3, lit(T.HOT, 0));
      r.seg(x, ay - 5, -edge - 1.6, ay - 7.5, 0.6, lit(T.HOT, 0));
      r.seg(-edge - 1.6, ay - 7.5, -edge + 0.4, ay - 8.6, 0.6, lit(T.HOT, 0));
      for (let k = 0; k < 2; k++) {
        const ph = bMod(t * 0.5 + k * 0.5, 1);
        r.dot(
          x - 2 - k * 0.8 + Math.sin(ph * 7) * 0.5,
          ay - 5 - ph * 5,
          ink({ level: 0.8 * (1 - ph), tint: T.WATER, additive: true }),
        );
      }
      break;
    }
    case "sword": {
      const x1 = g.halfWidth + 1.4;
      const y1 = g.top - 3.6;
      const x0 = -(float ? g.halfWidth - 1 : 8);
      const y0 = float ? g.bottom + 3.5 : 11.6;
      r.seg(x0, y0, x1 - 2.8, y1 + 3.2, 1.1, lit(T.HOT, 0.5));
      r.seg(x1 - 4.4, y1 + 2.2, x1 - 1.4, y1 + 4.6, 1.1, lit(T.AMBER, 0.3));
      r.seg(x1 - 2.8, y1 + 3.2, x1, y1, 1, dim(0.7));
      r.disc(x1 + 0.3, y1 - 0.4, 0.8, lit(T.AMBER, 0.4));
      break;
    }
    case "tendrils":
      for (const k of [-2.5, -1.5, 1.5, 2.5]) {
        const a = -Math.PI / 2 + k * 0.62;
        let px = Math.cos(a) * 4;
        let py = Math.sin(a) * 3;
        for (let n = 1; n <= 7; n++) {
          const q = n / 7;
          const d = 4 + q * (g.halfWidth + 5);
          const w = Math.sin(t * 2.2 + k * 1.7 + n * 0.9) * 1.5 * q;
          const x = Math.cos(a) * d * 1.05 - Math.sin(a) * w;
          const y = Math.sin(a) * d * 0.82 + Math.cos(a) * w + q * q * 3;
          r.seg(px, py, x, y, 1.3 - q * 0.6, dim(0.85 - q * 0.25));
          px = x;
          py = y;
        }
        r.disc(px, py, 0.7, lit(T.HOT, 0.5));
      }
      break;
  }
}

// --- Screen: patterns and plates --------------------------------------------------------------

/** Calls `fn` for each cell of the black screen. */
function eachScreenCell(look: BotLook, g: HeadGeometry, fn: (i: number, j: number) => void): void {
  for (let j = Math.floor(g.top); j <= Math.ceil(g.bottom); j++) {
    for (let i = -Math.ceil(g.halfWidth); i <= Math.ceil(g.halfWidth); i++) {
      if (headSdf(look.head, i, j) + 2.2 < 0) fn(i, j);
    }
  }
}

/** A texture or an emblem on the screen, behind the face. */
export function drawPattern(r: BotGrid, look: BotLook, g: HeadGeometry, t: number): void {
  const soft = (level: number, tint: number = T.EMBER) => ink({ level, tint, additive: true });
  const cheek = g.eyeDX + 2.2;
  const low = 2.6 + g.faceDY;
  switch (look.pattern ?? "plain") {
    case "plain":
      break;
    case "stripes":
      eachScreenCell(look, g, (i, j) => {
        if (bMod(j, 2) === 0) r.dot(i, j, soft(0.56));
      });
      break;
    case "spots":
      for (const [x, y, rad] of [
        [-5.4, -2.8, 1.4],
        [5.6, 2.6, 1.5],
        [-5, 3, 1],
        [1, -3.4, 0.9],
        [6, -2.4, 0.9],
      ] as const) {
        r.shape(x - 2, y - 2, x + 2, y + 2, soft(0.62), (px, py) =>
          Math.max(Math.hypot(px - x, py - y) - rad, headSdf(look.head, px, py) + 2.2),
        );
      }
      break;
    case "belly":
      eachScreenCell(look, g, (i, j) => {
        const d = sdEllipse(i, j - g.bottom + 1.6, g.halfWidth * 0.62, 3.6);
        if (d < 0) r.dot(i, j, soft(d < -0.9 ? 0.4 : 0.7));
      });
      break;
    case "bolts":
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * 2 * Math.PI + Math.PI / 10;
        let d = 1;
        while (d < 14 && headSdf(look.head, Math.cos(a) * d, Math.sin(a) * d) < -1) d += 0.25;
        r.dot(Math.cos(a) * d, Math.sin(a) * d, lit(T.HOT, 0));
      }
      break;
    case "seam":
      eachScreenCell(look, g, (i, j) => {
        if (i === 0) r.dot(i, j, soft(0.5));
      });
      for (const y of [topEdge(look.head, g, 0) + 1, g.bottom - 1]) r.dot(0, y, lit(T.HOT, 0));
      for (const side of [-1, 1]) r.dot(side * 1.6, g.bottom - 2.6, soft(0.6, T.HOT));
      break;
    case "checker":
      eachScreenCell(look, g, (i, j) => {
        if ((Math.floor(i / 2) + Math.floor(j / 2)) % 2 === 0) r.dot(i, j, soft(0.56));
      });
      break;
    case "stars":
      for (let k = 0; k < 7; k++) {
        const x = Math.round((bHash(k * 3 + 1) * 2 - 1) * (g.halfWidth - 3));
        const y = Math.round(g.top + 2.4 + bHash(k * 5 + 2) * (g.bottom - g.top - 4.8));
        if (!(headSdf(look.head, x, y) + 2.6 < 0)) continue;
        const tw = 0.5 + 0.5 * Math.sin(t * 2 + k * 1.9);
        r.dot(x, y, ink({ level: 0.5 + 0.5 * tw, tint: T.AMBER, additive: true }));
        if (k % 3 === 0 && tw > 0.5)
          for (const [dx, dy] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ] as const)
            r.dot(x + dx, y + dy, soft(0.55, T.AMBER));
      }
      break;
    case "heart":
      r.sprite(
        [".#.#.", "#####", ".###.", "..#.."],
        cheek - 0.2,
        low + 0.4,
        ink({ level: 0.9, tint: T.RED, additive: true }),
      );
      break;
    case "number":
      r.text("7", -cheek, low, ink({ level: 0.9, tint: T.HOT, additive: true }));
      r.seg(-cheek - 2, low + 3.2, -cheek + 2, low + 3.2, 0.5, soft(0.6));
      break;
  }
}

/** A plate over the screen, under the face. */
export function drawPlate(r: BotGrid, look: BotLook, g: HeadGeometry, cy: number, t: number): void {
  const h = look.head;
  switch (look.plate ?? "none") {
    case "none":
      break;
    case "band":
      eachScreenCell(look, g, (i, j) => {
        const d = Math.abs(j - cy);
        if (d < 2.6) r.dot(i, j, d > 1.8 ? dim(0.8, T.HOT) : dim(0.4));
      });
      break;
    case "visor": {
      const w = 2 * (g.eyeDX + 3.4);
      r.box(0, cy, w, 5.6, 2.2, dim(0.3, T.WATER));
      r.frame(0, cy, w, 5.6, 2.2, 0.6, dim(0.85, T.HOT));
      const k = bMod(t * 0.35, 1);
      const gx = -w / 2 + 2 + k * (w - 5);
      r.seg(gx, cy + 1.8, gx + 1.6, cy - 1.8, 0.6, dim(0.9, T.WATER));
      break;
    }
    case "screen":
      r.shape(
        -g.halfWidth,
        g.top,
        g.halfWidth,
        g.bottom,
        dim(0.62, T.HOT),
        (x, y) => Math.abs(headSdf(h, x, y) + 3.1) - 0.3,
      );
      eachScreenCell(look, g, (i, j) => {
        if (headSdf(h, i, j) + 3.9 < 0 && bMod(j + Math.trunc(t * 3), 2) === 0)
          r.dot(i, j, ink({ level: 0.2, additive: true }));
      });
      r.dot(g.halfWidth * 0.5, topEdge(h, g, g.halfWidth * 0.5) + 2.2, lit(bMod(t, 1.6) < 0.8 ? T.LEAF : T.AMBER, 0));
      break;
    case "mask": {
      const y0 = 1.6 + g.faceDY;
      eachScreenCell(look, g, (i, j) => {
        if (j > y0) r.dot(i, j, dim((i + j) % 2 === 0 ? 0.62 : 0.4, T.HOT));
        else if (j > y0 - 1) r.dot(i, j, dim(0.95, T.HOT));
      });
      for (const side of [-1, 1]) {
        const x = halfAt(h, g, y0 - 1);
        r.seg(side * (x - 2), y0 - 0.6, side * (x + 0.2), y0 - 1.8, 0.6, dim(0.9, T.HOT));
      }
      break;
    }
  }
}

// --- Kinds ------------------------------------------------------------------------------------

/** The ring an orb wears and the dust an entity gathers: `front` picks the near half. */
function girdle(r: BotGrid, look: BotLook, g: HeadGeometry, t: number, front: boolean): void {
  const cy = g.bottom - 1.6;
  const rx = g.halfWidth + 4.6;
  if (look.kind === "orb") {
    const o = front ? ink({ level: 1, tint: T.HOT, halo: 1, haloLevel: 0.3 }) : dim(0.5, T.HOT);
    r.shape(-rx - 1, cy - 4, rx + 1, cy + 4, o, (x, y) =>
      Math.max(Math.abs(sdEllipse(x, y - cy, rx, 2.6)) - 0.4, front ? cy - y : y - cy),
    );
    const a = t * 1.3;
    if (Math.sin(a) > 0 === front)
      r.disc(Math.cos(a) * rx, cy + Math.sin(a) * 2.6, 1, front ? lit(T.AMBER, 1) : dim(0.5, T.AMBER));
    return;
  }
  for (let k = 0; k < 80; k++) {
    const a = t * (0.4 + bHash(k) * 0.12) + k * 0.71;
    if (Math.sin(a) > 0 !== front) continue;
    const d = 0.9 + bHash(k * 7) * 0.3;
    const x = Math.cos(a) * rx * d * 1.08;
    const y = cy - 1 + Math.sin(a) * 3.2 * d - x * 0.16;
    const tw = 0.5 + 0.5 * Math.sin(t * (2 + bHash(k * 3) * 3) + k);
    const level = (front ? 0.6 : 0.4) + 0.4 * tw;
    r.dot(
      x,
      y,
      ink({
        level,
        tint: k % 5 === 0 ? T.AMBER : k % 3 === 0 ? T.WATER : T.HOT,
        additive: true,
        halo: k % 6 === 0 && front ? 0.9 : 0,
        haloLevel: 0.3,
      }),
    );
  }
}

/** Behind the body. */
export function drawBotKindBack(r: BotGrid, look: BotLook, g: HeadGeometry, t: number): void {
  if (look.kind === "orb" || look.kind === "entity") girdle(r, look, g, t, false);
}

/** On the screen, behind the face: an entity's night sky. */
export function drawKindScreen(r: BotGrid, look: BotLook, g: HeadGeometry, t: number): void {
  if (look.kind !== "entity") return;
  eachScreenCell(look, g, (i, j) => {
    const cloud = Math.sin(i * 0.42 + t * 0.35) * Math.sin(j * 0.6 - t * 0.22) + Math.sin((i - j) * 0.3 + t * 0.18);
    if (cloud > 0.1) r.dot(i, j, ink({ level: Math.min(0.62, (cloud - 0.1) * 0.6), tint: T.WATER, additive: true }));
    const n = bHash(i * 31 + j * 57);
    if (n > 0.78) {
      const tw = 0.5 + 0.5 * Math.sin(t * (1.2 + n * 3) + i * 1.3 + j);
      r.dot(i, j, ink({ level: 0.3 + 0.7 * tw * tw, tint: n > 0.95 ? T.AMBER : T.HOT, additive: true }));
    }
  });
}

/** Hats that leave the top of the head free for hair. */
const OPEN_TOP: readonly BotLook["hat"][] = ["none", "halo", "headphones", "horns", "bow", "flower"];

/** Over the head, under the hat: a humanoid's hair. */
export function drawKindHead(r: BotGrid, look: BotLook, g: HeadGeometry, poseHat: boolean): void {
  if (look.kind !== "humanoid" || poseHat || !OPEN_TOP.includes(look.hat)) return;
  const h = look.head;
  for (let x = -Math.ceil(g.halfWidth); x <= Math.ceil(g.halfWidth); x++) {
    const y0 = topEdge(h, g, x);
    if (y0 >= -0.5) continue;
    const edge = halfAt(h, g, y0 + 2.5) - Math.abs(x);
    const fringe = (bMod(x, 3) === 0 ? 0 : 1) + (edge < 2 ? 2 : 0) + (x > 2 ? 1 : 0);
    for (let k = -1; k <= fringe; k++) r.dot(x, y0 + k, dim(k <= 0 ? 0.95 : 0.7, T.HOT));
  }
  if (look.hat === "none" && look.antenna === "none") {
    r.seg(1, g.top - 0.6, 2.4, g.top - 2.4, 0.9, dim(0.95, T.HOT));
    r.seg(2.4, g.top - 2.4, 4, g.top - 2, 0.8, dim(0.8, T.HOT));
  }
}

/** Under a floating body with no legs: what replaces the bot's thruster. */
export function drawKindTrail(r: BotGrid, look: BotLook, g: HeadGeometry, t: number): void {
  switch (look.kind) {
    case "spirit":
      for (let k = 0; k < 7; k++) {
        const q = k / 6;
        const y = g.bottom + 0.8 + k * 0.9;
        const x = Math.sin(t * 2 + k * 0.8) * q * 1.4 + q * q * 4.6;
        const hw = 3.6 * (1 - q) ** 1.6 + 0.2;
        r.seg(x - hw, y, x + hw, y, 0.8, dim(k < 2 ? 0.72 : 0.62 - q * 0.3));
      }
      break;
    case "entity":
      for (let k = 0; k < 6; k++) {
        const ph = bMod(t * 0.4 + bHash(k * 3), 1);
        const x = (bHash(k * 11) * 2 - 1) * 4 * (1 - ph * 0.6);
        r.dot(
          x,
          g.bottom + 1 + ph * 5,
          ink({ level: 0.9 * (1 - ph), tint: k % 2 === 0 ? T.HOT : T.WATER, additive: true }),
        );
      }
      break;
    case "orb":
      r.ellipse(0, g.bottom + 2.6, 2.4 + 0.5 * bTri(t * 0.8), 0.5, dim(0.36, T.HOT));
      break;
  }
}

/** In front of everything: the near half of the ring or of the dust. */
export function drawBotKindFront(r: BotGrid, look: BotLook, g: HeadGeometry, t: number): void {
  if (look.kind === "orb" || look.kind === "entity") girdle(r, look, g, t, true);
  if (look.kind !== "spirit") return;
  // Will-o'-the-wisps drifting up along a spirit's sides.
  for (let k = 0; k < 6; k++) {
    const ph = bMod(t * 0.22 + bHash(k * 5) + k / 6, 1);
    const side = k % 2 === 0 ? -1 : 1;
    const x = side * (g.halfWidth + 2.4 + bHash(k * 9) * 2.6) + Math.sin(ph * 7 + k) * 0.9;
    const level = Math.sin(ph * Math.PI);
    r.dot(
      x,
      g.bottom - ph * (g.bottom - g.top + 3),
      ink({ level, tint: T.HOT, additive: true, halo: level > 0.8 ? 1 : 0, haloLevel: 0.3 }),
    );
  }
}
