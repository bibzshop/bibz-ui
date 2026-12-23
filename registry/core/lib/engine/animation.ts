/**
 * Animation presets: how a theme moves, as plain data.
 *
 * An `AnimationSpec` is a small JSON object (a duration, an easing, a pose for
 * things entering and one for overlays opening). `animationVars` compiles it
 * to CSS custom properties: the motion roles every component already reads
 * (`--motion-duration-*`, `--motion-ease-*`, `--motion-distance`…) plus the
 * `--anim-*` variables the var-driven keyframes of `engine.css` read. No
 * stylesheet is generated: the same static keyframes serve every preset.
 */

export type Easing =
  | { readonly type: "bezier"; readonly value: readonly [number, number, number, number] }
  | { readonly type: "spring"; readonly bounce: number }
  | { readonly type: "steps"; readonly count: number };

/** A starting pose, relative to rest. Lengths in px, angles in deg. */
export interface Pose {
  readonly opacity?: number;
  /** Travel along the opening direction (an overlay comes from its trigger, a block rises). */
  readonly distance?: number;
  readonly scale?: number;
  readonly rotate?: number;
  readonly rotateX?: number;
  readonly skew?: number;
  /** Ignored on backdrop materials (glass, liquid): a filter would break their blur. */
  readonly blur?: number;
}

export type Wipe = "none" | "left" | "top" | "letterbox" | "iris";

export interface AnimationSpec {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  /** The base duration in ms; the other durations derive from it. */
  readonly duration: number;
  /** Gap between siblings arriving one after another, in ms. */
  readonly stagger: number;
  readonly easing: Easing;
  /** Content arriving (`animate-enter`). */
  readonly enter: Pose;
  /** Overlays opening (`animate-in` on a `*-content` part). */
  readonly overlay: Pose;
  /** A clip reveal on top of the pose. */
  readonly wipe?: Wipe;
  /** 0-1: how hard the signal glitches (RGB split, torn slices, flicker) before it locks on at rest. */
  readonly glitch?: number;
  /** A pressed control. */
  readonly press?: { readonly scale?: number; readonly y?: number; readonly rotate?: number };
  /** How far a hovered card rises, in px. */
  readonly lift?: number;
}

export const ANIMATIONS = [
  {
    id: "calm",
    name: "Calm",
    description: "Short rise and fade. Gets out of the way.",
    duration: 220,
    stagger: 30,
    easing: { type: "bezier", value: [0.16, 1, 0.3, 1] },
    enter: { opacity: 0, distance: 6 },
    overlay: { opacity: 0, distance: 4, scale: 0.98 },
    press: { scale: 0.98 },
    lift: 2,
  },
  {
    id: "spring",
    name: "Spring",
    description: "Pops from its origin and settles with one small bounce.",
    duration: 420,
    stagger: 35,
    easing: { type: "spring", bounce: 0.3 },
    enter: { opacity: 0, distance: 12, scale: 0.96 },
    overlay: { opacity: 0, scale: 0.92 },
    press: { scale: 0.95 },
    lift: 3,
  },
  {
    id: "cinema",
    name: "Cinema",
    description: "A focus pull; overlays open like a letterbox.",
    duration: 520,
    stagger: 50,
    easing: { type: "bezier", value: [0.22, 0.61, 0.36, 1] },
    enter: { opacity: 0, scale: 1.03, blur: 8 },
    overlay: { opacity: 0, scale: 1.02, blur: 4 },
    wipe: "letterbox",
    press: { scale: 0.99 },
    lift: 1,
  },
  {
    id: "glitch",
    name: "Glitch",
    description: "One tear, a colour split, then the signal locks on.",
    duration: 300,
    stagger: 25,
    easing: { type: "steps", count: 6 },
    enter: { opacity: 0 },
    overlay: { opacity: 0 },
    glitch: 0.5,
    press: { scale: 0.96 },
    lift: 0,
  },
  {
    id: "typewriter",
    name: "Typewriter",
    description: "Revealed line by line, in steps.",
    duration: 400,
    stagger: 60,
    easing: { type: "steps", count: 12 },
    enter: { opacity: 1 },
    overlay: { opacity: 1 },
    wipe: "left",
    press: { y: 1, scale: 1 },
    lift: 0,
  },
  {
    id: "origami",
    name: "Origami",
    description: "Folds down from its top edge.",
    duration: 460,
    stagger: 45,
    easing: { type: "spring", bounce: 0.15 },
    enter: { opacity: 0, rotateX: -50 },
    overlay: { opacity: 0, rotateX: -40 },
    press: { scale: 0.97 },
    lift: 3,
  },
  {
    id: "punk",
    name: "Punk",
    description: "Thrown in at an angle and slammed down.",
    duration: 260,
    stagger: 25,
    easing: { type: "bezier", value: [0.2, 1.4, 0.4, 1] },
    enter: { opacity: 0, distance: 20, rotate: -2 },
    overlay: { opacity: 0, distance: 20, rotate: -3, scale: 1.05 },
    press: { scale: 0.94, rotate: -1 },
    lift: 3,
  },
] as const satisfies readonly AnimationSpec[];

export type AnimationId = (typeof ANIMATIONS)[number]["id"];

/** A spring step response sampled into a CSS `linear()` easing. `bounce` 0 = critically damped. */
export function springEasing(bounce: number): string {
  const zeta = Math.max(0.08, 1 - bounce);
  const omega = Math.min(20, Math.max(6, 4.6 / zeta));
  const points: number[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    let x: number;
    if (zeta < 1) {
      const wd = omega * Math.sqrt(1 - zeta * zeta);
      x = 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
    } else x = 1 - Math.exp(-omega * t) * (1 + omega * t);
    points.push(i === 48 ? 1 : Number(x.toFixed(4)));
  }
  return `linear(${points.join(", ")})`;
}

export function easingCss(easing: Easing): string {
  if (easing.type === "spring") return springEasing(easing.bounce);
  if (easing.type === "steps") return `steps(${Math.max(1, Math.round(easing.count))}, end)`;
  return `cubic-bezier(${easing.value.join(", ")})`;
}

/**
 * Hidden, shown, and gone again. The moving edge sweeps the element's own box,
 * so every step of a wipe uncovers content; the other sides keep 80px of room
 * for the shadow. A directional wipe leaves the way it came in (a typed line
 * is wiped on to the right, not un-typed back to its start); the bars and the
 * iris close on themselves.
 */
const WIPES: Record<Wipe, readonly [from: string, to: string, exit: string]> = {
  none: ["none", "none", "none"],
  left: ["inset(-80px 100% -80px 0)", "inset(-80px 0 -80px 0)", "inset(-80px 0 -80px 100%)"],
  top: ["inset(0 -80px 100% -80px)", "inset(0 -80px 0 -80px)", "inset(100% -80px 0 -80px)"],
  letterbox: ["inset(50% -80px 50% -80px)", "inset(0 -80px 0 -80px)", "inset(50% -80px 50% -80px)"],
  iris: [
    "circle(0% at var(--anim-origin-x, 50%) var(--anim-origin-y, 50%))",
    "circle(150% at var(--anim-origin-x, 50%) var(--anim-origin-y, 50%))",
    "circle(0% at var(--anim-origin-x, 50%) var(--anim-origin-y, 50%))",
  ],
};

const n = (x: number) => String(Number(x.toFixed(3)));

function poseVars(prefix: string, pose: Pose): Record<string, string> {
  return {
    [`${prefix}-opacity`]: n(pose.opacity ?? 0),
    [`${prefix}-distance`]: `${n(pose.distance ?? 0)}px`,
    [`${prefix}-scale`]: n(pose.scale ?? 1),
    [`${prefix}-rotate`]: `${n(pose.rotate ?? 0)}deg`,
    [`${prefix}-rotate-x`]: `${n(pose.rotateX ?? 0)}deg`,
    [`${prefix}-skew`]: `${n(pose.skew ?? 0)}deg`,
    [`${prefix}-blur`]: `${n(pose.blur ?? 0)}px`,
  };
}

/** Accepts anything and returns a complete spec: unknown fields fall back on `calm`. */
export function parseAnimation(value: unknown): AnimationSpec {
  const base: AnimationSpec = ANIMATIONS[0];
  if (typeof value === "string") return ANIMATIONS.find((a) => a.id === value) ?? base;
  if (typeof value !== "object" || value === null) return base;
  const v = value as Partial<AnimationSpec>;
  const num = (x: unknown, fallback: number) => (typeof x === "number" && Number.isFinite(x) ? x : fallback);
  const easing = (v.easing ?? base.easing) as Easing;
  return {
    ...base,
    ...v,
    id: typeof v.id === "string" && v.id ? v.id : "custom",
    name: typeof v.name === "string" && v.name ? v.name : "Custom",
    duration: Math.min(3000, Math.max(0, num(v.duration, base.duration))),
    stagger: Math.min(1000, Math.max(0, num(v.stagger, base.stagger))),
    easing: ["bezier", "spring", "steps"].includes(easing.type) ? easing : base.easing,
    enter: { ...v.enter },
    overlay: { ...v.overlay },
  };
}

/**
 * The CSS custom properties of an animation. `speed` divides every duration
 * (2 = twice as fast); `amplitude` scales every travel, angle and blur.
 */
export function animationVars(spec: AnimationSpec, speed = 1, amplitude = 1): Record<string, string> {
  const d = Math.round(spec.duration / Math.max(0.1, speed));
  // Feedback stays quick however slow the preset is: a hover is not a scene.
  const of = (k: number, max: number) => `${Math.round(Math.min(d * k, max / Math.max(0.1, speed)))}ms`;
  const ease = easingCss(spec.easing);
  const stepped = spec.easing.type === "steps";
  const scaleAmp = (p: Pose): Pose => ({
    ...p,
    distance: (p.distance ?? 0) * amplitude,
    scale: 1 - (1 - (p.scale ?? 1)) * amplitude,
    rotate: (p.rotate ?? 0) * amplitude,
    rotateX: (p.rotateX ?? 0) * amplitude,
    skew: (p.skew ?? 0) * amplitude,
    blur: (p.blur ?? 0) * amplitude,
  });
  const enter = scaleAmp(spec.enter);
  const overlay = scaleAmp(spec.overlay);
  const wipe = WIPES[spec.wipe ?? "none"];
  const press = spec.press ?? {};
  const spring = spec.easing.type === "spring" ? springEasing(Math.min(0.55, spec.easing.bounce)) : ease;
  return {
    "--motion-duration-instant": of(0.35, 100),
    "--motion-duration-fast": of(0.6, 180),
    "--motion-duration-base": `${d}ms`,
    "--motion-duration-slow": of(1.3, 600),
    "--motion-duration-slower": of(1.8, 800),
    "--motion-ease-enter": ease,
    "--motion-ease-exit": stepped ? ease : "cubic-bezier(0.4, 0, 1, 1)",
    "--motion-ease-spring": spring,
    "--motion-bounce": n(spec.easing.type === "spring" ? spec.easing.bounce : 0),
    "--motion-distance": `${n(enter.distance ?? 0)}px`,
    "--motion-scale-enter": n(enter.scale ?? 1),
    "--motion-press-scale": n(press.scale ?? 0.97),
    "--motion-lift": `${n((spec.lift ?? 2) * amplitude)}px`,
    "--motion-stagger": `${Math.round(spec.stagger / Math.max(0.1, speed))}ms`,
    "--anim-stagger-max": `${Math.round(staggerMax(spec.duration, spec.stagger) / Math.max(0.1, speed))}ms`,
    ...poseVars("--anim-enter", enter),
    ...poseVars("--anim-overlay", overlay),
    "--anim-press-y": `${n(press.y ?? 0)}px`,
    "--anim-press-rotate": `${n(press.rotate ?? 0)}deg`,
    "--anim-clip-from": wipe[0],
    "--anim-clip-to": wipe[1],
    "--anim-clip-exit": wipe[2],
    "--anim-glitch": n((spec.glitch ?? 0) * amplitude),
    "--anim-origin-fold": (spec.overlay.rotateX ?? spec.enter.rotateX) ? "50% 0" : "50% 50%",
  };
}

/**
 * The longest wait in a cascade: a list is in within about 650 ms, however
 * long it is (items past the cap arrive together), but at least three items
 * always cascade.
 */
export const staggerMax = (duration: number, stagger: number) => Math.max(stagger * 3, 650 - duration);

/** Which keyframes the preset needs (`engine.css` ships both). */
export const animationKind = (spec: AnimationSpec): "pose" | "glitch" => ((spec.glitch ?? 0) > 0 ? "glitch" : "pose");
