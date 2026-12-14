// What the head wears: the twenty-six hats (the parts behind the body, such as ears and a hood's
// back, and the parts in front) and the face accessories, painted over the face.
import type { Frame } from "./frame";
import { crownPts } from "./frame";
import { maker, P, type Shape, starPts, TAU } from "./shape";

export function hatShapes(f: Frame): { back: Shape[]; front: Shape[] } {
  const { cx, top, ey, look } = f;
  const h = maker("hat");
  /** Half width of the head where a hat sits. */
  const hw = Math.max(9, Math.min(22, f.half(top + 6)));
  const sit = top + 5;
  const front = (...shapes: Shape[]) => ({ back: [], front: shapes });
  switch (look.hat) {
    case "none":
      return front();
    case "antenna":
      return front(
        h.ln("antenna", [P(cx, top + 2), P(cx, top - 11)], 2.4, "metal-dark"),
        h.el("antenna-ball", cx, top - 13.5, 4.2, 4.2, "glow"),
      );
    case "twin":
      return front(
        ...([-1, 1] as const).flatMap((s) => {
          const x = cx + s * hw * 0.5;
          const y = f.top + (f.half(top + 3) > hw * 0.5 ? 2 : 5);
          return [
            h.ln(`antenna-${s}`, [P(x, y), P(x + s * 4, top - 9)], 2.2, "metal-dark"),
            h.el(`antenna-ball-${s}`, x + s * 4.6, top - 11, 3.4, 3.4, "glow"),
          ];
        }),
      );
    case "propeller": {
      const blade = maker("hat", { group: "propeller", anim: "prop", origin: P(cx, top - 9) });
      return front(
        h.el("prop-cap", cx, top + 1.5, 8, 4.5, "second"),
        h.ln("prop-stem", [P(cx, top), P(cx, top - 9)], 2, "metal-dark"),
        blade.el("blade-l", cx - 8, top - 9.5, 8, 2.6, "second-light"),
        blade.el("blade-r", cx + 8, top - 9.5, 8, 2.6, "second-light"),
        h.el("prop-hub", cx, top - 9.5, 2.2, 2.2, "gold"),
      );
    }
    case "cap": {
      const y0 = top + 10;
      const w = f.half(y0);
      return front(
        h.pl("cap", crownPts(f, y0, 1.6), 2, "second"),
        h.pl(
          "cap-brim",
          [P(cx - 2, y0 - 2.5), P(cx + w + 11, y0 - 1.5), P(cx + w + 12, y0 + 1.5), P(cx - 2, y0 + 1.5)],
          1.5,
          "second-dark",
        ),
        h.el("cap-button", cx, top - 1.6, 2.2, 1.4, "second-dark"),
      );
    }
    case "beanie": {
      const y0 = top + 10;
      const w = f.half(y0);
      return front(
        h.pl("beanie", crownPts(f, y0, 2.4), 3, "second"),
        h.rc("beanie-fold", cx, y0 - 1, w * 2 + 6, 6, 3, "second-light"),
        h.el("beanie-pom", cx, top - 4.5, 4.6, 4.4, "white"),
      );
    }
    case "tophat":
      return front(
        h.rc("tophat", cx, sit - 12, hw * 1.25, 20, 2, "second-dark"),
        h.rc("tophat-band", cx, sit - 5.5, hw * 1.25, 4, 0, "second-light"),
        h.rc("tophat-brim", cx, sit - 1.5, hw * 2 + 3, 3.6, 1.8, "second-dark"),
      );
    case "crown": {
      const w = Math.min(hw, 15);
      return front(
        h.pl(
          "crown",
          [
            P(cx - w, sit),
            P(cx - w - 2, sit - 14),
            P(cx - w * 0.48, sit - 7),
            P(cx, sit - 16),
            P(cx + w * 0.48, sit - 7),
            P(cx + w + 2, sit - 14),
            P(cx + w, sit),
          ],
          1.2,
          "gold",
          { z: 6 },
        ),
        h.el("crown-gem", cx, sit - 4, 2, 2, "alert"),
        h.el("crown-gem-l", cx - w * 0.6, sit - 3.5, 1.3, 1.3, "glow"),
        h.el("crown-gem-r", cx + w * 0.6, sit - 3.5, 1.3, 1.3, "glow"),
      );
    }
    case "party":
      return front(
        h.pl("party", [P(cx - 9, sit - 1), P(cx + 4, sit - 24), P(cx + 11, sit + 1)], 1.5, "second"),
        h.ln("party-stripe", [P(cx - 3.5, sit - 9), P(cx + 8, sit - 7)], 2.2, "second-light"),
        h.ln("party-stripe-2", [P(cx + 0.5, sit - 16), P(cx + 6, sit - 15)], 2, "second-light"),
        h.el("party-pom", cx + 4, sit - 25, 3.2, 3.2, "glow"),
      );
    case "cowboy": {
      const w = hw + 13;
      return front(
        h.pl(
          "cowboy-brim",
          [
            P(cx - w, sit - 5),
            P(cx - w * 0.55, sit - 0.5),
            P(cx + w * 0.55, sit - 0.5),
            P(cx + w, sit - 5),
            P(cx + w * 0.6, sit + 3),
            P(cx - w * 0.6, sit + 3),
          ],
          2.5,
          "second-dark",
        ),
        h.pl(
          "cowboy",
          [
            P(cx - hw * 0.78, sit),
            P(cx - hw * 0.62, sit - 14),
            P(cx - 2, sit - 11.5),
            P(cx + hw * 0.62, sit - 14),
            P(cx + hw * 0.78, sit),
          ],
          3,
          "second",
        ),
        h.rc("cowboy-band", cx, sit - 2.2, hw * 1.5, 3, 0, "second-light"),
      );
    }
    case "wizard": {
      const w = hw + 7;
      return front(
        h.pl(
          "wizard",
          [
            P(cx - hw * 0.8, sit - 1),
            P(cx - 2, sit - 17),
            P(cx + 9, sit - 27),
            P(cx + 4, sit - 13),
            P(cx + hw * 0.8, sit - 1),
          ],
          2,
          "second",
        ),
        h.el("wizard-brim", cx, sit - 0.5, w, 3.6, "second-dark"),
        h.pl("wizard-star", starPts(cx + 0.5, sit - 9, 3.4), 0.3, "gold"),
      );
    }
    case "chef": {
      const w = Math.min(hw, 15);
      return front(
        h.el("chef-puff-l", cx - w * 0.62, sit - 14, w * 0.62, 7.5, "white"),
        h.el("chef-puff-r", cx + w * 0.62, sit - 14, w * 0.62, 7.5, "white"),
        h.el("chef-puff", cx, sit - 17, w * 0.7, 8, "white"),
        h.rc("chef-band", cx, sit - 5, w * 1.7, 10, 2, "white"),
        h.ln("chef-fold", [P(cx - w * 0.85, sit - 9), P(cx + w * 0.85, sit - 9)], 0.9, "metal"),
      );
    }
    case "headphones": {
      const side = f.half(ey) + 2;
      return front(
        h.ar("band", cx, ey, side, ey - top + 5, Math.PI * 1.04, Math.PI * 1.96, 3.4, "ink", { z: 2 }),
        h.rc("cup-l", cx - side, ey + 1, 8, 15, 4, "second", { z: 6 }),
        h.rc("cup-r", cx + side, ey + 1, 8, 15, 4, "second", { z: 6 }),
      );
    }
    case "cat":
    case "bear":
    case "bunny": {
      const e = maker("ear");
      const x = hw * 0.66;
      const y = top + (f.half(top + 4) > x ? 3 : 7);
      const back = ([-1, 1] as const).flatMap((s): Shape[] => {
        const ex = cx + s * x;
        if (look.hat === "cat")
          return [
            e.pl(`cat-ear-${s}`, [P(ex - s * 7.5, y + 4), P(ex + s * 4.5, y - 13), P(ex + s * 8, y + 5)], 2.5, f.tone),
            e.pl(
              `cat-ear-in-${s}`,
              [P(ex - s * 3, y + 3), P(ex + s * 3.6, y - 7.5), P(ex + s * 5.5, y + 3.5)],
              1.5,
              "pink",
            ),
          ];
        if (look.hat === "bear")
          return [
            e.el(`bear-ear-${s}`, ex, y - 3, 7, 7, f.tone),
            e.el(`bear-ear-in-${s}`, ex, y - 3, 3.6, 3.6, "pink"),
          ];
        return [
          e.el(`bunny-ear-${s}`, ex + s * 2, y - 12, 4.8, 15, f.tone, { rot: s * 0.16 }),
          e.el(`bunny-ear-in-${s}`, ex + s * 2, y - 11, 2.2, 10.5, "pink", { rot: s * 0.16 }),
        ];
      });
      return { back, front: [] };
    }
    case "sprout":
      return front(
        h.ln("stem", [P(cx, top + 2), P(cx + 1, top - 5), P(cx + 3, top - 9)], 2, "leaf"),
        h.el("leaf-l", cx - 4.5, top - 9.5, 6.5, 3.3, "leaf", { rot: 0.5 }),
        h.el("leaf-r", cx + 9, top - 12, 5.6, 3, "leaf", { rot: -0.6 }),
      );
    case "halo":
      return front(
        h.ar("halo", cx, top - 8, Math.min(hw, 16), 4.2, 0, TAU, 2.8, "gold", {
          tilt: true,
          anim: "hover",
          origin: P(cx, top - 8),
        }),
      );
    case "horns": {
      const w = hw * 0.72;
      return {
        back: ([-1, 1] as const).map((s) =>
          h.pl(
            `horn-${s}`,
            [
              P(cx + s * (w - 5), top + 9),
              P(cx + s * (w + 1), top - 3),
              P(cx + s * (w + 9), top - 11),
              P(cx + s * (w + 8), top),
              P(cx + s * (w + 5), top + 9),
            ],
            2,
            "white",
            { z: -2 },
          ),
        ),
        front: [],
      };
    }
    case "beret":
      return front(
        h.el("beret", cx - 3, sit - 3.5, hw + 5, 6.4, "second", { rot: -0.12 }),
        h.rc("beret-band", cx, sit, hw * 1.5, 2.6, 1.3, "second-dark"),
        h.ln("beret-stalk", [P(cx - 2, sit - 9.5), P(cx - 1, sit - 12.5)], 1.6, "second-dark"),
      );
    case "viking": {
      const y0 = top + 11;
      const w = f.half(y0);
      const horn = (s: -1 | 1) =>
        h.pl(
          `viking-horn-${s}`,
          [
            P(cx + s * (w - 3), y0 - 2),
            P(cx + s * (w + 7), y0 - 4),
            P(cx + s * (w + 10), y0 - 15),
            P(cx + s * (w + 3), y0 - 8),
            P(cx + s * (w - 3), y0 - 8),
          ],
          2,
          "white",
        );
      return {
        back: [horn(-1), horn(1)],
        front: [
          h.pl("viking", crownPts(f, y0, 1.8), 2, "metal"),
          h.rc("viking-band", cx, y0 - 1.5, w * 2 + 4, 4, 1.5, "metal-dark"),
          h.rc("viking-nose", cx, y0 + 2.5, 3.4, 7, 1.5, "metal-dark"),
          h.el("viking-rivet", cx, y0 - 1.5, 1.2, 1.2, "gold"),
        ],
      };
    }
    case "bow": {
      const x = cx + hw * 0.5;
      const y = top + (f.half(top + 3) > hw * 0.5 ? 0 : 4);
      return front(
        h.pl("bow-l", [P(x, y), P(x - 9, y - 6), P(x - 9, y + 5)], 2, "second"),
        h.pl("bow-r", [P(x, y), P(x + 9, y - 6), P(x + 9, y + 5)], 2, "second"),
        h.el("bow-knot", x, y - 0.3, 2.8, 3.2, "second-dark"),
      );
    }
    case "flower": {
      const x = cx + hw * 0.55;
      const y = top + (f.half(top + 3) > hw * 0.55 ? 0 : 4);
      return front(
        ...Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * TAU - Math.PI / 2;
          return h.el(`petal-${i}`, x + Math.cos(a) * 4.4, y + Math.sin(a) * 4.4, 3.4, 3.4, "second-light");
        }),
        h.el("flower-heart", x, y, 2.6, 2.6, "gold"),
      );
    }
    case "mohawk": {
      const pts = [P(cx - 4, top + 5)];
      for (let i = 0; i < 5; i++) {
        const y = top + 4 + i * 2.2;
        pts.push(P(cx - 3 + i * 1.5, top - 12 + i * 1.5), P(cx + i * 1.8, y - 5));
      }
      pts.push(P(cx + 5, top + 6));
      return front(h.pl("mohawk", pts, 0.8, "second"));
    }
    case "helmet": {
      const y0 = Math.max(top + 9, ey - 9 * f.u);
      const w = f.half(y0);
      return front(
        h.pl("helmet", crownPts(f, y0, 2.6), 3, "metal"),
        h.rc("helmet-rim", cx, y0 - 0.5, w * 2 + 7, 4.2, 2, "metal-dark"),
        h.ln("helmet-ridge", [P(cx, y0 - 3), P(cx, top - 3)], 3, "second"),
        h.el("helmet-rivet-l", cx - w + 2, y0 - 0.5, 1.1, 1.1, "white"),
        h.el("helmet-rivet-r", cx + w - 2, y0 - 0.5, 1.1, 1.1, "white"),
      );
    }
    case "hood": {
      const y0 = Math.max(top + 9, ey - 9 * f.u);
      const yb = Math.min(f.bot - 6, ey + 14 * f.u);
      const rim = crownPts(f, y0, 3.2);
      return {
        back: [maker("back").pl("hood-back", crownPts(f, yb, 4.2), 4, "second-dark")],
        front: [
          h.pl(
            "hood",
            [...rim.slice(0, 10), P(cx - 3, top - 7), P(cx + 4, top - 5.5), ...rim.slice(10)],
            2.5,
            "second",
          ),
          h.ln("hood-cord-l", [P(cx - f.half(yb) + 2, yb - 2), P(cx - f.half(yb) + 4, yb + 5)], 1.3, "second-light"),
          h.ln("hood-cord-r", [P(cx + f.half(yb) - 2, yb - 2), P(cx + f.half(yb) - 4, yb + 5)], 1.3, "second-light"),
        ],
      };
    }
  }
}

export function faceAccShapes(f: Frame): Shape[] {
  const { cx, ey, gap, u, look } = f;
  const a = maker("acc");
  const one = look.eyes === "cyclops" || look.eyes === "visor" || look.eyes === "scan";
  const r = (look.eyes === "wide" || look.eyes === "big" ? 8.6 : 7) * u;
  const ex = (s: -1 | 1) => cx + s * Math.max(gap, r + 1);
  const hwAt = f.half(ey);
  switch (look.faceAcc) {
    case "none":
      return [];
    case "glasses":
      return [
        a.ar("glass-l", ex(-1), ey, r, r, 0, TAU, 1.5, "ink"),
        a.ar("glass-r", ex(1), ey, r, r, 0, TAU, 1.5, "ink"),
        a.ln("glass-bridge", [P(ex(-1) + r, ey - 1), P(cx, ey - 2.4), P(ex(1) - r, ey - 1)], 1.5, "ink"),
      ];
    case "sunglasses":
      return [
        a.ln("shade-arm", [P(cx - hwAt, ey - 2.5), P(cx + hwAt, ey - 2.5)], 1.6, "ink", { clip: "body" }),
        a.rc("shade-l", ex(-1), ey + 0.5, r * 2, r * 1.5, r * 0.6, "ink"),
        a.rc("shade-r", ex(1), ey + 0.5, r * 2, r * 1.5, r * 0.6, "ink"),
        a.ln("shade-glint", [P(ex(-1) - r * 0.5, ey + 1), P(ex(-1) - r * 0.1, ey - 2)], 1.1, "white", { opacity: 0.7 }),
        a.ln("shade-glint-r", [P(ex(1) - r * 0.5, ey + 1), P(ex(1) - r * 0.1, ey - 2)], 1.1, "white", { opacity: 0.7 }),
      ];
    case "monocle": {
      const x = one ? cx : ex(1);
      const rr = one ? r + 3 : r;
      return [
        a.el("monocle-lens", x, ey, rr, rr, "white", { opacity: 0.22 }),
        a.ar("monocle", x, ey, rr, rr, 0, TAU, 1.6, "gold"),
        a.ln(
          "monocle-chain",
          [P(x + rr * 0.7, ey + rr * 0.7), P(x + rr + 3, ey + 9), P(x + rr + 1, ey + 16)],
          0.9,
          "gold",
        ),
      ];
    }
    case "eyepatch": {
      const x = one ? cx : ex(-1);
      return [
        a.ln("patch-strap", [P(cx - hwAt, ey - 8 * u), P(x, ey), P(cx + hwAt, ey - 5 * u)], 1.4, "ink", {
          clip: "body",
        }),
        a.pl(
          "patch",
          [
            P(x - r, ey - r * 0.75),
            P(x + r, ey - r * 0.75),
            P(x + r * 0.8, ey + r * 0.6),
            P(x, ey + r),
            P(x - r * 0.8, ey + r * 0.6),
          ],
          2.5,
          "ink",
        ),
      ];
    }
    case "blush":
      return ([-1, 1] as const).map((s) =>
        a.el(`blush-${s}`, cx + s * (gap + 6.5 * u), ey + 7 * u, 3.8 * u, 2.4 * u, "pink", {
          opacity: 0.75,
          clip: "body",
        }),
      );
    case "freckles":
      return ([-1, 1] as const).flatMap((s) =>
        [
          [5, 6.5],
          [8, 5.2],
          [7, 8.4],
        ].map(([dx, dy], i) =>
          a.el(`freckle-${s}-${i}`, cx + s * (gap + (dx ?? 0) * u - 2), ey + (dy ?? 0) * u, 0.8, 0.8, "dark"),
        ),
      );
    case "bandaid": {
      const x = cx + gap + 5 * u;
      const y = ey - 9 * u;
      return [
        a.rc("bandaid", x, y, 9, 4, 2, "paper"),
        a.rc("bandaid-pad", x, y, 3, 3, 0.5, "pink", { opacity: 0.8 }),
      ].map((s) => ({ ...s, clip: "body" as const }));
    }
    case "goggles": {
      const g = r + 1.5;
      const pos: number[] = one ? [cx] : [ex(-1) - 0.5, ex(1) + 0.5];
      return [
        a.rc("goggle-strap", cx, ey, 90, 4.5, 0, "second-dark", { clip: "body" }),
        ...pos.flatMap((x, i) => [
          a.el(`goggle-lens-${i}`, x, ey, g, g, "glow", { opacity: 0.3 }),
          a.ar(`goggle-${i}`, x, ey, g, g, 0, TAU, 2.6, "metal"),
        ]),
      ];
    }
  }
}
