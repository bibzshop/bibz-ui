// The aura: an effect living around the persona, behind and in front of it. Every shape has the
// role `fx` and a looping motion.
import type { Frame } from "./frame";
import { maker, P, type Shape, starPts, TAU, type Tone } from "./shape";

export function auraShapes(f: Frame): { back: Shape[]; front: Shape[] } {
  const { cx, top, bot, side, look } = f;
  const fx = maker("fx");
  const mid = (top + bot) / 2;
  const h = (bot - top) / 2;
  const y = (dy: number) => Math.max(11, Math.min(108, mid + dy));
  const x = (dx: number) => Math.max(9, Math.min(111, cx + dx));
  const around: [number, number, number][] = [
    [-side - 13, -h * 0.75, 1],
    [side + 14, -h * 0.5, 0.8],
    [-side - 16, h * 0.35, 0.7],
    [side + 12, h * 0.6, 1],
    [side * 0.5, -h - 12, 0.75],
    [-side * 0.6, -h - 9, 0.6],
  ];
  switch (look.aura) {
    case "none":
      return { back: [], front: [] };
    case "sparks":
      return {
        back: [],
        front: around.slice(0, 5).map(([dx, dy, k], i) =>
          fx.pl(`spark-${i}`, starPts(x(dx), y(dy), 5.4 * k, 4, 0.28), 0.2, i % 2 ? "gold" : "glow", {
            anim: "twinkle",
            origin: P(x(dx), y(dy)),
            delay: i * 0.31,
          }),
        ),
      };
    case "stars":
      return {
        back: [],
        front: around.map(([dx, dy, k], i) =>
          fx.pl(`astar-${i}`, starPts(x(dx), y(dy), 4.6 * k), 0.3, i % 3 === 2 ? "second-light" : "gold", {
            anim: "twinkle",
            origin: P(x(dx), y(dy)),
            delay: i * 0.27,
          }),
        ),
      };
    case "orbit": {
      const R = Math.min(47, Math.max(side, h) + 10);
      const g = maker("fx", { group: "orbit", anim: "spin", origin: P(cx, mid) });
      return {
        back: [],
        front: [
          g.ar("orbit-trail", cx, mid, R, R, -1.2, 0, 1, "glow", { opacity: 0.6 }),
          g.el("orbit-moon", cx + R, mid, 3.2, 3.2, "glow"),
          g.ar("orbit-trail-2", cx, mid, R, R, Math.PI - 0.9, Math.PI, 0.9, "second", { opacity: 0.6 }),
          g.el("orbit-moon-2", cx - R, mid, 2.2, 2.2, "second"),
        ],
      };
    }
    case "flames": {
      const tones: Tone[] = ["alert", "gold", "alert", "gold", "alert"];
      return {
        back: [-1, -0.5, 0, 0.5, 1].map((k, i) => {
          const fxx = cx + k * (side + 3);
          const tip = Math.max(11, top + (1 - Math.sqrt(1 - k * k * 0.85)) * h - 9 - (i % 2 ? 0 : 5));
          return fx.pl(
            `flame-${i}`,
            [
              P(fxx - 7, mid + 4),
              P(fxx - 4.5 + k * 2, tip + 11),
              P(fxx + k * 5, tip),
              P(fxx + 4.5 + k * 2, tip + 10),
              P(fxx + 7, mid + 4),
            ],
            2.6,
            tones[i] ?? "gold",
            { anim: "flame", origin: P(fxx, mid + 4), delay: -i * 0.17 },
          );
        }),
        front: [],
      };
    }
    case "bubbles":
      return {
        back: [],
        front: around.slice(0, 5).flatMap(([dx, dy, k], i) => {
          const g = maker("fx", { group: `bubble-${i}`, anim: "rise", origin: P(x(dx), y(dy)), delay: i * 0.43 });
          return [
            g.el(`bubble-fill-${i}`, x(dx), y(dy), 4.4 * k, 4.4 * k, "glow", { opacity: 0.25 }),
            g.ar(`bubble-${i}`, x(dx), y(dy), 4.4 * k, 4.4 * k, 0, TAU, 1.1, "glow"),
            g.el(`bubble-glint-${i}`, x(dx) - 1.6 * k, y(dy) - 1.6 * k, 0.9 * k, 0.9 * k, "white"),
          ];
        }),
      };
    case "glitch": {
      const bars: [number, number, number, Tone][] = [
        [-side - 2, -h * 0.55, 13, "glow"],
        [side + 3, -h * 0.2, 16, "alert"],
        [-side - 4, h * 0.2, 9, "second"],
        [side + 1, h * 0.62, 12, "glow"],
        [-side + 1, h * 0.75, 15, "alert"],
      ];
      return {
        back: [],
        front: bars.map(([dx, dy, w, tone], i) =>
          fx.rc(`glitch-${i}`, x(dx), y(dy), w, 2.6, 0, tone, {
            opacity: 0.9,
            anim: "glitch",
            origin: P(x(dx), y(dy)),
            delay: -i * 0.23,
          }),
        ),
      };
    }
    case "rings": {
      const R = Math.min(42, Math.max(side, h) + 5);
      return {
        back: [0, 1].map((i) =>
          fx.ar(`ring-${i}`, cx, mid, R + i * 6, R + i * 6, 0, TAU, 1.6 - i * 0.5, "glow", {
            opacity: 0.85 - i * 0.35,
            anim: "pulse",
            origin: P(cx, mid),
            delay: i * 0.4,
          }),
        ),
        front: [],
      };
    }
    case "nebula": {
      const clouds: [number, number, number, number, Tone][] = [
        [-side * 0.7, -h * 0.5, 17, 12, "second"],
        [side * 0.75, -h * 0.1, 16, 13, "glow"],
        [-side * 0.55, h * 0.55, 18, 11, "base"],
        [side * 0.5, h * 0.7, 15, 10, "second-light"],
        [0, -h * 0.95, 15, 9, "base"],
      ];
      return {
        back: clouds.map(([dx, dy, rx, ry, tone], i) =>
          fx.el(`cloud-${i}`, x(dx), y(dy), rx, ry, tone, {
            opacity: 0.32,
            anim: "drift",
            origin: P(cx, mid),
            delay: -i * 1.3,
          }),
        ),
        front: around
          .slice(0, 4)
          .map(([dx, dy, k], i) =>
            fx.el(`nstar-${i}`, x(dx * 0.95), y(dy), 1.1 * k, 1.1 * k, "white", {
              anim: "twinkle",
              origin: P(x(dx * 0.95), y(dy)),
              delay: i * 0.4,
            }),
          ),
      };
    }
  }
}
