// The shared description of a persona, in a 120×120 box (floor at y 111): the whole look as plain
// shapes (ellipses, rounded rects, polygons, thick lines, arcs), back to front, each with a tone
// and a role, plus where the eyes and the mouth sit. The body is one mass from the look's `shape`;
// the kind is an idiom layered on it; every part of the wardrobe is drawn. The designs built on it
// (paper, line) interpret the same list in their own idiom, so switching design keeps the persona
// recognisable. Pure. The drawings live in `anatomy/`.
import { auraShapes } from "./anatomy/aura";
import { eyeSlots, facePlate, kindShapes, patternShapes } from "./anatomy/body";
import { FLOOR, personaFrame } from "./anatomy/frame";
import { faceAccShapes, hatShapes } from "./anatomy/head";
import { feetShapes, handShapes } from "./anatomy/limbs";
import type { Anatomy, Shape } from "./anatomy/shape";
import { backShapes, neckShapes } from "./anatomy/wear";
import { shapeBox } from "./geometry";
import { PERSONA_PARTS, type PersonaLook, type PersonaSupport } from "./types";

export type { Anatomy, EyeSlot, MouthSlot, Shape, ShapeAnim, ShapeBase, ShapeRole, Tone } from "./anatomy/shape";

/** The parts the anatomy describes, hence what the designs built on it (paper, line) draw: all of them. */
export const ANATOMY_SUPPORT: PersonaSupport = PERSONA_PARTS;

/** The anatomy of a look. Pure. */
export function personaAnatomy(look: PersonaLook): Anatomy {
  const f = personaFrame(look);
  const kind = kindShapes(f);
  const hat = hatShapes(f);
  const neck = neckShapes(f);
  const hands = handShapes(f);
  const aura = auraShapes(f);
  const plate = facePlate(f);
  const body: Shape = { id: "body", kind: "poly", pts: f.outline, r: 0, smooth: true, tone: f.tone, role: "body" };
  const under = [
    ...aura.back,
    ...kind.far,
    ...backShapes(f),
    ...neck.back,
    ...hat.back,
    ...kind.back,
    ...hands.back,
    ...feetShapes(f),
    body,
    ...patternShapes(f),
    ...kind.on,
    ...plate.shapes,
    ...neck.front,
  ];
  const over = [...faceAccShapes(f), ...hat.front, ...hands.front, ...kind.front, ...aura.front];
  return {
    kind: look.kind,
    shapes: [...under, ...over],
    faceAt: under.length,
    head: { cx: f.cx, cy: (f.top + f.bot) / 2, rx: f.side, ry: (f.bot - f.top) / 2 },
    eyes: eyeSlots(f),
    mouth: { cx: f.cx, cy: f.my, w: 10 * f.u, style: look.mouth, tone: plate.mouth },
    screen: plate.screen,
    floats: f.floats,
    pivot: [f.cx, f.floats ? f.bot : FLOOR],
  };
}

/** The view box of a framing: the whole body, or a square around the face that grows to take in a tall hat. */
export function personaViewBox(anatomy: Anatomy, framing: "full" | "head"): [number, number, number, number] {
  if (framing === "full") return [5, 7, 110, 110];
  const { cx, cy, rx, ry } = anatomy.head;
  const half = Math.max(rx, ry) * 1.22 + 4;
  const floor = cy - ry * 0.26 + half;
  let top = floor - half * 2;
  for (const s of anatomy.shapes) if (s.role === "hat") top = Math.min(top, shapeBox(s)[1] - 2);
  const size = Math.min(floor - top, half * 2.9);
  return [cx - size / 2, floor - size, size, size];
}
