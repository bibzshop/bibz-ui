// The aura: an effect living around the persona, behind and in front of it. Every shape has the
// role `fx` and a looping motion.
import type { BodyFrame } from "./frame";
import { maker, P, type Shape, starPts, TAU, type Tone } from "./shape";

/** The orbit aura's ellipse; the stylesheet's `pz-g-orbit-*` keyframes follow the same one. */
export const ORBIT = { rx: 45, ry: 12, rot: -0.2 };

export function auraShapes(f: BodyFrame): { back: Shape[]; front: Shape[] } {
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
      // A tilted orbit: the far half of the ring and the moon's far pass sit behind the persona.
      const ring = (id: string, a0: number, a1: number) =>
        fx.ar(id, cx, mid, ORBIT.rx, ORBIT.ry, a0, a1, 1.1, "glow", { opacity: 0.7, rot: ORBIT.rot, tilt: true });
      const moon = (side: "far" | "near") => {
        const g = maker("fx", { group: `orbit-${side}`, anim: `orbit-${side}`, origin: P(cx, mid) });
        return [
          g.el(`orbit-moon-${side}`, cx, mid, 3.4, 3.4, "glow"),
          g.el(`orbit-crater-${side}`, cx - 1, mid - 0.9, 1, 1, "white"),
        ];
      };
      return {
        back: [ring("orbit-ring-far", Math.PI, TAU), ...moon("far")],
        front: [ring("orbit-ring-near", 0, Math.PI), ...moon("near")],
      };
    }
    case "flames": {
      const n = 7;
      const back = Array.from({ length: n }, (_, i) => {
        const k = (i / (n - 1)) * 2 - 1;
        const fxx = cx + k * (side + 2);
        const base = mid + 5;
        const tip = Math.max(10, top + (1 - Math.sqrt(1 - k * k * 0.85)) * h - 10 - (i % 2 ? 0 : 6));
        const g = maker("fx", { group: `flame-${i}`, anim: "flame", origin: P(fxx, base), delay: -i * 0.17 });
        const tongue = (id: string, w: number, t: number, tone: Tone) => {
          const y = (q: number) => base - (base - t) * q;
          const lean = k * 6;
          return g.pl(
            id,
            [
              P(fxx - w, base),
              P(fxx - w * 1.08 + lean * 0.15, y(0.36)),
              P(fxx - w * 0.3 + lean * 0.4, y(0.66)),
              P(fxx - w * 0.42 + lean * 0.8, y(0.86)),
              P(fxx + lean, y(1)),
              P(fxx + w * 0.5 + lean * 0.6, y(0.7)),
              P(fxx + w * 1.05 + lean * 0.2, y(0.34)),
              P(fxx + w, base),
            ],
            2.2,
            tone,
          );
        };
        return [
          tongue(`flame-${i}`, 7.5, tip, "alert"),
          tongue(`flame-core-${i}`, 4.2, tip + (base - tip) * 0.4, "gold"),
        ];
      }).flat();
      return {
        back,
        front: [-0.8, 0.15, 0.9].map((k, i) =>
          fx.el(`ember-${i}`, x(k * (side + 7)), y(-h * 0.5 - i * 6), 1.2, 1.2, i % 2 ? "alert" : "gold", {
            anim: "rise",
            origin: P(x(k * (side + 7)), y(-h * 0.5)),
            delay: i * 0.9,
          }),
        ),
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
        [-side - 1, -h * 0.62, 15, "glow"],
        [side + 3, -h * 0.3, 18, "alert"],
        [-side - 5, h * 0.05, 11, "second"],
        [side + 1, h * 0.4, 14, "glow"],
        [-side + 1, h * 0.72, 17, "alert"],
      ];
      // Each bar is torn in two colours; slices of the body itself slip sideways.
      return {
        back: [],
        front: [
          ...[-0.36, 0.3].map((k, i) =>
            fx.rc(`glitch-slice-${i}`, cx, mid + k * h, 90, 3.4, 0, i ? "light" : "deep", {
              clip: "body",
              opacity: 0.6,
              anim: "glitch",
              origin: P(cx, mid + k * h),
              delay: -0.4 - i * 0.31,
            }),
          ),
          ...bars.flatMap(([dx, dy, w, tone], i) => {
            const g = maker("fx", { group: `glitch-${i}`, anim: "glitch", origin: P(x(dx), y(dy)), delay: -i * 0.23 });
            return [
              g.rc(`glitch-ghost-${i}`, x(dx) + 2.5, y(dy) + 1.3, w, 3, 0, "second-light"),
              g.rc(`glitch-${i}`, x(dx), y(dy), w, 3, 0, tone),
              g.rc(`glitch-bit-${i}`, x(dx) + (i % 2 ? -1 : 1) * (w / 2 + 3), y(dy) - 0.6, 2.4, 1.8, 0, tone),
            ];
          }),
        ],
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
      const clouds: [number, number, number, number, Tone, number][] = [
        [-side * 0.95, -h * 0.45, 19, 13, "second", 0.5],
        [side * 0.95, -h * 0.05, 18, 14, "glow", 0.55],
        [-side * 0.8, h * 0.6, 20, 11, "base", 0.5],
        [side * 0.7, h * 0.75, 17, 10, "second-light", 0.55],
        [0, -h * 1.02, 19, 10, "base", 0.5],
        [-side * 1.15, -h * 0.2, 9, 6, "glow", 0.7],
        [side * 1.1, h * 0.5, 8, 5.5, "second", 0.7],
        [side * 0.5, -h * 1.05, 8, 5, "second-light", 0.7],
      ];
      const specks: [number, number, number][] = [...around, [-side * 0.2, -h - 14, 0.9], [side + 17, h * 0.1, 0.6]];
      return {
        back: clouds.map(([dx, dy, rx, ry, tone, opacity], i) =>
          fx.el(`cloud-${i}`, x(dx), y(dy), rx, ry, tone, {
            opacity,
            anim: "drift",
            origin: P(cx, mid),
            delay: -i * 1.3,
          }),
        ),
        front: specks.map(([dx, dy, k], i) =>
          i % 3 === 0
            ? fx.pl(`nstar-${i}`, starPts(x(dx), y(dy), 3.6 * k, 4, 0.3), 0.2, "white", {
                anim: "twinkle",
                origin: P(x(dx), y(dy)),
                delay: i * 0.4,
              })
            : fx.el(`nstar-${i}`, x(dx), y(dy), 1.3 * k, 1.3 * k, i % 2 ? "white" : "gold", {
                anim: "twinkle",
                origin: P(x(dx), y(dy)),
                delay: i * 0.4,
              }),
        ),
      };
    }
  }
}
