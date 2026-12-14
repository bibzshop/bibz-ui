// The limbs: nine kinds of hands (each arm is one motion group pivoting at the shoulder, ids
// starting with `arm-`), the fifteen items the right hand holds, and the eleven kinds of feet.
import type { Pt } from "../geometry";
import { FLOOR, type BodyFrame } from "./frame";
import { maker, P, type Shape, starPts, TAU, wavePts } from "./shape";

interface Arm {
  /** Under the held item, then over it. */
  under: Shape[];
  over: Shape[];
  hand: Pt;
}

function arm(f: BodyFrame, s: -1 | 1): Arm {
  const n = s < 0 ? "l" : "r";
  const sy = f.shoulder;
  const sx = f.edge(sy, s) - s * 2.5;
  const m = maker("limb", { group: `arm-${n}`, anim: s < 0 ? "arm-l" : "arm-r", origin: P(sx, sy) });
  const at = (dx: number, dy: number) => P(sx + s * dx, sy + dy);
  switch (f.look.hands) {
    case "none":
    case "wings":
      return { under: [], over: [], hand: at(9, 5) };
    case "nubs":
      return {
        under: [],
        over: [m.el(`arm-${n}`, sx + s * 4.5, sy + 2.5, 5, 6.2, f.limb, { rot: -s * 0.5 })],
        hand: at(6.5, 3.5),
      };
    case "tiny":
      return {
        under: [m.ln(`arm-${n}`, [at(0, 0), at(7, 3.5)], 2.6, f.limb)],
        over: [m.el(`arm-${n}-hand`, sx + s * 8, sy + 4, 2.5, 2.5, f.limb)],
        hand: at(8, 4),
      };
    case "gloves":
      return {
        under: [m.ln(`arm-${n}`, [at(0, 0), at(8, 5)], 3.4, f.limb)],
        over: [
          m.el(`arm-${n}-hand`, sx + s * 10.5, sy + 6.5, 5.2, 5, "white"),
          m.ln(`arm-${n}-cuff`, [at(6.2, 1.5), at(4.6, 6.5)], 2.4, "second"),
        ],
        hand: at(10.5, 6),
      };
    case "arms":
      return {
        under: [m.ln(`arm-${n}`, [at(0, 0), at(8, 3), at(12, 10)], 4.4, f.limb)],
        over: [m.el(`arm-${n}-hand`, sx + s * 12.3, sy + 11, 3.8, 3.8, f.limb)],
        hand: at(12.3, 10.5),
      };
    case "robot": {
      const a = s > 0 ? -0.9 : Math.PI - 0.9;
      return {
        under: [m.ln(`arm-${n}`, [at(0, 0), at(6, 4), at(11, 6)], 3.4, "metal-dark")],
        over: [
          m.el(`arm-${n}-joint`, sx + s * 6, sy + 4, 2.7, 2.7, "metal"),
          m.ar(`arm-${n}-clamp`, sx + s * 14, sy + 6.5, 3.8, 3.8, a + 0.95, a + TAU - 0.35, 2.4, "metal"),
        ],
        hand: at(14, 6.5),
      };
    }
    case "claws":
      return {
        under: [m.ln(`arm-${n}`, [at(0, 0), at(8, 5)], 4.4, f.limb)],
        over: [
          ...[-1, 0, 1].map((k) => {
            const a = (s > 0 ? 0.55 : Math.PI - 0.55) + k * 0.6 * s;
            const bx = sx + s * 10 + Math.cos(a) * 3.2;
            const by = sy + 6.5 + Math.sin(a) * 3.2;
            return m.pl(
              `arm-${n}-claw-${k}`,
              [
                P(bx - Math.sin(a) * 1.5, by + Math.cos(a) * 1.5),
                P(bx + Math.cos(a) * 4.6, by + Math.sin(a) * 4.6),
                P(bx + Math.sin(a) * 1.5, by - Math.cos(a) * 1.5),
              ],
              0.4,
              "white",
            );
          }),
          m.el(`arm-${n}-hand`, sx + s * 10, sy + 6.5, 4.2, 4.2, f.limb),
        ],
        hand: at(10, 6),
      };
    case "tentacles":
      return {
        under: [m.ln(`arm-${n}`, [at(0, 0), at(6, 6), at(12, 6), at(15.5, 0), at(13, -4)], 4, f.limb)],
        over: [m.el(`arm-${n}-tip`, sx + s * 13, sy - 4, 2.2, 2.2, f.limb)],
        hand: at(14.5, 1),
      };
  }
}

function wings(f: BodyFrame): Shape[] {
  const sy = f.shoulder - 3;
  return ([-1, 1] as const).flatMap((s) => {
    const x = f.edge(sy, s) - s * 4;
    const m = maker("limb", { group: `wing-${s}`, anim: "flap", origin: P(x, sy) });
    const at = (dx: number, dy: number) => P(x + s * dx, sy + dy);
    return [
      m.pl(
        `wing-${s}`,
        [at(0, -5), at(11, -14), at(19, -11), at(18, -4), at(15, 1), at(15.5, 5), at(11, 6), at(10, 10), at(0, 7)],
        2.6,
        "white",
      ),
      m.ln(`wing-rib-${s}`, [at(3, -2), at(11, -8), at(15, -8)], 1, "second-light"),
      m.ln(`wing-rib2-${s}`, [at(3, 2), at(10, 0)], 1, "second-light"),
    ];
  });
}

function item(f: BodyFrame, [hx, hy]: Pt): Shape[] {
  const m = maker("item", { group: "arm-r" });
  const at = (dx: number, dy: number) => P(hx + dx, hy + dy);
  switch (f.look.item) {
    case "none":
      return [];
    case "mug":
      return [
        m.ar("mug-handle", hx + 8.4, hy - 4.5, 3, 3.2, -Math.PI / 2, Math.PI / 2, 1.9, "second-dark"),
        m.rc("mug", hx + 3, hy - 4.5, 11, 11, 2.2, "second"),
        m.el("mug-rim", hx + 3, hy - 9, 4.4, 1.2, "second-dark"),
        m.ln("mug-steam", wavePts(at(3, -12), at(3.5, -20), 1.6), 1.1, "white", { opacity: 0.85 }),
      ];
    case "book":
      return [
        m.rc("book-pages", hx + 4.2, hy - 4.6, 12, 15, 1.2, "white"),
        m.rc("book", hx + 3, hy - 5.5, 12, 15, 1.4, "second"),
        m.rc("book-label", hx + 3.6, hy - 8.5, 6, 3, 0.6, "second-light"),
        m.ln("book-spine", [at(-1.2, -12), at(-1.2, 1)], 1, "second-dark"),
      ];
    case "wrench":
      return [
        m.ln("wrench", [at(-1.5, 4), at(4.4, -12.5)], 3.2, "metal"),
        m.ar("wrench-jaw", hx + 5.6, hy - 16, 3.7, 3.7, -Math.PI / 2 + 1.25, -Math.PI / 2 + TAU - 0.55, 2.8, "metal"),
        m.el("wrench-hole", hx - 1.2, hy + 3.2, 1, 1, "metal-dark"),
      ];
    case "wand":
      return [
        m.ln("wand", [at(-2, 4), at(4.6, -12.5)], 2.1, "ink"),
        m.ln("wand-tip", [at(3.6, -10), at(4.6, -12.5)], 2.1, "white"),
        m.pl("wand-star", starPts(hx + 6, hy - 17, 5.4), 0.4, "gold"),
      ];
    case "flag":
      return [
        m.ln("flag-pole", [at(0, 4), at(0, -23)], 1.8, "metal-dark"),
        m.pl(
          "flag",
          [at(1, -22.5), at(8, -20.5), at(15.5, -22.5), at(15.5, -12.5), at(8, -10.5), at(1, -12.5)],
          1,
          "second",
        ),
        m.el("flag-knob", hx, hy - 24, 1.7, 1.7, "gold"),
      ];
    case "balloon":
      return [
        m.ln("balloon-string", [at(0, 1), at(3, -9), at(1.6, -17)], 0.9, "ink"),
        m.pl("balloon-knot", [at(1.6, -19.5), at(3.6, -16.4), at(-0.4, -16.4)], 0.5, "second-dark"),
        m.el("balloon", hx + 1.6, hy - 28.5, 8.4, 9.8, "second"),
        m.el("balloon-shine", hx - 1.6, hy - 32.5, 1.8, 2.8, "white", { opacity: 0.7, rot: 0.5 }),
      ];
    case "clipboard":
      return [
        m.rc("clipboard", hx + 4, hy - 5, 13.5, 17, 1.6, "second-dark"),
        m.rc("clipboard-paper", hx + 4, hy - 4.2, 10.5, 13, 0.8, "white"),
        ...[0, 1, 2].map((i) =>
          m.ln(`clipboard-line-${i}`, [at(1, -7 + i * 3.2), at(7 - (i % 2) * 2, -7 + i * 3.2)], 0.8, "metal-dark"),
        ),
        m.rc("clipboard-clip", hx + 4, hy - 13, 6, 3.2, 1.2, "metal"),
      ];
    case "popcorn":
      return [
        ...[
          [-1.5, -9.5, 2.8],
          [2.6, -11.5, 3.1],
          [7, -10, 2.8],
          [4.6, -8.6, 2.6],
          [0.6, -8.4, 2.4],
        ].map(([x, y, r], i) =>
          m.el(`pop-${i}`, hx + (x ?? 0), hy + (y ?? 0), r ?? 2, (r ?? 2) * 0.92, i % 2 ? "gold" : "paper"),
        ),
        m.pl("popcorn", [at(-3.6, -8), at(9.6, -8), at(8, 4.5), at(-2, 4.5)], 1.2, "white"),
        m.ln("popcorn-stripe-l", [at(0.4, -8), at(0.9, 4.5)], 2.2, "alert"),
        m.ln("popcorn-stripe-r", [at(5.6, -8), at(5.1, 4.5)], 2.2, "alert"),
      ];
    case "magnifier":
      return [
        m.ln("magnifier-handle", [at(-1.5, 4), at(3.4, -7.6)], 2.8, "second-dark"),
        m.el("magnifier-lens", hx + 6, hy - 13.5, 6, 6, "glow", { opacity: 0.4 }),
        m.ar("magnifier", hx + 6, hy - 13.5, 6, 6, 0, TAU, 2.1, "metal-dark"),
      ];
    case "pencil":
      return [
        m.el("pencil-eraser", hx - 2.6, hy + 5.4, 1.9, 1.9, "pink"),
        m.ln("pencil", [at(-2, 4), at(4.4, -12)], 3.6, "gold"),
        m.pl("pencil-tip", [at(2.7, -12.6), at(6.1, -11.3), at(6.4, -17.4)], 0.4, "paper"),
        m.el("pencil-lead", hx + 6.1, hy - 16.6, 0.9, 0.9, "ink"),
      ];
    case "coin":
      return [
        m.el("coin", hx + 2.5, hy - 8, 6.8, 6.8, "gold"),
        m.ar("coin-ring", hx + 2.5, hy - 8, 4.6, 4.6, 0, TAU, 1, "white", { opacity: 0.7 }),
        m.ln("coin-mark", [at(2.5, -10.3), at(2.5, -5.7)], 1.3, "white", { opacity: 0.8 }),
      ];
    case "letter":
      return [
        m.rc("letter", hx + 3.5, hy - 5, 15.5, 11, 1.2, "white"),
        m.ln("letter-flap", [at(-3.8, -10), at(3.5, -4), at(10.8, -10)], 1, "metal-dark"),
        m.el("letter-seal", hx + 3.5, hy - 3.6, 2, 2, "alert"),
      ];
    case "calendar":
      return [
        m.rc("calendar", hx + 4, hy - 5.5, 14, 14.5, 2, "white"),
        m.rc("calendar-head", hx + 4, hy - 10.6, 14, 4.4, 1.6, "alert"),
        ...[0, 1, 2, 3].map((i) =>
          m.rc(
            `calendar-day-${i}`,
            hx + 1 + (i % 2) * 6,
            hy - 5 + Math.floor(i / 2) * 3.8,
            3.4,
            2.2,
            0.5,
            i === 3 ? "second" : "metal",
          ),
        ),
        m.ln("calendar-ring-l", [at(0.6, -14.2), at(0.6, -11.2)], 1.3, "metal-dark"),
        m.ln("calendar-ring-r", [at(7.4, -14.2), at(7.4, -11.2)], 1.3, "metal-dark"),
      ];
    case "flower":
      return [
        m.ln("flower-stem", [at(0, 4), at(1.2, -5), at(2.6, -12)], 1.7, "leaf"),
        m.el("flower-leaf", hx + 4.4, hy - 4.4, 3.4, 1.7, "leaf", { rot: -0.6 }),
        ...Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * TAU - Math.PI / 2;
          return m.el(`flower-petal-${i}`, hx + 3 + Math.cos(a) * 4.2, hy - 15.5 + Math.sin(a) * 4.2, 3.2, 3.2, "pink");
        }),
        m.el("flower-heart", hx + 3, hy - 15.5, 2.5, 2.5, "gold"),
      ];
  }
}

/** Arms, hands and the held item; wings go behind the body. */
export function handShapes(f: BodyFrame): { back: Shape[]; front: Shape[] } {
  const left = arm(f, -1);
  const right = arm(f, 1);
  const held = item(f, right.hand);
  if (f.look.hands === "wings" || f.look.hands === "none") {
    // Nothing to hold with: the item floats at the side, bobbing.
    const floating = held.map((s) => ({ ...s, group: "item", anim: "hover" as const, origin: right.hand }));
    return { back: f.look.hands === "wings" ? wings(f) : [], front: floating };
  }
  return { back: [], front: [...left.under, ...left.over, ...right.under, ...held, ...right.over] };
}

/** Feet and legs, behind the body, down to the floor. */
export function feetShapes(f: BodyFrame): Shape[] {
  const { cx, bot, look } = f;
  const hovering = look.kind === "spirit" || look.kind === "orb";
  const m = maker("limb");
  const F = FLOOR;
  const fx = Math.max(6, Math.min(11, f.half(bot - 2) * 0.55));
  const wheel = (id: string, x: number, y: number, r: number) => {
    const w = maker("limb", { group: id, anim: "roll", origin: P(x, y) });
    return [
      w.el(id, x, y, r, r, "ink"),
      w.el(`${id}-hub`, x, y, r * 0.42, r * 0.42, "metal"),
      w.ln(`${id}-spoke`, [P(x - r * 0.75, y), P(x + r * 0.75, y)], 1, "metal"),
      w.ln(`${id}-spoke2`, [P(x, y - r * 0.75), P(x, y + r * 0.75)], 1, "metal"),
    ];
  };
  switch (look.feet) {
    case "none":
      return [];
    case "stubs":
      return hovering
        ? []
        : ([-1, 1] as const).map((s) => m.el(`foot-${s}`, cx + s * fx, F - 3.2, 6.2, 3.6, f.limb, { z: 6 }));
    case "boots":
      return ([-1, 1] as const).flatMap((s) => {
        const x = cx + s * fx;
        return [
          m.rc(`leg-${s}`, x, bot + 1, 5, 9, 1.5, f.limb),
          m.pl(
            `foot-${s}`,
            [
              P(x - s * 3.6, F - 7),
              P(x + s * 3.2, F - 7),
              P(x + s * 8.5, F - 3.6),
              P(x + s * 8.5, F),
              P(x - s * 3.6, F),
            ],
            2,
            "second-dark",
          ),
          m.ln(`boot-cuff-${s}`, [P(x - 3.6, F - 6.6), P(x + 3.4, F - 6.6)], 1.6, "second-light"),
        ];
      });
    case "wheels":
      return [
        m.ln("axle", [P(cx - fx - 3, F - 5.6), P(cx + fx + 3, F - 5.6)], 2.2, "metal-dark"),
        ...wheel("wheel-l", cx - fx - 3, F - 5.6, 5.6),
        ...wheel("wheel-r", cx + fx + 3, F - 5.6, 5.6),
      ];
    case "unicycle": {
      const w = maker("limb", { group: "wheel", anim: "roll", origin: P(cx, F - 7.6) });
      return [
        m.ln("fork", [P(cx, bot - 2), P(cx, F - 7.6)], 2.4, "metal-dark"),
        w.ar("wheel", cx, F - 7.6, 6.4, 6.4, 0, TAU, 2.6, "ink"),
        w.ln("wheel-spoke", [P(cx - 5.4, F - 7.6), P(cx + 5.4, F - 7.6)], 0.9, "metal"),
        w.ln("wheel-spoke2", [P(cx, F - 13), P(cx, F - 2.2)], 0.9, "metal"),
        w.el("wheel-hub", cx, F - 7.6, 1.9, 1.9, "metal"),
        m.rc("seat", cx, bot + 0.6, 13, 3.6, 1.8, "second-dark"),
      ];
    }
    case "jet": {
      const fl = maker("fx", { group: "jet", anim: "flame", origin: P(cx, bot + 4.5) });
      return [
        fl.pl(
          "jet-flame",
          [P(cx - 6.5, bot + 4), P(cx + 6.5, bot + 4), P(cx + 3.2, bot + 9), P(cx, bot + 13.5), P(cx - 3.2, bot + 9)],
          1.6,
          "gold",
        ),
        fl.pl("jet-flame-in", [P(cx - 3, bot + 4), P(cx + 3, bot + 4), P(cx, bot + 8.5)], 1, "alert"),
        m.pl(
          "jet",
          [P(cx - 6.5, bot - 3), P(cx + 6.5, bot - 3), P(cx + 9.2, bot + 5), P(cx - 9.2, bot + 5)],
          1.6,
          "metal-dark",
        ),
        m.ln("jet-rim", [P(cx - 8.4, bot + 3.4), P(cx + 8.4, bot + 3.4)], 1.4, "metal"),
      ];
    }
    case "legs":
      return ([-1, 1] as const).flatMap((s) => {
        const x = cx + s * fx * 0.85;
        return [
          m.ln(`leg-${s}`, [P(x, bot - 2), P(x, F - 3)], 3.6, f.limb),
          m.el(`foot-${s}`, x + s * 2.4, F - 2.6, 5.6, 2.8, "second-dark"),
        ];
      });
    case "spring": {
      const pts: Pt[] = [P(cx, bot - 5)];
      const n = 6;
      for (let i = 0; i < n; i++) pts.push(P(cx + (i % 2 ? 6.5 : -6.5), bot + 1 + ((F - 5 - bot) * (i + 0.5)) / n));
      pts.push(P(cx, F - 3));
      return [
        m.ln("spring", pts, 1.9, "metal", { group: "spring", anim: "spring", origin: P(cx, F - 3) }),
        m.rc("spring-foot", cx, F - 1.6, 19, 3.2, 1.6, "metal-dark"),
      ];
    }
    case "tracks": {
      const hw = Math.max(13, Math.min(25, f.half(bot - 2) + 3));
      return [
        m.rc("track", cx, F - 5.2, hw * 2, 10.4, 5.2, "ink"),
        m.rc("track-in", cx, F - 5.2, hw * 2 - 5, 5.4, 2.7, "metal-dark"),
        ...[-1, 0, 1].flatMap((k) => {
          const w = maker("limb", { group: `track-wheel-${k}`, anim: "roll", origin: P(cx + k * (hw - 5.6), F - 5.2) });
          const x = cx + k * (hw - 5.6);
          return [
            w.el(`track-wheel-${k}`, x, F - 5.2, 2.9, 2.9, "metal"),
            w.ln(`track-spoke-${k}`, [P(x - 2, F - 5.2), P(x + 2, F - 5.2)], 0.9, "metal-dark"),
          ];
        }),
      ];
    }
    case "tentacles":
      return [-1.5, -0.5, 0.5, 1.5].map((k, i) => {
        const x = cx + k * fx * 0.95;
        const s = Math.sign(k);
        return m.ln(
          `leg-${i}`,
          [
            P(x, bot - 4),
            P(x + k * 1.5, F - 4.6),
            P(x + k * 4 + s * 2, F - 1.8),
            P(x + k * 6 + s * 5.5, F - 3.4),
            P(x + k * 6 + s * 6.5, F - 6.4),
          ],
          3.8,
          f.limb,
          { group: `leg-${i}`, anim: "sway", origin: P(x, bot - 4), delay: -i * 0.6 },
        );
      });
    case "hover": {
      const h = maker("fx");
      return [0, 1, 2].map((i) =>
        h.ar(`hover-${i}`, cx, bot + 3.5 + i * 3.6, 13 - i * 3.6, 3.1 - i * 0.7, 0, TAU, 1.7 - i * 0.3, "glow", {
          opacity: 0.95 - i * 0.25,
          anim: "pulse",
          origin: P(cx, bot + 3.5 + i * 3.6),
          delay: i * 0.25,
        }),
      );
    }
  }
}
