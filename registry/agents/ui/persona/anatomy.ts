// The shared description of a persona's body, in a 120×120 box (floor at y 112): each kind is a
// list of plain shapes (ellipses, rounded rects, polygons, thick lines, arcs) with a tone and a
// role, the head box, where the eyes and the mouth sit and where the hat goes. Every design
// interprets the same list in its own idiom (cut paper, ink line),
// so switching design keeps the persona recognisable. Pure.
import type { Pt } from "./geometry";
import { PERSONA_PARTS, type PersonaEyes, type PersonaHat, type PersonaKind, type PersonaLook, type PersonaSupport } from "./types";

/** The parts the anatomy describes, hence what the designs built on it (paper, line) draw: all of them. */
export const ANATOMY_SUPPORT: PersonaSupport = PERSONA_PARTS;

/** Colour roles; each design maps them to its own colours. */
export type Tone =
  | "base"
  | "dark"
  | "deep"
  | "light"
  | "paper"
  | "screen"
  | "glow"
  | "gold"
  | "leaf"
  | "ink"
  | "blush"
  | "alert"
  | "fg";

export type ShapeRole = "body" | "head" | "limb" | "ear" | "detail" | "acc" | "orbit" | "sign";

interface ShapeBase {
  id: string;
  tone: Tone;
  role: ShapeRole;
  /** Depth offset for the 3D designs (toward the viewer), in box units. */
  z?: number;
}

export type Shape = ShapeBase &
  (
    | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number; rot?: number }
    | { kind: "rect"; cx: number; cy: number; w: number; h: number; r: number }
    | { kind: "poly"; pts: Pt[]; r: number }
    | { kind: "line"; pts: Pt[]; w: number }
    | {
        kind: "arc";
        cx: number;
        cy: number;
        rx: number;
        ry: number;
        a0: number;
        a1: number;
        w: number;
        rot?: number;
        /** The arc is a tilted circle seen from the side: its depth follows the angle. */
        tilt?: boolean;
      }
  );

export interface EyeSlot {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** A visor: one wide bar. */
  bar?: boolean;
}

export interface Anatomy {
  kind: PersonaKind;
  /** Back to front. */
  shapes: Shape[];
  head: { cx: number; cy: number; rx: number; ry: number };
  eyes: EyeSlot[];
  mouth: { cx: number; cy: number; w: number };
  /** Robots: a dark screen behind the eyes, which then glow. */
  screen: boolean;
  /** Spirits and orbs float above their shadow. */
  floats: boolean;
  /** The point the body pivots around (squash, sway). */
  pivot: Pt;
}

const P = (x: number, y: number): Pt => [x, y];

function bodyOf(kind: PersonaKind): Omit<Anatomy, "eyes" | "kind"> {
  switch (kind) {
    case "robot":
      return {
        head: { cx: 60, cy: 52, rx: 30, ry: 24 },
        mouth: { cx: 60, cy: 64, w: 12 },
        screen: true,
        floats: false,
        pivot: P(60, 106),
        shapes: [
          { id: "arm-l", kind: "rect", cx: 35, cy: 90, w: 9, h: 18, r: 4.5, tone: "dark", role: "limb" },
          { id: "arm-r", kind: "rect", cx: 85, cy: 90, w: 9, h: 18, r: 4.5, tone: "dark", role: "limb" },
          { id: "body", kind: "rect", cx: 60, cy: 90, w: 42, h: 32, r: 9, tone: "base", role: "body" },
          { id: "belly", kind: "rect", cx: 60, cy: 95, w: 20, h: 11, r: 4, tone: "light", role: "detail", z: 14 },
          { id: "ear-l", kind: "rect", cx: 28, cy: 53, w: 8, h: 16, r: 3, tone: "dark", role: "ear", z: -4 },
          { id: "ear-r", kind: "rect", cx: 92, cy: 53, w: 8, h: 16, r: 3, tone: "dark", role: "ear", z: -4 },
          { id: "head", kind: "rect", cx: 60, cy: 52, w: 62, h: 48, r: 15, tone: "base", role: "head" },
          { id: "screen", kind: "rect", cx: 60, cy: 54, w: 48, h: 32, r: 10, tone: "screen", role: "detail", z: 18 },
        ],
      };
    case "entity":
      return {
        head: { cx: 60, cy: 58, rx: 29, ry: 25 },
        mouth: { cx: 60, cy: 69, w: 9 },
        screen: false,
        floats: false,
        pivot: P(60, 108),
        shapes: [
          {
            id: "tail",
            kind: "line",
            pts: [P(78, 102), P(92, 98), P(99, 86), P(96, 76)],
            w: 7,
            tone: "dark",
            role: "limb",
            z: -10,
          },
          { id: "body", kind: "ellipse", cx: 60, cy: 93, rx: 23, ry: 16, tone: "base", role: "body" },
          { id: "belly", kind: "ellipse", cx: 60, cy: 97, rx: 12, ry: 9, tone: "light", role: "detail", z: 12 },
          { id: "foot-l", kind: "ellipse", cx: 48, cy: 107, rx: 7, ry: 4, tone: "dark", role: "limb", z: 6 },
          { id: "foot-r", kind: "ellipse", cx: 72, cy: 107, rx: 7, ry: 4, tone: "dark", role: "limb", z: 6 },
          {
            id: "ear-l",
            kind: "poly",
            pts: [P(34, 50), P(36, 22), P(56, 38)],
            r: 4,
            tone: "base",
            role: "ear",
            z: -3,
          },
          {
            id: "ear-r",
            kind: "poly",
            pts: [P(86, 50), P(84, 22), P(64, 38)],
            r: 4,
            tone: "base",
            role: "ear",
            z: -3,
          },
          {
            id: "ear-l-in",
            kind: "poly",
            pts: [P(40, 43), P(40, 30), P(51, 38)],
            r: 2.5,
            tone: "light",
            role: "detail",
            z: 1,
          },
          {
            id: "ear-r-in",
            kind: "poly",
            pts: [P(80, 43), P(80, 30), P(69, 38)],
            r: 2.5,
            tone: "light",
            role: "detail",
            z: 1,
          },
          { id: "head", kind: "ellipse", cx: 60, cy: 58, rx: 29, ry: 25, tone: "base", role: "head" },
          { id: "muzzle", kind: "ellipse", cx: 60, cy: 68, rx: 11, ry: 7.5, tone: "light", role: "detail", z: 20 },
          { id: "nose", kind: "ellipse", cx: 60, cy: 64.5, rx: 3, ry: 2, tone: "ink", role: "detail", z: 25 },
        ],
      };
    case "spirit": {
      const hem: Pt[] = [];
      for (let i = 0; i <= 12; i++) {
        const x = 87 - (54 * i) / 12;
        hem.push(P(x, 100 + Math.sin((i / 12) * Math.PI * 3) * 4 + (i % 2 ? 2 : 0)));
      }
      const dome: Pt[] = [];
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        dome.push(P(60 + Math.cos(a) * 27, 56 + Math.sin(a) * 29));
      }
      return {
        head: { cx: 60, cy: 58, rx: 27, ry: 28 },
        mouth: { cx: 60, cy: 70, w: 8 },
        screen: false,
        floats: true,
        pivot: P(60, 100),
        shapes: [
          { id: "arm-l", kind: "ellipse", cx: 33, cy: 76, rx: 5, ry: 9, rot: 0.6, tone: "light", role: "limb", z: 4 },
          { id: "arm-r", kind: "ellipse", cx: 87, cy: 76, rx: 5, ry: 9, rot: -0.6, tone: "light", role: "limb", z: 4 },
          {
            id: "body",
            kind: "poly",
            pts: [...dome, P(87, 72), ...hem, P(33, 72)],
            r: 3,
            tone: "light",
            role: "head",
          },
        ],
      };
    }
    case "orb":
      return {
        head: { cx: 60, cy: 56, rx: 29, ry: 29 },
        mouth: { cx: 60, cy: 68, w: 8 },
        screen: false,
        floats: true,
        pivot: P(60, 92),
        shapes: [
          {
            id: "ring-back",
            kind: "arc",
            cx: 60,
            cy: 60,
            rx: 46,
            ry: 11,
            a0: Math.PI,
            a1: Math.PI * 2,
            w: 3.5,
            rot: -0.2,
            tilt: true,
            tone: "light",
            role: "orbit",
          },
          { id: "head", kind: "ellipse", cx: 60, cy: 56, rx: 29, ry: 29, tone: "base", role: "head" },
          { id: "core", kind: "ellipse", cx: 60, cy: 59, rx: 17, ry: 15, tone: "light", role: "detail", z: 22 },
          {
            id: "ring-front",
            kind: "arc",
            cx: 60,
            cy: 60,
            rx: 46,
            ry: 11,
            a0: 0,
            a1: Math.PI,
            w: 3.5,
            rot: -0.2,
            tilt: true,
            tone: "light",
            role: "orbit",
          },
        ],
      };
    case "humanoid":
      return {
        head: { cx: 60, cy: 54, rx: 21, ry: 24 },
        mouth: { cx: 60, cy: 66, w: 9 },
        screen: false,
        floats: false,
        pivot: P(60, 112),
        shapes: [
          {
            id: "torso",
            kind: "poly",
            pts: [P(24, 113), P(30, 92), P(46, 84), P(74, 84), P(90, 92), P(96, 113)],
            r: 7,
            tone: "dark",
            role: "body",
          },
          {
            id: "collar",
            kind: "poly",
            pts: [P(50, 84), P(70, 84), P(60, 98)],
            r: 2,
            tone: "light",
            role: "detail",
            z: 8,
          },
          { id: "neck", kind: "rect", cx: 60, cy: 80, w: 14, h: 14, r: 5, tone: "base", role: "body", z: -4 },
          { id: "ear-l", kind: "ellipse", cx: 39, cy: 57, rx: 4, ry: 6, tone: "base", role: "ear", z: -3 },
          { id: "ear-r", kind: "ellipse", cx: 81, cy: 57, rx: 4, ry: 6, tone: "base", role: "ear", z: -3 },
          { id: "head", kind: "ellipse", cx: 60, cy: 54, rx: 21, ry: 24, tone: "base", role: "head" },
          {
            id: "hair",
            kind: "poly",
            pts: [
              P(38, 54),
              P(38, 38),
              P(48, 29),
              P(62, 27),
              P(76, 32),
              P(83, 44),
              P(82, 54),
              P(76, 41),
              P(56, 42),
              P(44, 44),
            ],
            r: 5,
            tone: "deep",
            role: "detail",
            z: 14,
          },
        ],
      };
  }
}

function eyesOf(eyes: PersonaEyes, a: Omit<Anatomy, "eyes" | "kind">, kind: PersonaKind): EyeSlot[] {
  const { cx } = a.head;
  const y = kind === "robot" ? 51 : kind === "humanoid" ? 55 : kind === "creature" ? 56 : a.head.cy - 2;
  const gap = kind === "humanoid" ? 8.5 : kind === "robot" ? 11 : 11;
  switch (eyes) {
    case "round":
      return [
        { cx: cx - gap, cy: y, rx: 4.2, ry: 5 },
        { cx: cx + gap, cy: y, rx: 4.2, ry: 5 },
      ];
    case "dots":
      return [
        { cx: cx - gap, cy: y, rx: 2.4, ry: 2.6 },
        { cx: cx + gap, cy: y, rx: 2.4, ry: 2.6 },
      ];
    case "wide":
      return [
        { cx: cx - gap - 1, cy: y, rx: 6, ry: 7 },
        { cx: cx + gap + 1, cy: y, rx: 6, ry: 7 },
      ];
    case "visor":
      return [{ cx, cy: y, rx: gap + 7, ry: 3.6, bar: true }];
    case "cyclops":
      return [{ cx, cy: y, rx: 7.5, ry: 8 }];
    default:
      return [
        { cx: cx - gap, cy: y, rx: 4.2, ry: 5 },
        { cx: cx + gap, cy: y, rx: 4.2, ry: 5 },
      ];
  }
}

/** The hat as shapes, sitting on the head. */
function hatOf(hat: PersonaHat, a: Omit<Anatomy, "eyes" | "kind">, kind: PersonaKind): Shape[] {
  const { cx, cy, rx, ry } = a.head;
  const top = kind === "robot" ? cy - 24 : kind === "humanoid" ? cy - 26 : cy - ry;
  switch (hat) {
    case "none":
      return [];
    case "antenna":
      return [
        { id: "antenna", kind: "line", pts: [P(cx, top + 2), P(cx, top - 12)], w: 2.6, tone: "dark", role: "acc" },
        { id: "antenna-ball", kind: "ellipse", cx, cy: top - 15, rx: 4.6, ry: 4.6, tone: "glow", role: "acc" },
      ];
    case "horns": {
      const w = rx * 0.55;
      return [
        {
          id: "horn-l",
          kind: "poly",
          pts: [P(cx - w - 6, top + 7), P(cx - w - 13, top - 13), P(cx - w + 4, top + 3)],
          r: 2.5,
          tone: "paper",
          role: "acc",
          z: -2,
        },
        {
          id: "horn-r",
          kind: "poly",
          pts: [P(cx + w + 6, top + 7), P(cx + w + 13, top - 13), P(cx + w - 4, top + 3)],
          r: 2.5,
          tone: "paper",
          role: "acc",
          z: -2,
        },
      ];
    }
    case "halo":
      return [
        {
          id: "halo",
          kind: "arc",
          cx,
          cy: top - 9,
          rx: 17,
          ry: 4.5,
          a0: 0,
          a1: Math.PI * 2,
          w: 3,
          tone: "gold",
          role: "acc",
          tilt: true,
        },
      ];
    case "crown":
      return [
        {
          id: "crown",
          kind: "poly",
          pts: [
            P(cx - 14, top + 3),
            P(cx - 16, top - 12),
            P(cx - 7, top - 4),
            P(cx, top - 15),
            P(cx + 7, top - 4),
            P(cx + 16, top - 12),
            P(cx + 14, top + 3),
          ],
          r: 1.5,
          tone: "gold",
          role: "acc",
          z: 6,
        },
      ];
    case "sprout":
      return [
        {
          id: "stem",
          kind: "line",
          pts: [P(cx, top + 3), P(cx + 1, top - 5), P(cx + 3, top - 10)],
          w: 2.2,
          tone: "leaf",
          role: "acc",
        },
        {
          id: "leaf-l",
          kind: "ellipse",
          cx: cx - 6,
          cy: top - 10,
          rx: 7,
          ry: 3.6,
          rot: 0.5,
          tone: "leaf",
          role: "acc",
        },
        {
          id: "leaf-r",
          kind: "ellipse",
          cx: cx + 9,
          cy: top - 13,
          rx: 6,
          ry: 3.2,
          rot: -0.6,
          tone: "leaf",
          role: "acc",
        },
      ];
    case "headphones": {
      const side = rx + (kind === "humanoid" ? 3 : 2);
      const cupY = kind === "robot" ? cy : cy - 2;
      return [
        {
          id: "band",
          kind: "arc",
          cx,
          cy: cupY - 2,
          rx: side,
          ry: cupY - 2 - (top - 6),
          a0: Math.PI * 1.05,
          a1: Math.PI * 1.95,
          w: 3.6,
          tone: "ink",
          role: "acc",
          z: 2,
        },
        { id: "cup-l", kind: "rect", cx: cx - side, cy: cupY, w: 9, h: 16, r: 4.5, tone: "deep", role: "acc", z: 6 },
        { id: "cup-r", kind: "rect", cx: cx + side, cy: cupY, w: 9, h: 16, r: 4.5, tone: "deep", role: "acc", z: 6 },
      ];
    }
    default:
      return [];
  }
}

/** The anatomy of a look. Pure. */
export function personaAnatomy(look: PersonaLook): Anatomy {
  const { kind, eyes, hat } = look;
  const body = bodyOf(kind);
  // Robots hide their ears under headphones; a hat-like hat sits in front of the head.
  const shapes = hat === "headphones" ? body.shapes.filter((s) => s.role !== "ear") : body.shapes;
  return {
    ...body,
    kind,
    shapes: [...shapes, ...hatOf(hat, body, kind)],
    eyes: eyesOf(eyes, body, kind),
  };
}

/** The view box of a framing: the whole body, or a square around the head. */
export function personaViewBox(anatomy: Anatomy, framing: "full" | "head"): [number, number, number, number] {
  if (framing === "full") return [5, 7, 110, 110];
  const { cx, cy, rx, ry } = anatomy.head;
  const half = Math.max(rx, ry) * 1.42;
  return [cx - half, cy - half - 3, half * 2, half * 2];
}
