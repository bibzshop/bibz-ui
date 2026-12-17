// What a mood does to the mass: a handful of numbers (squash, lift, lean, how restless the surface
// is, spikes, tints…) the renderer eases between, so one mood melts into the next. Pure.
import type { PersonaMood, PersonaWork } from "../types";
import type { Warp } from "./morph-field";

export const GOO_FLOOR = 110;

export interface Pose {
  sx: number;
  sy: number;
  /** A lean to the side, units of shear. */
  lean: number;
  wobble: number;
  ripple: number;
  spike: number;
  glitch: number;
  /** How fast drips form. */
  drip: number;
  bounce: number;
  sway: number;
  tap: number;
  think: number;
  chew: number;
  /** Arms: 0 hanging, 1 thrown up. */
  arms: number;
  warning: number;
  destructive: number;
  info: number;
}

const REST: Pose = {
  sx: 1,
  sy: 1,
  lean: 0,
  wobble: 1,
  ripple: 1.1,
  spike: 0,
  glitch: 0,
  drip: 1,
  bounce: 0,
  sway: 0,
  tap: 0,
  think: 0,
  chew: 0,
  arms: 0,
  warning: 0,
  destructive: 0,
  info: 0,
};

export function poseOf(mood: PersonaMood, work: PersonaWork): Pose {
  switch (mood) {
    case "idle":
      return REST;
    case "sleeping":
      return { ...REST, sx: 1.14, sy: 0.7, wobble: 0.6, ripple: 0.7, drip: 0.35 };
    case "working":
      return {
        ...REST,
        wobble: 1.2,
        ripple: 3,
        drip: 1.6,
        tap: work === "typing" ? 1 : 0,
        think: work === "thinking" ? 1 : 0,
      };
    case "attention":
      return { ...REST, sx: 0.9, sy: 1.14, ripple: 2.2, arms: 0.55, warning: 1, lean: -0.04 };
    case "celebrating":
      return { ...REST, bounce: 1, arms: 1, ripple: 2.6, drip: 2 };
    case "listening":
      return { ...REST, lean: 0.1, sway: 1, ripple: 2.4, info: 1 };
    case "eating":
      return { ...REST, chew: 1, ripple: 2 };
    case "error":
      return { ...REST, spike: 3.2, glitch: 1, wobble: 1.8, ripple: 3.6, destructive: 1, drip: 2.4 };
  }
}

/** Moves `pose` towards `target` by `k` (0–1), in place. */
export function easePose(pose: Pose, target: Pose, k: number): void {
  for (const key of Object.keys(target) as (keyof Pose)[]) pose[key] += (target[key] - pose[key]) * k;
}

/** The body's motion at `t` as an affine about the floor point under `cx`, and its inverse for the field. */
export function poseWarp(
  pose: Pose,
  t: number,
  cx: number,
  hover: number,
): { forward: [number, number, number, number, number, number]; warp: Warp; lift: number } {
  const breath = Math.sin(t * 1.7) * 0.014;
  const hop = Math.sin(t * 6.2);
  const air = pose.bounce * Math.max(0, hop);
  const land = pose.bounce * Math.max(0, -hop);
  const chew = pose.chew * Math.sin(t * 11) * 0.035;
  const sy = pose.sy * (1 - breath + air * 0.1 - land * 0.14 + chew);
  const sx = pose.sx * (1 + breath - air * 0.07 + land * 0.12 - chew);
  const lift = air * 12 + hover * (1 + 0.35 * Math.sin(t * 1.9));
  const shear = pose.lean * (1 - pose.sway) + pose.sway * 0.1 * Math.sin(t * 2.6);
  const e = cx - sx * cx + shear * GOO_FLOOR;
  const f = GOO_FLOOR - sy * GOO_FLOOR - lift;
  return {
    forward: [sx, 0, -shear, sy, e, f],
    lift,
    warp: {
      a: 1 / sx,
      b: 0,
      c: shear / (sx * sy),
      d: 1 / sy,
      e: -(e + (shear * f) / sy) / sx,
      f: -f / sy,
      wobble: pose.wobble,
      spike: pose.spike,
      glitch: pose.glitch,
      cx,
      cy: 70,
      t,
    },
  };
}
