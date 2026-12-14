// The face and the mood's sign as plain geometry: eye and mouth marks for each expression (a
// filled shape or a stroke), and the sign as anatomy shapes with their animation. The designs
// paint these marks their own way (glossy beads, cut paper, ink, facets). Pure.
import type { EyeSlot, Shape } from "./anatomy";
import type { EyeState, MoodSign, MouthState } from "./expression";
import { f1, type Pt } from "./geometry";

export interface FaceMark {
  d: string;
  mode: "fill" | "stroke";
  /** Stroke width, box units. */
  w: number;
  part: "eye" | "mouth";
  /** Centre and size: where a design puts a catchlight or a facet. */
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f1(cx - rx)} ${f1(cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0Z`;

const bar = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f1(cx - rx + ry)} ${f1(cy - ry)}H${f1(cx + rx - ry)}A${f1(ry)} ${f1(ry)} 0 0 1 ${f1(cx + rx - ry)} ${f1(cy + ry)}H${f1(cx - rx + ry)}A${f1(ry)} ${f1(ry)} 0 0 1 ${f1(cx - rx + ry)} ${f1(cy - ry)}Z`;

/** The marks of one eye in a state. */
export function eyeMarks(slot: EyeSlot, state: EyeState): FaceMark[] {
  const { cx, cy, rx, ry } = slot;
  const w = Math.max(1.5, Math.min(rx, ry) * 0.5);
  const fill = (d: string, x = cx, y = cy, a = rx, b = ry): FaceMark => ({
    d,
    mode: "fill",
    w,
    part: "eye",
    cx: x,
    cy: y,
    rx: a,
    ry: b,
  });
  const stroke = (d: string): FaceMark => ({ d, mode: "stroke", w, part: "eye", cx, cy, rx, ry });
  const shape = slot.bar ? bar : ellipse;
  switch (state) {
    case "open":
      return [fill(shape(cx, cy, rx, ry))];
    case "wide":
      return [fill(shape(cx, cy, rx * 1.18, ry * 1.25), cx, cy, rx * 1.18, ry * 1.25)];
    case "up":
      return [fill(shape(cx, cy - ry * 0.25, rx * 0.92, ry * 0.9), cx, cy - ry * 0.25, rx * 0.92, ry * 0.9)];
    case "half":
      return [
        fill(
          `M${f1(cx - rx)} ${f1(cy - ry * 0.1)}A${f1(rx)} ${f1(ry * 0.85)} 0 0 0 ${f1(cx + rx)} ${f1(cy - ry * 0.1)}Z`,
          cx,
          cy + ry * 0.3,
          rx,
          ry * 0.5,
        ),
      ];
    case "closed":
      return [stroke(`M${f1(cx - rx)} ${f1(cy)}Q${f1(cx)} ${f1(cy + ry * 0.9)} ${f1(cx + rx)} ${f1(cy)}`)];
    case "happy":
      return [
        stroke(
          `M${f1(cx - rx)} ${f1(cy + ry * 0.35)}Q${f1(cx)} ${f1(cy - ry * 1.1)} ${f1(cx + rx)} ${f1(cy + ry * 0.35)}`,
        ),
      ];
    case "x": {
      const pairs: Pt[] = slot.bar
        ? [
            [cx - rx * 0.5, cy],
            [cx + rx * 0.5, cy],
          ]
        : [[cx, cy]];
      const k = Math.min(rx, ry) * 0.85;
      return pairs.map(([x, y]) =>
        stroke(
          `M${f1(x - k)} ${f1(y - k)}L${f1(x + k)} ${f1(y + k)}M${f1(x + k)} ${f1(y - k)}L${f1(x - k)} ${f1(y + k)}`,
        ),
      );
    }
  }
}

/** The marks of the mouth in a state. */
export function mouthMarks(mouth: { cx: number; cy: number; w: number }, state: MouthState): FaceMark[] {
  const { cx, cy, w } = mouth;
  const sw = Math.max(1.4, w * 0.16);
  const stroke = (d: string): FaceMark => ({ d, mode: "stroke", w: sw, part: "mouth", cx, cy, rx: w / 2, ry: w / 4 });
  const fill = (d: string, rx: number, ry: number): FaceMark => ({
    d,
    mode: "fill",
    w: sw,
    part: "mouth",
    cx,
    cy,
    rx,
    ry,
  });
  const h = w / 2;
  switch (state) {
    case "smile":
      return [stroke(`M${f1(cx - h)} ${f1(cy)}Q${f1(cx)} ${f1(cy + w * 0.45)} ${f1(cx + h)} ${f1(cy)}`)];
    case "small":
      return [stroke(`M${f1(cx - h * 0.5)} ${f1(cy)}Q${f1(cx)} ${f1(cy + w * 0.22)} ${f1(cx + h * 0.5)} ${f1(cy)}`)];
    case "flat":
      return [stroke(`M${f1(cx - h * 0.6)} ${f1(cy + 1)}L${f1(cx + h * 0.6)} ${f1(cy + 1)}`)];
    case "open":
      return [fill(ellipse(cx, cy + 1, w * 0.32, w * 0.26), w * 0.32, w * 0.26)];
    case "o":
      return [fill(ellipse(cx, cy + 1.5, w * 0.2, w * 0.26), w * 0.2, w * 0.26)];
    case "grin":
      return [
        fill(
          `M${f1(cx - h)} ${f1(cy - 0.5)}Q${f1(cx)} ${f1(cy + w * 0.95)} ${f1(cx + h)} ${f1(cy - 0.5)}Z`,
          h,
          w * 0.4,
        ),
      ];
    case "chew":
      return [fill(ellipse(cx, cy + 1, w * 0.26, w * 0.18), w * 0.26, w * 0.18)];
    case "zigzag": {
      const q = w / 4;
      return [stroke(`M${f1(cx - h)} ${f1(cy + 1)}l${f1(q)} ${-2}l${f1(q)} 2l${f1(q)} ${-2}l${f1(q)} 2`)];
    }
  }
}

export interface SignPart {
  shape: Shape;
  /** CSS animation name (without the `persona-` prefix). */
  anim: "rise" | "pulse" | "pop" | "twinkle" | "fall" | "flicker" | "press";
  delay: number;
}

const zig = (x: number, y: number, s: number): Pt[] => [
  [x, y],
  [x + s, y],
  [x, y + s],
  [x + s, y + s],
];

const star = (x: number, y: number, r: number): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const k = i % 2 ? r * 0.32 : r;
    pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k]);
  }
  return pts;
};

/** The mood's sign as shapes near `at` (the top right of the head). */
export function signParts(sign: MoodSign | undefined, at: Pt, mouth: Pt): SignPart[] {
  if (!sign) return [];
  const [x, y] = at;
  const base = { role: "sign" as const };
  switch (sign) {
    case "zzz":
      return [0, 1, 2].map((i) => ({
        shape: {
          ...base,
          id: `z${i}`,
          kind: "line",
          pts: zig(x - 4 + i * 6, y + 2 - i * 7, 4 + i * 1.6),
          w: 1.8,
          tone: "fg",
        },
        anim: "rise",
        delay: i * 0.7,
      }));
    case "dots":
      return [0, 1, 2].map((i) => ({
        shape: {
          ...base,
          id: `d${i}`,
          kind: "ellipse",
          cx: x - 4 + i * 5,
          cy: y + 4 - i * 5,
          rx: 1.6 + i * 1.1,
          ry: 1.6 + i * 1.1,
          tone: "glow",
        },
        anim: "pulse",
        delay: i * 0.25,
      }));
    case "keys":
      return [0, 1, 2].map((i) => ({
        shape: { ...base, id: `k${i}`, kind: "rect", cx: x - 6 + i * 6.5, cy: y + 6, w: 5, h: 4, r: 1, tone: "glow" },
        anim: "press",
        delay: i * 0.18,
      }));
    case "bang":
      return [
        {
          shape: { ...base, id: "bang", kind: "rect", cx: x, cy: y - 2, w: 3.6, h: 11, r: 1.8, tone: "gold" },
          anim: "pop",
          delay: 0,
        },
        {
          shape: { ...base, id: "bang-dot", kind: "ellipse", cx: x, cy: y + 7, rx: 2, ry: 2, tone: "gold" },
          anim: "pop",
          delay: 0,
        },
      ];
    case "sparkles":
      return [
        {
          shape: { ...base, id: "s0", kind: "poly", pts: star(x, y, 6), r: 0.4, tone: "gold" },
          anim: "twinkle",
          delay: 0,
        },
        {
          shape: { ...base, id: "s1", kind: "poly", pts: star(x - 76, y + 8, 4.5), r: 0.4, tone: "gold" },
          anim: "twinkle",
          delay: 0.4,
        },
        {
          shape: { ...base, id: "s2", kind: "poly", pts: star(x + 2, y + 22, 3.5), r: 0.3, tone: "glow" },
          anim: "twinkle",
          delay: 0.8,
        },
      ];
    case "waves":
      return [0, 1, 2].map((i) => ({
        shape: {
          ...base,
          id: `w${i}`,
          kind: "arc",
          cx: x - 10,
          cy: y + 14,
          rx: 5 + i * 4,
          ry: 6 + i * 4,
          a0: -0.9,
          a1: 0.9,
          w: 1.8,
          tone: "glow",
        },
        anim: "pulse",
        delay: i * 0.3,
      }));
    case "crumbs":
      return [0, 1, 2].map((i) => ({
        shape: {
          ...base,
          id: `c${i}`,
          kind: "rect",
          cx: mouth[0] - 5 + i * 5,
          cy: mouth[1] + 8,
          w: 2.6,
          h: 2.6,
          r: 0.6,
          tone: "gold",
        },
        anim: "fall",
        delay: i * 0.35,
      }));
    case "bolt":
      return [
        {
          shape: {
            ...base,
            id: "bolt",
            kind: "poly",
            pts: [
              [x + 2, y - 9],
              [x - 5, y + 2],
              [x, y + 2],
              [x - 2, y + 11],
              [x + 6, y - 1],
              [x + 1, y - 1],
            ],
            r: 0.5,
            tone: "alert",
          },
          anim: "flicker",
          delay: 0,
        },
      ];
  }
}
