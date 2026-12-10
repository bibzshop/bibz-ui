// What a persona is, in Myne's idiom (Myne has no kind; this is bibz's addition): a robot is bolted
// and seamed metal, a creature has ears, fur and a tail, a spirit hovers, fades into a wisp and
// lets the page through, an orb hovers inside a glowing ring, a humanoid has hair and ears. Kept
// small and drawn around the parts, which stay in charge: no ears under a big hat, no hair under a cap.
import type { PersonaHat, PersonaKind, PersonaLook } from "../types";
import type { Frame } from "./pixel-frame";
import { BODY, GRID, Role, SEC } from "./pixel-raster";

/** A spirit with no feet, or the default stubs, ends in a wisp instead. */
export const wisps = (look: PersonaLook) => look.kind === "spirit" && (look.feet === "none" || look.feet === "stubs");

/** Spirits and orbs hover whatever their feet. */
export const hovers = (kind: PersonaKind) => kind === "spirit" || kind === "orb";

/** Hats that leave the top of the head free for ears or hair. */
const OPEN_TOP: ReadonlySet<PersonaHat> = new Set([
  "none",
  "antenna",
  "twin",
  "propeller",
  "sprout",
  "halo",
  "bow",
  "flower",
]);

const isBodyRole = (v: number) => v === Role.BodyDark || v === Role.Body || v === Role.BodyLight;

/** Ears on the sides of the head (robot bolts, humanoid ears), at eye height. */
function sideEars(f: Frame, draw: (x: number, y: number, s: -1 | 1) => void) {
  if (f.look.hat === "headphones") return;
  const y = f.ey + 1;
  const half = f.halfAt(y - f.cy);
  for (const s of [-1, 1] as const) draw(f.cx + s * (half + 2), y, s);
}

/** Behind the body. */
export function drawKindBack(f: Frame): void {
  const { r, cx, cy, t, side, look } = f;
  switch (look.kind) {
    case "robot":
      sideEars(f, (x, y) => {
        r.disc(x, y, 2.6, Role.MetalDark);
        r.disc(x, y, 1.2, Role.MetalLight);
        r.put(x - 1, y - 1, Role.White);
      });
      return;
    case "humanoid":
      sideEars(f, (x, y) => {
        r.sphere(x, y, 2.4, BODY);
        r.put(x, y, Role.BodyDark);
        r.put(x, y + 1, Role.BodyDark);
      });
      return;
    case "creature": {
      // A curled tail on the right, wagging.
      const wag = Math.round(Math.sin(t * 6) * 1.5);
      for (let k = 0; k < 9; k += 1) {
        const x = cx + side - 4 + k;
        const y = cy + 9 - Math.round(k * k * 0.14) + Math.round((k / 8) * wag);
        r.put(x, y, r.dith(x, y, 0.55 - k * 0.02, BODY));
        r.put(x, y + 1, r.dith(x, y + 1, 0.25, BODY));
      }
      r.sphere(cx + side + 5, cy + wag, 1.6, BODY);
      return;
    }
    case "orb":
      ring(f, false);
      return;
    case "spirit":
      return;
  }
}

/** Over the body and its pattern, under the face. */
export function drawKindFront(f: Frame): void {
  const { r, cx, cy, look, shape, top } = f;
  switch (look.kind) {
    case "robot": {
      // A panel seam across the belly (a groove and its lit lip), riveted at both ends.
      const y = cy + Math.round(shape.bottom * 0.62);
      const half = f.halfAt(y - cy);
      for (let x = cx - half + 1; x <= cx + half - 1; x += 1) {
        if (isBodyRole(r.get(x, y))) r.put(x, y, Role.BodyDark);
        if (isBodyRole(r.get(x, y + 1))) r.put(x, y + 1, Role.BodyLight);
      }
      for (const s of [-1, 1]) {
        const x = cx + s * (half - 3);
        if (!f.inBody(x, y - 2)) continue;
        r.put(x, y - 2, Role.MetalLight);
        r.put(x + 1, y - 1, Role.MetalDark);
      }
      return;
    }
    case "creature": {
      // Fur: tufts sticking out of the flanks, and pointed ears when the top is free.
      for (let y = cy - Math.round(shape.h * 0.2); y <= cy + shape.bottom - 2; y += 3) {
        const half = f.halfAt(y - cy);
        for (const s of [-1, 1]) {
          r.put(cx + s * (half + 1), y, Role.BodyDark);
          r.put(cx + s * (half + 1), y + 1, Role.Body);
        }
      }
      if (!OPEN_TOP.has(look.hat)) return;
      for (const s of [-1, 1]) {
        const base = cx + s * Math.max(5, f.halfAt(shape.top + 3) - 3);
        for (let k = 0; k < 6; k += 1) {
          const w = Math.round((6 - k) / 2.2);
          for (let i = -w; i <= w; i += 1) {
            const x = base + i + s * Math.round(k * 0.5);
            const y = top + 3 - k;
            if (f.inBody(x, y)) continue;
            r.put(x, y, Math.abs(i) < w && k < 4 ? Role.SecLight : r.dith(x, y, 0.55 - s * 0.2, BODY));
          }
        }
      }
      return;
    }
    case "humanoid": {
      // Hair: a fringe over the crown in the second colour, longer at the temples, and a cowlick.
      if (!OPEN_TOP.has(look.hat) && look.hat !== "horns") return;
      if (look.hat === "none") r.sprite(cx + 1, top - 2, [".##", "#..", "#.."], { "#": Role.Sec });
      const depth = Math.max(4, Math.round((f.ey - top) * 0.55));
      for (let y = top; y <= top + depth + 3; y += 1) {
        const half = f.halfAt(y - cy);
        for (let x = cx - half; x <= cx + half; x += 1) {
          if (!f.inBody(x, y)) continue;
          const edge = half - Math.abs(x - cx);
          const fringe = depth - ((x + 1) % 3 === 0 ? 1 : 0) + (edge < 3 ? 3 : 0);
          if (y - top > fringe) continue;
          r.put(x, y, r.dith(x, y, 0.55 - (x - cx) * 0.03 - (y - top) * 0.04, SEC));
        }
      }
      return;
    }
    case "orb":
      ring(f, true);
      return;
    case "spirit": {
      // Without feet (or on the default stubs), the lower body thins out into a wisp.
      if (!wisps(look)) return;
      const from = f.bottom - 6;
      for (let y = from; y <= f.bottom + 1; y += 1) {
        const fade = (y - from) / 7;
        const half = f.halfAt(y - cy) + 1;
        for (let x = cx - half; x <= cx + half; x += 1) if (r.th(x, y) < fade) r.put(x, y, Role.None);
      }
      const sway = Math.round(Math.sin(f.t * 3) * 2);
      for (let k = 0; k < 6; k += 1) {
        const w = Math.max(0, 2 - (k >> 1));
        for (let i = -w; i <= w; i += 1) r.put(cx + i + Math.round((sway * k) / 5), f.bottom - 3 + k, Role.Body);
      }
      return;
    }
  }
}

/** A tilted ring around an orb's waist: the back half behind the body, the front half over it. */
function ring(f: Frame, front: boolean) {
  const { r, cx, cy, side, t } = f;
  const rx = side + 6;
  const ry = 3.2;
  const y0 = cy + 3;
  const spark = (t * 2.2) % (Math.PI * 2);
  for (let a = 0; a < Math.PI * 2; a += 0.03) {
    const s = Math.sin(a);
    if (s >= 0 !== front) continue;
    const x = cx + Math.cos(a) * rx;
    const y = y0 + s * ry - Math.cos(a) * 1.2;
    if (front && f.inBody(x, y) && Math.abs(Math.cos(a)) > 0.92) continue;
    const near = Math.abs(((a - spark + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.25;
    r.put(x, y, near ? Role.White : front ? Role.Eye : Role.EyeDark);
  }
}

/** Effects of the kind, after the outline: a spirit's glowing aura and drifting motes. */
export function drawKindFx(f: Frame): void {
  if (f.look.kind !== "spirit") return;
  const { r, cx, side, t, top } = f;
  const src = r.buf.slice();
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < GRID && y < GRID ? (src[y * GRID + x] ?? 0) : 0);
  const shimmer = Math.floor(t * 4) % 4;
  for (let y = 1; y < GRID - 1; y += 1)
    for (let x = 1; x < GRID - 1; x += 1) {
      if (at(x, y)) continue;
      const near =
        at(x - 1, y) === Role.Ink ||
        at(x + 1, y) === Role.Ink ||
        at(x, y - 1) === Role.Ink ||
        at(x, y + 1) === Role.Ink;
      if (near && (x + y + shimmer) % 4 < 2 && y < f.bottom) r.put(x, y, Role.Fx);
    }
  for (let i = 0; i < 3; i += 1) {
    const phase = (t * 0.4 + i / 3) % 1;
    const x = cx + (i - 1) * (side + 4) + Math.round(Math.sin(t * 2 + i * 2) * 1.5);
    const y = f.bottom - Math.round(phase * (f.bottom - top + 6));
    if (r.th(x, y) < 1 - phase) r.putEmpty(x, y, Role.Fx);
  }
}
