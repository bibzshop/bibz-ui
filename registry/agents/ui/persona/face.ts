// The face and the mood's sign as plain geometry: eye and mouth marks for each expression (a
// filled shape or a stroke), and the sign as anatomy shapes with their animation. The designs
// paint these marks their own way (glossy beads, cut paper, ink, facets). Pure.
import type { EyeSlot, MouthSlot, Shape, Tone } from "./anatomy";
import { heartPts, starPts } from "./anatomy/shape";
import type { EyeState, MoodSign, MouthState } from "./expression";
import { f1, type Pt, polyPath } from "./geometry";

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
  /** A mark with its own colour (a glint, a tooth, a tongue); the design's ink without it. */
  tone?: Tone;
}

const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f1(cx - rx)} ${f1(cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0Z`;

const bar = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f1(cx - rx + ry)} ${f1(cy - ry)}H${f1(cx + rx - ry)}A${f1(ry)} ${f1(ry)} 0 0 1 ${f1(cx + rx - ry)} ${f1(cy + ry)}H${f1(cx - rx + ry)}A${f1(ry)} ${f1(ry)} 0 0 1 ${f1(cx - rx + ry)} ${f1(cy - ry)}Z`;

const seg = (...pts: number[]) => {
  let d = "";
  for (let i = 0; i < pts.length; i += 2) d += `${i ? "L" : "M"}${f1(pts[i] ?? 0)} ${f1(pts[i + 1] ?? 0)}`;
  return d;
};

/**
 * The marks of one eye in a state. The slot's style decides how the eye looks when it is open (also
 * wide, or looking up); closed, happy, half-shut and crossed-out eyes are the same for every style.
 */
export function eyeMarks(slot: EyeSlot, state: EyeState): FaceMark[] {
  const { cx, rx, ry } = slot;
  const style = slot.style ?? (slot.bar ? "visor" : "round");
  const side = slot.side ?? 1;
  const k = state === "wide" ? 1.18 : state === "up" ? 0.94 : 1;
  const cy = state === "up" ? slot.cy - ry * 0.28 : slot.cy;
  const a = rx * k;
  const b = ry * (state === "wide" ? 1.24 : k);
  const w = Math.max(1.5, Math.min(2.4, Math.min(rx, ry) * 0.5));
  const mark = (mode: "fill" | "stroke", d: string, tone?: Tone, sw = w): FaceMark => ({
    d,
    mode,
    w: sw,
    part: "eye",
    cx,
    cy,
    rx: a,
    ry: b,
    tone,
  });
  const fill = (d: string, tone?: Tone) => mark("fill", d, tone);
  const stroke = (d: string, sw?: number) => mark("stroke", d, undefined, sw);
  const glint = (dx: number, dy: number, r: number) =>
    fill(ellipse(cx + a * dx, cy + b * dy, Math.max(0.7, a * r), Math.max(0.7, a * r)), "white");
  const cross = (x: number, y: number, r: number) =>
    stroke(seg(x - r, y - r, x + r, y + r) + seg(x + r, y - r, x - r, y + r));
  const arcUp = stroke(
    `M${f1(cx - rx)} ${f1(cy + ry * 0.35)}Q${f1(cx)} ${f1(cy - ry * 1.1)} ${f1(cx + rx)} ${f1(cy + ry * 0.35)}`,
  );
  switch (state) {
    case "closed":
      return [
        stroke(
          slot.bar
            ? seg(cx - rx, cy, cx + rx, cy)
            : `M${f1(cx - rx)} ${f1(cy)}Q${f1(cx)} ${f1(cy + ry * 0.9)} ${f1(cx + rx)} ${f1(cy)}`,
        ),
      ];
    case "happy":
      return [arcUp];
    case "x": {
      const r = Math.min(rx, ry, 5) * 0.85;
      return slot.bar ? [cross(cx - rx * 0.5, cy, r), cross(cx + rx * 0.5, cy, r)] : [cross(cx, cy, r)];
    }
    case "half":
      return slot.bar
        ? [fill(bar(cx, cy + ry * 0.4, rx, ry * 0.55))]
        : [
            fill(
              `M${f1(cx - rx)} ${f1(cy - ry * 0.1)}A${f1(rx)} ${f1(ry * 0.85)} 0 0 0 ${f1(cx + rx)} ${f1(cy - ry * 0.1)}Z`,
            ),
            ...(style === "angry" || style === "sad" ? [brow(slot, style, cy, w)] : []),
          ];
  }
  switch (style) {
    case "round":
    case "dots":
    case "tall":
      return [fill(ellipse(cx, cy, a, b))];
    case "wide":
      return [fill(ellipse(cx, cy, a, b)), glint(-0.3, -0.38, 0.3)];
    case "big":
      return [fill(ellipse(cx, cy, a, b)), glint(-0.32, -0.34, 0.32), glint(0.36, 0.34, 0.15)];
    case "cyclops":
      return [fill(ellipse(cx, cy, a, b)), glint(-0.34, -0.36, 0.26)];
    case "line":
      return [stroke(seg(cx - a, cy, cx + a, cy))];
    case "sleepy":
      return [
        fill(`M${f1(cx - a)} ${f1(cy)}A${f1(a)} ${f1(b * 0.9)} 0 0 0 ${f1(cx + a)} ${f1(cy)}Z`),
        stroke(seg(cx - a - 1.2, cy, cx + a + 1.2, cy), 1.5),
      ];
    case "happy":
      return [arcUp];
    case "visor":
      return [fill(bar(cx, cy, a, b))];
    case "scan":
      return [stroke(bar(cx, cy, a, b), 1.2), fill(bar(cx + a * 0.34, cy, a * 0.3, b * 0.62))];
    case "x":
      return [cross(cx, cy, Math.min(a, b) * 0.85)];
    case "heart":
      return [fill(polyPath(heartPts(cx, cy + b * 0.12, a)), "pink")];
    case "star":
      return [fill(polyPath(starPts(cx, cy, a * 1.15)))];
    case "angry":
    case "sad":
      return [fill(ellipse(cx, cy + b * 0.1, a, b * 0.9)), brow(slot, style, cy, w)];
    case "spiral": {
      let d = "";
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const ang = t * Math.PI * 4.5 * side;
        d += `${i ? "L" : "M"}${f1(cx + Math.cos(ang) * a * t)} ${f1(cy + Math.sin(ang) * b * t)}`;
      }
      return [stroke(d, 1.4)];
    }
    case "dollar":
      return [
        stroke(
          `M${f1(cx + a * 0.62)} ${f1(cy - b * 0.52)}C${f1(cx - a * 1.25)} ${f1(cy - b * 1.3)} ${f1(cx - a * 1.25)} ${f1(cy)} ${f1(cx)} ${f1(cy)}C${f1(cx + a * 1.25)} ${f1(cy)} ${f1(cx + a * 1.25)} ${f1(cy + b * 1.3)} ${f1(cx - a * 0.62)} ${f1(cy + b * 0.52)}`,
          1.5,
        ),
        stroke(seg(cx, cy - b * 1.15, cx, cy + b * 1.15), 1.2),
      ];
  }
}

/** A slanted brow: toward the nose for angry, away from it for sad. */
function brow(slot: EyeSlot, style: "angry" | "sad", cy: number, w: number): FaceMark {
  const { cx, rx, ry } = slot;
  const side = slot.side ?? 1;
  const tilt = style === "angry" ? 1 : -1;
  const y = cy - ry * 1.25;
  return {
    d: seg(cx + side * rx * 1.25, y - tilt * ry * 0.42, cx - side * rx * 1.05, y + tilt * ry * 0.42),
    mode: "stroke",
    w,
    part: "eye",
    cx,
    cy,
    rx,
    ry,
  };
}

const RESTING: ReadonlySet<MouthState> = new Set(["smile", "small", "flat"]);

/**
 * The marks of the mouth in a state. The look's mouth (`mouth.style`) is the resting mouth: it shows
 * while the mood asks for a quiet mouth, and the mood's own mouth (a grin, an o, chewing) replaces it.
 */
export function mouthMarks(mouth: MouthSlot, state: MouthState): FaceMark[] {
  const { cx, w } = mouth;
  const style = mouth.style ?? "smile";
  const my = mouth.cy;
  // Under a mustache the mouth sits lower.
  const cy = style === "mustache" ? my + w * 0.32 : my;
  const sw = Math.max(1.4, w * 0.16);
  const mark = (mode: "fill" | "stroke", d: string, rx: number, ry: number, tone?: Tone): FaceMark => ({
    d,
    mode,
    w: sw,
    part: "mouth",
    cx,
    cy,
    rx,
    ry,
    tone: tone ?? mouth.tone,
  });
  const stroke = (d: string) => mark("stroke", d, w / 2, w / 4);
  const fill = (d: string, rx: number, ry: number, tone?: Tone) => mark("fill", d, rx, ry, tone);
  const h = w / 2;
  const smile = stroke(`M${f1(cx - h)} ${f1(cy)}Q${f1(cx)} ${f1(cy + w * 0.45)} ${f1(cx + h)} ${f1(cy)}`);
  const grin = fill(
    `M${f1(cx - h)} ${f1(cy - 0.5)}Q${f1(cx)} ${f1(cy + w * 0.95)} ${f1(cx + h)} ${f1(cy - 0.5)}Z`,
    h,
    w * 0.4,
  );
  const mustache = fill(
    `M${f1(cx)} ${f1(my - 1.6)}C${f1(cx - h * 0.5)} ${f1(my - w * 0.4)} ${f1(cx - h * 1.25)} ${f1(my - w * 0.2)} ${f1(cx - h * 1.6)} ${f1(my + w * 0.2)}C${f1(cx - h * 1.05)} ${f1(my + w * 0.22)} ${f1(cx - h * 0.5)} ${f1(my + w * 0.3)} ${f1(cx)} ${f1(my + 0.4)}C${f1(cx + h * 0.5)} ${f1(my + w * 0.3)} ${f1(cx + h * 1.05)} ${f1(my + w * 0.22)} ${f1(cx + h * 1.6)} ${f1(my + w * 0.2)}C${f1(cx + h * 1.25)} ${f1(my - w * 0.2)} ${f1(cx + h * 0.5)} ${f1(my - w * 0.4)} ${f1(cx)} ${f1(my - 1.6)}Z`,
    h * 1.6,
    w * 0.3,
  );
  const ofState = (s: MouthState): FaceMark[] => {
    switch (s) {
      case "smile":
        return [smile];
      case "small":
        return [stroke(`M${f1(cx - h * 0.5)} ${f1(cy)}Q${f1(cx)} ${f1(cy + w * 0.22)} ${f1(cx + h * 0.5)} ${f1(cy)}`)];
      case "flat":
        return [stroke(seg(cx - h * 0.6, cy + 1, cx + h * 0.6, cy + 1))];
      case "open":
        return [fill(ellipse(cx, cy + 1, w * 0.32, w * 0.26), w * 0.32, w * 0.26)];
      case "o":
        return [fill(ellipse(cx, cy + 1.5, w * 0.2, w * 0.26), w * 0.2, w * 0.26)];
      case "grin":
        return [grin];
      case "chew":
        return [fill(ellipse(cx, cy + 1, w * 0.26, w * 0.18), w * 0.26, w * 0.18)];
      case "zigzag": {
        const q = w / 4;
        return [stroke(`M${f1(cx - h)} ${f1(cy + 1)}l${f1(q)} ${-2}l${f1(q)} 2l${f1(q)} ${-2}l${f1(q)} 2`)];
      }
    }
  };
  if (!RESTING.has(state)) return style === "mustache" ? [...ofState(state), mustache] : ofState(state);
  switch (style) {
    case "smile":
      return ofState(state);
    case "none":
      return [];
    case "small":
    case "flat":
    case "o":
    case "grin":
    case "zigzag":
      return ofState(style);
    case "teeth":
      return [
        grin,
        fill(
          `M${f1(cx - h * 0.84)} ${f1(cy - 0.2)}H${f1(cx + h * 0.84)}L${f1(cx + h * 0.62)} ${f1(cy + w * 0.2)}H${f1(cx - h * 0.62)}Z`,
          h * 0.8,
          w * 0.1,
          "white",
        ),
      ];
    case "cat":
      return [
        stroke(
          `M${f1(cx - h)} ${f1(cy - 0.5)}Q${f1(cx - h * 0.5)} ${f1(cy + w * 0.5)} ${f1(cx)} ${f1(cy)}Q${f1(cx + h * 0.5)} ${f1(cy + w * 0.5)} ${f1(cx + h)} ${f1(cy - 0.5)}`,
        ),
      ];
    case "fang":
      return [
        smile,
        fill(
          `M${f1(cx - h * 0.62)} ${f1(cy + w * 0.14)}L${f1(cx - h * 0.2)} ${f1(cy + w * 0.21)}L${f1(cx - h * 0.44)} ${f1(cy + w * 0.6)}Z`,
          h * 0.2,
          w * 0.2,
          "white",
        ),
      ];
    case "grill": {
      const top = cy - w * 0.12;
      const bot = cy + w * 0.34;
      return [
        stroke(
          `M${f1(cx - h)} ${f1(top)}H${f1(cx + h)}V${f1(bot)}H${f1(cx - h)}Z${[-0.5, 0, 0.5].map((k) => `M${f1(cx + k * h)} ${f1(top)}V${f1(bot)}`).join("")}`,
        ),
      ];
    }
    case "tongue":
      return [grin, fill(ellipse(cx + h * 0.12, cy + w * 0.4, w * 0.2, w * 0.15), w * 0.2, w * 0.15, "pink")];
    case "mustache":
      return [...ofState("small"), mustache];
    case "pout":
      return [
        stroke(`M${f1(cx - h * 0.55)} ${f1(cy + 2)}Q${f1(cx)} ${f1(cy - w * 0.24)} ${f1(cx + h * 0.55)} ${f1(cy + 2)}`),
      ];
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
