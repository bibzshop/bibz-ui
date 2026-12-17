// What a persona is, in Myne's idiom (Myne has no kind; this is bibz's addition): a robot is bolted
// and seamed metal, a spirit hovers, fades into a wisp and lets the page through, an orb hovers
// inside a glowing ring, a humanoid has hair and ears, an entity is a piece of night sky given a
// body (nebulae drifting inside, stars crossing it, dust in orbit). Kept small and drawn around the
// parts, which stay in charge: no ears under a big hat, no hair under a cap.
import type { PersonaHat, PersonaKind, PersonaLook } from "../types";
import type { Frame } from "./pixel-frame";
import { BODY, GRID, hash, Role, SEC } from "./pixel-raster";

/** A spirit with no feet, or the default stubs, ends in a wisp instead. */
export const wisps = (look: PersonaLook) => look.kind === "spirit" && (look.feet === "none" || look.feet === "stubs");

/** Spirits, orbs and entities hover whatever their feet. */
export const hovers = (kind: PersonaKind) => kind !== "robot" && kind !== "humanoid";

/** An entity has no skin to draw a face on: its eyes and mouth are lights in the dark. */
export const glowsFace = (look: PersonaLook) => look.kind === "entity" && look.face === "none";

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
  const { r, look } = f;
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
    case "orb":
      ring(f, false);
      return;
    case "entity":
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
    case "entity":
      drawStars(f);
      return;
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

const NEBULA = [Role.Void, Role.Void, Role.BodyDark, Role.BodyDark, Role.Body, Role.BodyLight] as const;
const NEBULA_SEC = [Role.Void, Role.Void, Role.SecDark, Role.SecDark, Role.Sec, Role.SecLight] as const;

/**
 * An entity's body: deep space inside the silhouette. Two cloud fields drift across it (one in the
 * main colour, one in the second), the glow colour burns where they are densest, the space behind
 * the face stays dark so the eyes read, and the lit edge keeps the volume.
 */
export function drawCosmos(f: Frame): void {
  const { r, shape, cx, cy, t } = f;
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const d = shape.sdf(dx, dy, t);
      if (d > 0) continue;
      const light = (-dx / shape.side) * 0.45 - (dy / shape.h) * 0.6;
      if (d > -1.6) {
        r.put(x, y, r.grad(x, y, 0.42 + light * 0.75, NEBULA));
        continue;
      }
      const u = dx * 0.2;
      const w = dy * 0.2;
      // Two warped waves: clouds where they crest, filaments along the ridges of a third.
      const main = 0.5 + 0.5 * Math.sin(u * 1.1 + w * 0.7 + t * 0.4 + 1.5 * Math.sin(w * 1.2 - u * 0.5 - t * 0.27));
      const second = 0.5 + 0.5 * Math.sin(u * 0.8 - w * 1.3 - t * 0.31 + 1.7 * Math.sin(u * 1.1 + w * 0.4 + t * 0.22));
      const ridge = 1 - Math.abs(Math.sin(u * 1.7 - w * 0.6 + t * 0.2 + 2 * Math.sin(w * 0.9 + u * 0.3)));
      const face = Math.exp(-(((dx / (f.fw * 0.5)) ** 2 + ((y - f.fy - 2) / 7) ** 2) * 1.2));
      const dim = (1 - 0.85 * face) * (0.9 + light * 0.4);
      const hot = main * second * (0.6 + 0.4 * ridge) * dim;
      if (hot > 0.42 && r.th(x, y) < (hot - 0.42) * 4) r.put(x, y, Role.Eye);
      else if (second > main + 0.08)
        r.put(x, y, r.grad(x, y, second ** 2 * (0.55 + 0.45 * ridge) * dim * 1.1, NEBULA_SEC));
      else r.put(x, y, r.grad(x, y, main ** 1.4 * (0.6 + 0.4 * ridge) * dim * 1.15, NEBULA));
    }
  }
}

const STAR = { "#": Role.Eye, w: Role.White } as const;

/** The stars inside an entity: they drift across the body as across a window, twinkle, and one falls now and then. */
function drawStars(f: Frame): void {
  const { r, cx, cy, t, shape } = f;
  const span = shape.side * 2 + 6;
  const tall = shape.bottom - shape.top;
  const onFace = (x: number, y: number) => Math.abs(x - cx) < f.fw * 0.5 && Math.abs(y - f.fy - 2) < 7;
  for (let i = 0; i < 16; i += 1) {
    const depth = 0.4 + hash(i + 40) * 0.9;
    const x = cx - span / 2 + ((hash(i) * span + t * depth) % span);
    const y = cy + shape.top + 2 + hash(i + 20) * (tall - 4);
    const px = Math.round(x);
    const py = Math.round(y);
    if (shape.sdf(px - cx, py - cy, t) > -2.5 || onFace(px, py)) continue;
    const twinkle = Math.sin(t * (1.5 + hash(i + 60) * 3) + i * 2.4);
    if (twinkle < -0.55) continue;
    if (i % 4 === 0 && twinkle > 0.5 && shape.sdf(px - cx, py - cy, t) < -4)
      r.sprite(px, py, [".#.", "#w#", ".#."], STAR);
    else r.put(px, py, twinkle > 0 ? Role.White : Role.Eye);
  }
  // A shooting star every few seconds, falling across the belly.
  const q = (t % 4.7) / 0.55;
  if (q >= 1) return;
  const lane = hash(Math.floor(t / 4.7));
  for (let k = 0; k < 6; k += 1) {
    const x = Math.round(cx + shape.side - 3 - q * (span - 4) + k * 1.6 - lane * 6);
    const y = Math.round(cy + shape.top + 6 + lane * tall * 0.4 + q * tall * 0.55 - k * 0.9);
    if (shape.sdf(x - cx, y - cy, t) < -1.5 && !onFace(x, y) && r.th(x, y) < 1.1 - k * 0.18)
      r.put(x, y, k === 0 ? Role.White : Role.Eye);
  }
}

/** Dust around an entity, after the outline: a breathing corona and three motes in orbit, comet-tailed. */
function drawDust(f: Frame): void {
  const { r, cx, cy, t, shape } = f;
  const breath = 0.5 + 0.5 * Math.sin(t * 1.3);
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      const d = shape.sdf(x - cx, y - cy, t);
      if (d < 1.5 || d > 7.5) continue;
      const a = Math.atan2(y - cy, x - cx);
      const arms = 0.5 + 0.5 * Math.sin(a * 3 + d * 0.7 - t * 0.9);
      const fall = (1 - (d - 1.5) / 6) ** 2;
      const density = fall * (0.18 + 0.5 * arms) * (0.75 + 0.25 * breath);
      if (r.th(x, y) < density) r.putEmpty(x, y, d < 3.4 ? Role.Eye : arms > 0.6 ? Role.Sec : Role.Fx);
    }
  }
  for (let i = 0; i < 3; i += 1) {
    const tilt = [-0.5, 0.42, 0.05][i] ?? 0;
    const rx = shape.side + 8 + i * 2;
    const speed = 1.1 + i * 0.35;
    for (let k = 0; k < 6; k += 1) {
      const a = t * speed + i * 2.1 - k * 0.13;
      const ox = Math.cos(a) * rx;
      const oy = Math.sin(a) * (4 + i);
      const x = Math.round(cx + ox * Math.cos(tilt) - oy * Math.sin(tilt));
      const y = Math.round(cy + 2 + ox * Math.sin(tilt) + oy * Math.cos(tilt));
      const role = k === 0 ? Role.White : k < 3 ? Role.Eye : Role.Fx;
      // The near half of an orbit passes in front of the body, the far half behind it.
      if (Math.sin(a) > 0 && k < 2) r.put(x, y, role);
      else if (r.th(x, y) < 1.15 - k * 0.2) r.putEmpty(x, y, role);
    }
  }
}

/** Effects of the kind, after the outline: a spirit's glowing aura and drifting motes, an entity's dust. */
export function drawKindFx(f: Frame): void {
  if (f.look.kind === "entity") drawDust(f);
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
