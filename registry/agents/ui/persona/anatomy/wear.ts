// What the body wears: nine things round the neck (under the face) and nine on the back, which show
// behind the body.
import { FLOOR, type BodyFrame } from "./frame";
import { maker, P, type Shape, starPts, TAU, wavePts } from "./shape";

/** Neck wear: `back` is a cape's cloth, behind the body. */
export function neckShapes(f: BodyFrame): { back: Shape[]; front: Shape[] } {
  const { cx, bot, side, look } = f;
  const w = maker("wear");
  const clip = maker("wear", { clip: "body" });
  const ny = Math.min(f.my + 9 * f.u, bot - 5);
  const hw = f.half(ny);
  const front = (...shapes: Shape[]) => ({ back: [], front: shapes });
  switch (look.neck) {
    case "none":
      return front();
    case "bowtie":
      return front(
        w.pl("bowtie-l", [P(cx, ny), P(cx - 7.5, ny - 4.2), P(cx - 7.5, ny + 4.2)], 1.5, "second"),
        w.pl("bowtie-r", [P(cx, ny), P(cx + 7.5, ny - 4.2), P(cx + 7.5, ny + 4.2)], 1.5, "second"),
        w.el("bowtie-knot", cx, ny, 2.3, 2.6, "second-dark"),
      );
    case "tie": {
      // On a squat body the tie hangs past the hem instead of being cut short.
      const end = Math.max(ny + 10, Math.min(ny + 15, bot - 0.5));
      return front(
        w.pl(
          "tie",
          [P(cx - 1.8, ny + 1), P(cx + 1.8, ny + 1), P(cx + 4, end - 3.5), P(cx, end), P(cx - 4, end - 3.5)],
          0.8,
          "second",
        ),
        clip.pl(
          "tie-knot",
          [P(cx - 3, ny - 2.5), P(cx + 3, ny - 2.5), P(cx + 1.8, ny + 2), P(cx - 1.8, ny + 2)],
          0.8,
          "second-dark",
        ),
      );
    }
    case "scarf":
      return front(
        w.rc("scarf-tail", cx + hw * 0.45, ny + 6.5, 6.4, 12, 1.5, "second-dark"),
        clip.rc("scarf", cx, ny, 90, 7, 0, "second"),
        w.ln("scarf-edge-l", [P(cx - hw - 0.5, ny - 3), P(cx - hw - 0.5, ny + 3)], 2.2, "second"),
        w.ln("scarf-edge-r", [P(cx + hw + 0.5, ny - 3), P(cx + hw + 0.5, ny + 3)], 2.2, "second"),
        w.ln("scarf-fringe", [P(cx + hw * 0.45 - 3, ny + 10.5), P(cx + hw * 0.45 + 3, ny + 10.5)], 1.1, "second-light"),
      );
    case "collar":
      return front(
        w.pl("collar-l", [P(cx - 0.8, ny - 2.6), P(cx - 9.5, ny - 3.6), P(cx - 5.6, ny + 3.8)], 1, "white"),
        w.pl("collar-r", [P(cx + 0.8, ny - 2.6), P(cx + 9.5, ny - 3.6), P(cx + 5.6, ny + 3.8)], 1, "white"),
      );
    case "medal":
      return front(
        clip.ln("medal-ribbon", [P(cx - 7, ny - 5), P(cx, ny + 2.5), P(cx + 7, ny - 5)], 2.4, "second"),
        w.el("medal", cx, ny + 5, 4, 4, "gold"),
        w.pl("medal-star", starPts(cx, ny + 5, 2.2), 0.2, "white"),
      );
    case "badge": {
      const x = cx - hw * 0.52;
      return front(
        w.pl(
          "badge",
          [P(x - 3.6, ny - 2.5), P(x + 3.6, ny - 2.5), P(x + 3.6, ny + 2), P(x, ny + 5.2), P(x - 3.6, ny + 2)],
          1.2,
          "gold",
        ),
        w.el("badge-dot", x, ny + 0.4, 1.5, 1.5, "white"),
      );
    }
    case "necklace": {
      const n = 7;
      const beads = Array.from({ length: n }, (_, i) => {
        const a = Math.PI * (0.12 + (0.76 * i) / (n - 1));
        return w.el(`bead-${i}`, cx + Math.cos(a) * hw * 0.62, ny - 5 + Math.sin(a) * 6.5, 1.3, 1.3, "white", {
          clip: "body",
        });
      });
      return front(
        ...beads,
        w.pl("pendant", [P(cx, ny - 1), P(cx + 2.6, ny + 2.2), P(cx, ny + 5.6), P(cx - 2.6, ny + 2.2)], 0.5, "glow"),
      );
    }
    case "cape": {
      const sy = f.shoulder - 6;
      const hs = f.half(sy);
      const yb = Math.min(FLOOR - 1, bot + 5);
      const back = maker("back", { group: "cape", anim: "sway", origin: P(cx, sy) });
      return {
        back: [
          back.pl(
            "cape",
            [
              P(cx - hs + 1, sy),
              P(cx + hs - 1, sy),
              P(cx + side + 10, yb - 3),
              P(cx + side * 0.55, yb),
              P(cx, yb - 3),
              P(cx - side * 0.55, yb),
              P(cx - side - 10, yb - 3),
            ],
            3,
            "second",
          ),
        ],
        front: [
          clip.ln("cape-collar", [P(cx - hw, ny - 3), P(cx, ny), P(cx + hw, ny - 3)], 2.6, "second-dark"),
          w.el("cape-clasp", cx, ny, 2.3, 2.3, "gold"),
        ],
      };
    }
  }
}

/** Back wear, behind the body. */
export function backShapes(f: BodyFrame): Shape[] {
  const { cx, cy, top, bot, side, look } = f;
  const b = maker("back");
  const mid = (top + bot) / 2;
  const h = (bot - top) / 2;
  switch (look.back) {
    case "none":
      return [];
    case "backpack":
      return [
        b.ar("pack-handle", cx, top + 3, 6, 7, Math.PI, TAU, 2.2, "second-dark"),
        b.rc("pack", cx, mid + 3, side * 2 + 11, h * 1.35, 7, "second-dark"),
        b.rc("pack-pocket-l", cx - side - 4, mid + h * 0.35, 8, h * 0.6, 3, "second"),
        b.rc("pack-pocket-r", cx + side + 4, mid + h * 0.35, 8, h * 0.6, 3, "second"),
      ];
    case "jetpack":
      return ([-1, 1] as const).flatMap((s) => {
        const x = f.edge(cy + 3, s) + s * 1.5;
        const fl = maker("fx", { group: `pack-flame-${s}`, anim: "flame", origin: P(x, cy + 17), delay: s * 0.1 });
        return [
          fl.pl(`pack-flame-${s}`, [P(x - 3.4, cy + 16), P(x + 3.4, cy + 16), P(x, cy + 26)], 1.4, "gold"),
          b.pl(
            `pack-nozzle-${s}`,
            [P(x - 3, cy + 12), P(x + 3, cy + 12), P(x + 4.4, cy + 17.5), P(x - 4.4, cy + 17.5)],
            1,
            "metal-dark",
          ),
          b.rc(`pack-tank-${s}`, x, cy + 1, 9.5, 24, 4.7, "metal"),
          b.ln(`pack-band-${s}`, [P(x - 4.7, cy - 4), P(x + 4.7, cy - 4)], 2, "second"),
        ];
      });
    case "tail": {
      const y = bot - 7;
      const x = f.edge(y, 1) - 4;
      const t = maker("back", { group: "tail", anim: "sway", origin: P(x, y) });
      return [
        t.ln("tail", [P(x, y), P(x + 9, y + 1.5), P(x + 14.5, y - 5), P(x + 12, y - 12.5)], 4.6, f.limb),
        t.el("tail-tip", x + 11.6, y - 13.6, 3.3, 3.3, look.kind === "spirit" ? "base" : "second"),
      ];
    }
    case "fins":
      return [
        b.pl("fin-top", [P(cx - 7, top + 6), P(cx + 4, top - 10), P(cx + 9, top + 6)], 2, "second"),
        ...([-1, 1] as const).map((s) => {
          const e = f.edge(mid, s);
          return b.pl(
            `fin-${s}`,
            [
              P(e - s * 4, mid - 7),
              P(e + s * 11, mid - 10),
              P(e + s * 7.5, mid),
              P(e + s * 12, mid + 8),
              P(e - s * 4, mid + 7),
            ],
            2,
            "second",
          );
        }),
      ];
    case "shell":
      return [
        ...[-2, -1, 0, 1, 2].map((k) => {
          const a = -Math.PI / 2 + k * 0.52;
          return b.pl(
            `shell-spike-${k}`,
            [
              P(cx + Math.cos(a - 0.16) * (side + 5), mid + 2 + Math.sin(a - 0.16) * (h + 3)),
              P(cx + Math.cos(a) * (side + 13), mid + 2 + Math.sin(a) * (h + 10)),
              P(cx + Math.cos(a + 0.16) * (side + 5), mid + 2 + Math.sin(a + 0.16) * (h + 3)),
            ],
            1,
            "second-light",
          );
        }),
        b.el("shell", cx, mid + 2, side + 7.5, h + 4, "second-dark"),
        b.ar("shell-rim", cx, mid + 2, side + 4.6, h + 1.2, 0, TAU, 1.2, "second"),
      ];
    case "tank": {
      const x = cx + Math.min(side * 0.5, 12);
      return [
        b.ln(
          "tank-hose",
          [P(x, top - 9), P(x + 9, top - 10), P(cx + f.half(f.ey) + 3, f.ey - 6), P(cx + f.half(f.my) - 1, f.my)],
          1.8,
          "second",
        ),
        b.rc("tank-valve", x, top - 8, 5, 5, 1.2, "metal-dark"),
        b.rc("tank", x, top + 8, 11, 30, 5.5, "metal"),
        b.ln("tank-band", [P(x - 5.5, top - 0.5), P(x + 5.5, top - 0.5)], 2, "second"),
      ];
    }
    case "sword": {
      const a = P(cx - side * 0.8 - 5, bot - 3);
      const z = P(cx + side * 0.7 + 4, top - 1);
      const len = Math.hypot(z[0] - a[0], z[1] - a[1]);
      const dx = (z[0] - a[0]) / len;
      const dy = (z[1] - a[1]) / len;
      const g = P(z[0] - dx * 2, z[1] - dy * 2);
      return [
        b.ln("sword", [a, g], 3.4, "metal"),
        b.ln("sword-edge", [P(a[0] + dx * 3, a[1] + dy * 3), g], 0.8, "white"),
        b.ln("sword-guard", [P(g[0] - dy * 6, g[1] + dx * 6), P(g[0] + dy * 6, g[1] - dx * 6)], 2.8, "gold"),
        b.ln("sword-grip", [g, P(g[0] + dx * 8, g[1] + dy * 8)], 3, "second-dark"),
        b.el("sword-pommel", g[0] + dx * 9.5, g[1] + dy * 9.5, 2.3, 2.3, "gold"),
      ];
    }
    case "tendrils":
      return [-1.5, -0.5, 0.5, 1.5].map((k, i) => {
        const from = P(cx + k * side * 0.5, mid);
        const to = P(cx + k * (side + 10) * 0.82, mid - h - 9 + Math.abs(k) * 13);
        return b.ln(`tendril-${i}`, wavePts(from, to, 3.2 * (i % 2 ? 1 : -1), 3, 9), 3.2, f.limb, {
          group: `tendril-${i}`,
          anim: "sway",
          origin: from,
          delay: -i * 0.7,
        });
      });
  }
}
