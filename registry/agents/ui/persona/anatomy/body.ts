// What is drawn on and around the body itself: the kind's idiom (robot plating, a spirit's wisp, an
// orb's ring, a humanoid's hair and ears, an entity's night sky), the face plate, the eye slots and
// the body's pattern.
import type { PersonaPart } from "../types";
import type { BodyFrame } from "./frame";
import { type EyeSlot, heartPts, maker, P, type Shape, starPts, TAU, type Tone } from "./shape";

/** Hats that leave the top of the head free for a tuft of hair. */
export const OPEN_TOP: ReadonlySet<PersonaPart<"hat">> = new Set([
  "none",
  "antenna",
  "twin",
  "propeller",
  "sprout",
  "halo",
  "bow",
  "flower",
  "headphones",
  "horns",
]);

export interface KindShapes {
  /** Behind everything the persona wears (a halo of dust). */
  far: Shape[];
  /** Behind the body. */
  back: Shape[];
  /** On the body, under the face. */
  on: Shape[];
  /** In front of everything. */
  front: Shape[];
}

export function kindShapes(f: BodyFrame): KindShapes {
  const { cx, cy, top, bot, side, ey, look } = f;
  const d = maker("detail");
  const clip = maker("detail", { clip: "body" });
  switch (look.kind) {
    case "robot": {
      const ear = maker("ear");
      const back: Shape[] = [];
      if (look.hat !== "headphones")
        for (const s of [-1, 1] as const) {
          const x = f.edge(ey + 1, s) + s * 1.5;
          back.push(ear.rc(`ear-${s}`, x, ey + 1, 7, 11, 2.5, "metal-dark"));
          back.push(ear.el(`ear-bolt-${s}`, x + s * 2.6, ey + 1, 1.8, 1.8, "metal"));
        }
      const y = cy + (bot - cy) * 0.66;
      const hw = f.half(y);
      const on = [
        clip.ln("seam", [P(cx - hw, y), P(cx + hw, y)], 1.3, "dark"),
        clip.ln("seam-lip", [P(cx - hw, y + 1.5), P(cx + hw, y + 1.5)], 0.9, "light"),
        d.el("rivet-l", cx - hw + 5.5, y - 4, 1.5, 1.5, "metal"),
        d.el("rivet-r", cx + hw - 5.5, y - 4, 1.5, 1.5, "metal"),
      ];
      return { far: [], back, on, front: [] };
    }
    case "spirit": {
      if (!f.wisp) return { far: [], back: [], on: [], front: [] };
      const b = maker("body", { group: "wisp", anim: "sway", origin: P(cx, bot - 4) });
      const hw = Math.min(13, f.half(bot - 5) * 0.7);
      return {
        far: [],
        back: [
          b.cv(
            "wisp",
            [
              P(cx - hw, bot - 6),
              P(cx + hw, bot - 6),
              P(cx + hw - 1, bot + 2),
              P(cx + hw + 4, bot + 8),
              P(cx + hw - 3, bot + 7.5),
              P(cx + 1, bot + 4),
              P(cx - hw + 3, bot + 1),
            ],
            f.tone,
          ),
          b.el("wisp-1", cx + hw + 7, bot + 10, 2.2, 1.8, f.tone, { opacity: 0.7 }),
        ],
        on: [],
        front: [],
      };
    }
    case "orb": {
      const o = maker("orbit");
      // Low enough for its front half to pass under the mouth.
      const ringY = Math.min(bot - 7, Math.max(cy + 3, f.my - 2));
      const ring = (id: string, a0: number, a1: number) =>
        o.ar(id, cx, ringY, side + 15, 9, a0, a1, 3, "second", { rot: -0.2, tilt: true });
      return {
        far: [],
        back: [ring("ring-back", Math.PI, TAU)],
        on: [
          clip.el("core", cx, cy + 2, side * 0.72, (bot - top) * 0.36, "light", { opacity: 0.55 }),
          clip.el("glint", cx - side * 0.45, top + (cy - top) * 0.42, side * 0.2, side * 0.12, "white", {
            opacity: 0.75,
            rot: -0.6,
          }),
        ],
        front: [ring("ring-front", 0, Math.PI)],
      };
    }
    case "humanoid": {
      const ear = maker("ear");
      const hair = maker("hair");
      const back: Shape[] = [];
      if (look.hat !== "headphones")
        for (const s of [-1, 1] as const) back.push(ear.el(`ear-${s}`, f.edge(ey + 2, s) + s, ey + 2, 3.6, 5, f.tone));
      const hw = (y: number) => f.half(y);
      const line = ey - 9.5 * f.u;
      const on = [
        hair.pl(
          "hair",
          [
            P(cx - side - 4, top - 4),
            P(cx + side + 4, top - 4),
            P(cx + side + 4, ey + 1),
            P(cx + hw(ey - 3) - 3.5, ey - 4),
            P(cx + hw(line) * 0.72, line - 1),
            P(cx + 4, line + 2.5),
            P(cx - hw(line) * 0.3, line - 2.5),
            P(cx - hw(line) * 0.78, line + 1),
            P(cx - hw(ey - 3) + 3.5, ey - 4),
            P(cx - side - 4, ey + 1),
          ],
          2.5,
          "second-dark",
          { clip: "body" },
        ),
      ];
      if (OPEN_TOP.has(look.hat))
        on.push(
          hair.pl(
            "tuft",
            [
              P(cx - 5, top + 2.5),
              P(cx - 1, top - 5),
              P(cx + 2.5, top - 0.5),
              P(cx + 8, top - 3.5),
              P(cx + 8, top + 3),
            ],
            1.5,
            "second-dark",
          ),
        );
      return { far: [], back, on, front: [] };
    }
    case "entity": {
      const fx = maker("fx");
      const h = (bot - top) / 2;
      const mid = (top + bot) / 2;
      const motes = maker("fx", { group: "motes", anim: "spin", origin: P(cx, mid) });
      const R = Math.max(side, h) + 9;
      const back = [
        fx.el("halo", cx, mid, side + 11, h + 10, "glow", { opacity: 0.14 }),
        fx.el("halo-in", cx, mid, side + 5.5, h + 5, "base", { opacity: 0.3 }),
        motes.ar("mote-trail", cx, mid, R, R, -1.1, -0.1, 0.8, "glow", { opacity: 0.5 }),
        motes.el("mote-0", cx + R, mid, 2.2, 2.2, "glow"),
        motes.el("mote-1", cx - R * 0.8, mid + R * 0.6, 1.4, 1.4, "white"),
        motes.el("mote-2", cx - R * 0.5, mid - R * 0.87, 1.1, 1.1, "second-light"),
      ];
      const stars: [number, number, number][] = [
        [-0.62, -0.5, 1],
        [0.5, -0.66, 0.8],
        [0.7, 0.12, 1.1],
        [-0.72, 0.3, 0.8],
        [-0.25, 0.72, 1],
        [0.34, 0.6, 0.7],
        [0.05, -0.82, 0.7],
      ];
      const on = [
        clip.el("dust", cx - 2, mid + h * 0.66, side * 1.05, h * 0.16, "base", { opacity: 0.45, rot: -0.3 }),
        clip.el("dust-2", cx + 6, mid + h * 0.76, side * 0.7, h * 0.09, "glow", { opacity: 0.4, rot: -0.3 }),
        ...stars.map(
          ([x, y, r], i): Shape =>
            i % 3 === 0
              ? fx.pl(`star-${i}`, starPts(cx + x * side * 0.8, mid + y * h * 0.8, r * 2.6, 4, 0.3), 0.2, "white", {
                  clip: "body",
                  anim: "twinkle",
                  delay: i * 0.37,
                })
              : fx.el(`star-${i}`, cx + x * side * 0.8, mid + y * h * 0.8, r, r, i % 2 ? "glow" : "white", {
                  clip: "body",
                  anim: "twinkle",
                  delay: i * 0.37,
                }),
        ),
      ];
      return { far: back, back: [], on, front: [] };
    }
  }
}

/** The plate behind the face, whether the eyes glow on it, and the mouth's own tone if it is off the plate. */
export function facePlate(f: BodyFrame): { shapes: Shape[]; screen: boolean; mouth?: Tone } {
  const { cx, ey, gap, u, look } = f;
  const d = maker("detail", { clip: "body" });
  const dark = f.tone === "deep";
  const face = look.face === "none" && look.kind === "robot" ? "screen" : look.face;
  const wide = look.eyes === "wide" || look.eyes === "big" || look.eyes === "cyclops" ? 3 : 0;
  switch (face) {
    case "none":
      return { shapes: [], screen: dark };
    case "visor":
      return {
        shapes: [d.rc("screen", cx, ey, gap * 2 + 19 * u, 14 * u + wide, 7 * u, "screen")],
        screen: true,
        mouth: dark ? undefined : "ink",
      };
    case "screen": {
      const w = Math.min(f.half(ey) * 2 - 7, gap * 2 + 24 * u);
      const h = 27 * u + wide;
      return {
        shapes: [
          d.rc("screen", cx, ey + 4.5 * u, w, h, 7 * u, "screen"),
          d.ln(
            "screen-glare",
            [P(cx - w / 2 + 5, ey - h / 2 + 9.5 * u), P(cx - w / 2 + 9, ey - h / 2 + 7 * u)],
            1.2,
            "glow",
            {
              opacity: 0.5,
            },
          ),
        ],
        screen: true,
      };
    }
    case "band":
      return {
        shapes: [d.rc("screen", cx, ey, 90, 13 * u + wide, 0, "screen")],
        screen: true,
        mouth: dark ? undefined : "ink",
      };
    case "mask":
      return {
        shapes: [d.rc("mask", cx, ey, gap * 2 + 21 * u, 13 * u + wide, 6.5 * u, "second")],
        screen: dark,
        mouth: undefined,
      };
  }
}

/** Where the eyes sit and how large, for each eye style. */
export function eyeSlots(f: BodyFrame): EyeSlot[] {
  const { cx, ey, gap, u, look } = f;
  const style = look.eyes;
  const pair = (rx: number, ry: number, spread = 0): EyeSlot[] =>
    ([-1, 1] as const).map((side) => ({ cx: cx + side * (gap + spread), cy: ey, rx: rx * u, ry: ry * u, style, side }));
  switch (style) {
    case "dots":
      return pair(2.4, 2.6);
    case "wide":
      return pair(5.6, 6.6, 1);
    case "tall":
      return pair(3, 6.4);
    case "big":
      return pair(6.6, 6.6, 1.5);
    case "visor":
    case "scan":
      return [{ cx, cy: ey, rx: gap + 7 * u, ry: (style === "scan" ? 3 : 3.8) * u, bar: true, style }];
    case "cyclops":
      return [{ cx, cy: ey, rx: 7.6 * u, ry: 8 * u, style }];
    case "heart":
    case "star":
      return pair(5.2, 5.2);
    case "spiral":
    case "dollar":
      return pair(5, 5.4);
    default:
      return pair(4.2, 5);
  }
}

export function patternShapes(f: BodyFrame): Shape[] {
  const { cx, cy, top, bot, side, my, look } = f;
  const p = maker("pattern", { clip: "body" });
  /** Below the face. */
  const y0 = my + 5.5;
  const chest = (y0 + bot) / 2;
  switch (look.pattern) {
    case "plain":
      return [];
    case "stripes": {
      const out: Shape[] = [];
      for (let y = y0, i = 0; y < bot; y += 7.5, i++) out.push(p.rc(`stripe-${i}`, cx, y + 1.6, 90, 3.4, 0, "second"));
      out.push(p.rc("stripe-top", cx, top + 5, 90, 3.4, 0, "second"));
      return out;
    }
    case "spots": {
      const at: [number, number, number][] = [
        [-0.72, -0.5, 4.4],
        [0.66, -0.66, 3.2],
        [0.8, 0.3, 4.6],
        [-0.62, 0.55, 3.4],
        [0.15, 0.86, 3.8],
        [-0.1, -0.9, 2.6],
      ];
      return at.map(([x, y, r], i) =>
        p.el(`spot-${i}`, cx + x * side, cy + y * (bot - cy), r, r * 0.9, "second", { opacity: 0.85 }),
      );
    }
    case "belly":
      return [p.el("belly", cx, bot - 1, f.half(bot - 8) * 0.74, (bot - y0) * 1.05 + 2, "second-light")];
    case "bolts":
      return ([-1, 1] as const).flatMap((sx) =>
        ([-1, 1] as const).flatMap((sy) => {
          const y = sy < 0 ? top + 7 : bot - 7;
          const x = cx + sx * Math.max(4, f.half(y) - 6);
          return [
            maker("pattern").el(`bolt-${sx}${sy}`, x, y, 2.2, 2.2, "metal"),
            maker("pattern").ln(`bolt-slot-${sx}${sy}`, [P(x - 1.2, y - 1.2), P(x + 1.2, y + 1.2)], 0.8, "metal-dark"),
          ];
        }),
      );
    case "seam": {
      const out: Shape[] = [p.ln("stitch", [P(cx, y0 - 1), P(cx, bot)], 1.1, "second-dark")];
      for (let y = y0 + 1, i = 0; y < bot - 1; y += 4.5, i++)
        out.push(p.ln(`stitch-${i}`, [P(cx - 2.6, y), P(cx + 2.6, y)], 1.1, "second-dark"));
      return out;
    }
    case "checker": {
      const out: Shape[] = [];
      const s = 6;
      for (let row = 0; y0 + row * s < bot; row++)
        for (let col = -7; col <= 7; col++)
          if ((row + col) % 2 === 0)
            out.push(
              p.rc(`check-${row}-${col}`, cx + col * s, y0 + row * s + s / 2, s, s, 0, "second", { opacity: 0.9 }),
            );
      return out;
    }
    case "stars": {
      const at: [number, number, number][] = [
        [-0.66, -0.55, 3.6],
        [0.7, -0.5, 3],
        [-0.5, 0.62, 3.2],
        [0.55, 0.66, 4],
        [0, 0.9, 2.6],
      ];
      return at.map(([x, y, r], i) =>
        p.pl(`pstar-${i}`, starPts(cx + x * side, cy + y * (bot - cy), r), 0.3, "second"),
      );
    }
    case "heart":
      return [p.pl("pheart", heartPts(cx, chest + 1, Math.min(5.5, (bot - y0) * 0.5)), 0.4, "second")];
    case "number": {
      const hgt = Math.min(9, bot - y0 - 2);
      const y = chest - hgt / 2 + 0.5;
      return [
        p.el("num-disc", cx, chest + 0.5, hgt * 0.78, hgt * 0.78, "second-light"),
        p.ln("num", [P(cx - 2.2, y + 2.2), P(cx + 0.6, y), P(cx + 0.6, y + hgt)], 1.8, "second-dark"),
      ];
    }
  }
}
