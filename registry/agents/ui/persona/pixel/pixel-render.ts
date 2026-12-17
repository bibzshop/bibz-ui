// Copied from Myne (packages/ui/src/lib/persona/render.ts and the crop of
// components/persona/persona.tsx), Leo's own code. A look (bibz `PersonaLook`) instead of Myne's
// spec, the species idiom of `kind` layered in (pixel-kind.ts), and three more activities (pixel-acts.ts).
import type { PersonaLook } from "../types";
import { drawActBack, drawActFront, drawActFx, holdsItem } from "./pixel-acts";
import { AURAS, glitchAura } from "./pixel-aura";
import { BACK, drawBackFront } from "./pixel-back";
import { drawBody, drawFeetFx, drawShadow, drawStateFx, FEET, PATTERNS, SHAPES } from "./pixel-body";
import { drawEyes, drawMoodFx, drawMouth, FACE_ACCESSORIES, faceLayout, MOODS, PLATES } from "./pixel-face";
import type { Frame, PixelMood, PixelState } from "./pixel-frame";
import { drawCosmos, drawKindBack, drawKindFront, drawKindFx, glowsFace, hovers, wisps } from "./pixel-kind";
import { createRaster, GRID, outline, type Raster, Role } from "./pixel-raster";
import { drawNeckBack, HANDS, HAT_RISE, HATS, ITEMS, NECK } from "./pixel-wear";

export interface PixelFrameInput {
  readonly look: PersonaLook;
  /** Seconds; any monotonic clock. Fixed `t` = a still frame. */
  readonly t: number;
  readonly state?: PixelState | undefined;
  readonly mood?: PixelMood | undefined;
}

/** Myne's options at their defaults: 4×4 Bayer grain, ink outline, ground shadow. */
const GRAIN = 4;

/** The face plate drawn: `visor` eyes bring their own plate when the face has none. */
const plateOf = (look: PersonaLook) =>
  look.eyes === "visor" && (look.face === "none" || look.face === "mask") ? "visor" : look.face;

/** Lay out one frame: where the body sits, where face and hands landed. */
function layout(r: Raster, input: PixelFrameInput): Frame {
  const { look } = input;
  const state = input.state ?? "idle";
  const mood = input.mood ?? "neutral";
  const m = MOODS[mood];
  const t = m.slow ? input.t * 0.5 : input.t;
  const shape = SHAPES[look.shape];

  const hover = hovers(look.kind);
  const floats =
    hover ||
    look.feet === "none" ||
    look.feet === "jet" ||
    look.feet === "hover" ||
    look.hands === "wings" ||
    look.back === "jetpack";
  let bob = Math.round(Math.sin(t * 2.2) * (floats ? 1.6 : 0.7) + (state === "listen" ? -1 : 0));
  if (m.hop) bob -= Math.round(Math.abs(Math.sin(t * 5)) * m.hop);
  if (m.jump && t % 1.6 < 0.25) bob -= 2;
  if (m.sink) bob += m.sink;
  const shake = m.shake ? Math.round(Math.sin(t * 40) * m.shake) : 0;

  const cx = 36 + shake;
  const cy0 = hover ? 38 : 40;
  const cy = cy0 + bob;
  const fy = cy + shape.faceY;
  const fw = shape.faceW;
  const face = faceLayout(plateOf(look), fy);
  const inBody = (x: number, y: number) => shape.sdf(x - cx, y - cy, t) <= 0;
  const halfAt = (dy: number) => {
    let w = 0;
    for (let x = 0; x < 26; x += 1) if (shape.sdf(x, dy, t) <= 0) w = x;
    return w;
  };

  // Hand poses: down at the sides; up to the ear to listen, at the chin to
  // think, waving while it talks, on the keys to type, at the mouth to eat,
  // both up to cheer. Without hands, a held item floats instead.
  const reach = shape.side + 4;
  const sway = Math.round(Math.sin(t * 2.2));
  const my = face.my;
  const bottom = cy + shape.bottom;
  let handL: readonly [number, number] = [cx - reach, cy + 5 + sway];
  let handR: readonly [number, number] = [cx + reach, cy + 5 - sway];
  if (state === "listen") handR = [cx + reach - 1, fy - 3];
  if (state === "think") handL = [cx - 4, my + 4];
  if (state === "speak") handR = [cx + reach + 1, cy - 3 + Math.round(Math.sin(t * 8) * 3)];
  if (state === "type") {
    const tap = Math.floor(t * 9) % 2;
    handL = [cx - 7, bottom - 2 - tap];
    handR = [cx + 7, bottom - 3 + tap];
  }
  if (state === "eat") handR = [cx + 5, my + 2 + (Math.floor(t * 3.5) % 2)];
  if (state === "cheer") {
    const wave = Math.round(Math.sin(t * 9) * 2);
    handL = [cx - reach - 1, cy + shape.top + 6 + wave];
    handR = [cx + reach + 1, cy + shape.top + 6 - wave];
  }
  if (look.hands === "none" && state !== "eat") handR = [cx + shape.side + 6, cy + 3 + sway];

  return {
    r,
    look,
    shape,
    t,
    state,
    mood,
    floats,
    cx,
    cy,
    cy0,
    level: 0.5,
    top: cy + shape.top,
    bottom,
    side: shape.side,
    fy,
    fw,
    ey: face.ey,
    my,
    sep: Math.max(4, Math.round(fw * 0.22)),
    eyeRole: glowsFace(look) ? Role.Eye : face.eyeRole,
    mouthRole: glowsFace(look) ? Role.Eye : face.mouthRole,
    handL,
    handR,
    inBody,
    halfAt,
  };
}

/** Draw one frame into a fresh role raster. Pure — no DOM. */
export function rasterizePixel(input: PixelFrameInput): Raster {
  const r = createRaster(GRAIN);
  const f = layout(r, input);
  const { look } = input;
  const aura = AURAS[look.aura];
  // back → front
  aura.back?.(f);
  drawNeckBack(f);
  BACK[look.back](f);
  drawKindBack(f);
  if (!wisps(look)) FEET[look.feet](f);
  if (look.kind === "entity") drawCosmos(f);
  else drawBody(f);
  PATTERNS[look.pattern](f);
  drawBackFront(f);
  drawKindFront(f);
  if (look.eyes === "visor" && look.face === "mask") PLATES.mask(f);
  PLATES[plateOf(look)](f);
  drawEyes(f);
  drawMouth(f);
  FACE_ACCESSORIES[look.faceAcc](f);
  NECK[look.neck](f);
  HATS[look.hat](f);
  drawActBack(f);
  if (holdsItem(f.state)) ITEMS[look.item](f);
  HANDS[look.hands](f);
  drawActFront(f);
  aura.front?.(f);
  outline(r);
  drawShadow(f);
  drawFeetFx(f);
  drawStateFx(f);
  drawActFx(f);
  drawKindFx(f);
  aura.fx?.(f);
  drawMoodFx(f);
  if (look.aura === "glitch") glitchAura(f);
  return r;
}

const SHADOW_ALPHA = 110;
/** A spirit's body lets the page show through. */
const SPIRIT_ALPHA = 200;

const isBody = (role: number) => role === Role.BodyDark || role === Role.Body || role === Role.BodyLight;

/** Paint a raster into RGBA pixels (GRID×GRID) with a role → RGB table (`buildPalette`). */
export function paintRaster(
  r: Raster,
  look: PersonaLook,
  pal: ReadonlyArray<readonly [number, number, number]>,
  out: Uint8ClampedArray,
): void {
  const ghost = look.kind === "spirit";
  for (let i = 0; i < GRID * GRID; i += 1) {
    const role = r.buf[i] ?? 0;
    const o = i * 4;
    if (!role) {
      out[o + 3] = 0;
      continue;
    }
    const c = pal[role] ?? [0, 0, 0];
    out[o] = c[0];
    out[o + 1] = c[1];
    out[o + 2] = c[2];
    out[o + 3] = role === Role.Shadow ? SHADOW_ALPHA : ghost && isBody(role) ? SPIRIT_ALPHA : 255;
  }
}

/**
 * Crop square for a look's head framing: from the top of the hat to under the mouth, no wider than
 * it has to be, so eyes, mouth and face accessories fill a small tile. It depends on the shape and
 * the hat, never on the frame: a cropped persona does not twitch as it bobs.
 */
export function stableCrop(look: PersonaLook): readonly [number, number, number] {
  const shape = SHAPES[look.shape];
  const cy = hovers(look.kind) ? 38 : 40;
  const from = cy + shape.top - HAT_RISE[look.hat] - 2;
  const to = cy + shape.faceY + 10;
  const size = Math.max(shape.faceW + 8, to - from);
  return [36 - size / 2, (from + to) / 2 - size / 2, size];
}

export { GRID };
