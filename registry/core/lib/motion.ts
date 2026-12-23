/**
 * The motion roles (`roles.motion.css`), parsed for the `motion` library — so
 * a `motion.div` and an `animate-enter` element move to the same tempo, and
 * both change when the style does.
 *
 * Two entry points:
 *
 *   `motionPreset`      the library defaults, as plain values — for module scope,
 *                       server code, tests, or anything that cannot use a hook.
 *   `useMotionPreset()` the live preset: the roles as resolved on <html> right
 *                       now, re-read when the style, the mode or the motion
 *                       preference changes.
 *
 * Why the hook goes through `useSyncExternalStore` with the defaults as its
 * server snapshot: the server cannot see the style (it lives in localStorage)
 * nor the OS motion setting, so whatever it renders is the defaults. Hydration
 * therefore renders the defaults too — markup identical on both sides, no
 * mismatch — and React re-renders with the live values right after. The one
 * cost: an entrance that plays during hydration plays at the default tempo. Every
 * later mount (navigation, a new message, a menu) gets the style's own. This is
 * also why the hook tracks reduced motion itself instead of calling motion's
 * `useReducedMotion()`, which reads the media query on the first client render
 * and would make the first render differ from the server's.
 *
 * Reduced motion is applied twice on purpose. The CSS policy in bibz.css
 * clamps the spatial roles, so the values read off <html> already carry it;
 * `createMotionPreset({ reduced })` clamps again so the preset is right even
 * where the stylesheet is not loaded. Call sites keep their
 * `MotionConfig reducedMotion="user"` as a third net for hand-written values.
 */

import {
  type Easing,
  type EasingFunction,
  stagger as motionStagger,
  type Transition,
  type Variants,
} from "motion/react";
import { useSyncExternalStore } from "react";

import { MOTION_ROLES, type MotionRole } from "./roles";

/** The defaults in `roles.motion.css`, verbatim. `tests/engine.test.ts` keeps them equal. */
export const MOTION_DEFAULTS: Readonly<Record<MotionRole, string>> = {
  "--motion-duration-instant": "100ms",
  "--motion-duration-fast": "150ms",
  "--motion-duration-base": "200ms",
  "--motion-duration-slow": "300ms",
  "--motion-duration-slower": "450ms",
  "--motion-ease-standard": "cubic-bezier(0.4, 0, 0.2, 1)",
  "--motion-ease-enter": "cubic-bezier(0.16, 1, 0.3, 1)",
  "--motion-ease-exit": "cubic-bezier(0.4, 0, 1, 1)",
  "--motion-ease-emphasized": "cubic-bezier(0.2, 0, 0, 1)",
  "--motion-ease-spring":
    "linear(0, 0.067, 0.213, 0.38, 0.537, 0.671, 0.777, 0.856, 0.913, 0.952, 0.977, 0.992, 1, 1.005, 1.006, 1.006, 1.005, 1.004, 1.003, 1.002, 1)",
  "--motion-bounce": "0.15",
  "--motion-distance": "0.375rem",
  "--motion-scale-enter": "0.96",
  "--motion-press-scale": "0.98",
  "--motion-lift": "2px",
  "--motion-stagger": "40ms",
};

/* ── parsers ──────────────────────────────────────────────────────────────
   Each returns `undefined` for anything it does not understand, and the
   preset falls back to the default for that one role — a typo in a style
   degrades one value, never the whole preset. */

/** A CSS `<time>` (`200ms`, `0.2s`, `0`) in seconds, for motion's `duration`. */
export function parseDuration(raw: string | undefined): number | undefined {
  const m = /^(-?\d*\.?\d+)(ms|s)?$/i.exec((raw ?? "").trim());
  if (!m) return undefined;
  const n = Number(m[1]);
  if (!Number.isFinite(n) || n < 0) return undefined;
  const unit = m[2]?.toLowerCase();
  if (!unit) return n === 0 ? 0 : undefined; // a unitless time is invalid CSS
  return unit === "ms" ? n / 1000 : n;
}

/** A CSS length in px (`8px`, `0.5rem`, `0`). `em` is taken as `rem`: a role is
 *  read off <html>, where the two are the same. */
export function parseLength(raw: string | undefined, rootFontSize = 16): number | undefined {
  const m = /^(-?\d*\.?\d+)(px|r?em)?$/i.exec((raw ?? "").trim());
  if (!m) return undefined;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return undefined;
  const unit = m[2]?.toLowerCase();
  if (!unit) return n === 0 ? 0 : undefined;
  return unit === "px" ? n : n * rootFontSize;
}

export function parseNumber(raw: string | undefined): number | undefined {
  const s = (raw ?? "").trim();
  if (s === "") return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

const KEYWORD_EASINGS: Readonly<Record<string, Easing>> = {
  linear: "linear",
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1],
};

/** CSS `steps(n, <position>)`, per the CSS Easing spec's step algorithm. */
function stepsEasing(count: number, position: string): EasingFunction {
  const start = position === "jump-start" || position === "start";
  const both = position === "jump-both";
  const none = position === "jump-none";
  const jumps = both ? count + 1 : none ? count - 1 : count;
  return (t) => {
    let step = Math.floor(t * count);
    if (start || both) step += 1;
    if (t >= 0 && step < 0) step = 0;
    if (t <= 1 && step > jumps) step = jumps;
    return step / jumps;
  };
}

/** CSS `linear(…)`: stops of `value [start%] [end%]`, missing positions spread
 *  evenly between their neighbours — the same rules the browser applies. */
function linearEasing(body: string): EasingFunction | undefined {
  const stops: { value: number; at: number | undefined }[] = [];
  for (const part of body.split(",")) {
    const [v, ...positions] = part.trim().split(/\s+/);
    const value = Number(v);
    if (!Number.isFinite(value)) return undefined;
    if (positions.length === 0) stops.push({ value, at: undefined });
    for (const p of positions) {
      const pct = /^(-?\d*\.?\d+)%$/.exec(p);
      if (!pct) return undefined;
      stops.push({ value, at: Number(pct[1]) / 100 });
    }
  }
  if (stops.length < 2) return undefined;
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (first && first.at === undefined) first.at = 0;
  if (last && last.at === undefined) last.at = 1;
  // Positions never run backwards; a gap of unpositioned stops is spread evenly.
  let prev = 0;
  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    if (!stop) continue;
    if (stop.at !== undefined) {
      stop.at = Math.max(stop.at, prev);
      prev = stop.at;
      continue;
    }
    let j = i;
    while (stops[j]?.at === undefined) j++;
    const end = Math.max(stops[j]?.at ?? 1, prev);
    const span = j - i + 1;
    for (let k = i; k < j; k++) {
      const s = stops[k];
      if (s) s.at = prev + ((end - prev) * (k - i + 1)) / span;
    }
    prev = stop.at ?? prev;
  }
  const pts = stops.map((s) => ({ v: s.value, at: s.at ?? 0 }));
  return (t) => {
    const head = pts[0];
    const tail = pts[pts.length - 1];
    if (!head || !tail) return t;
    if (t <= head.at) return head.v;
    if (t >= tail.at) return tail.v;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      if (!a || !b || t > b.at) continue;
      return b.at === a.at ? b.v : a.v + ((b.v - a.v) * (t - a.at)) / (b.at - a.at);
    }
    return tail.v;
  };
}

/** A CSS `<easing-function>` as a motion `ease`: keywords, `cubic-bezier()`,
 *  `steps()` and `linear()`. */
export function parseEasing(raw: string | undefined): Easing | undefined {
  const s = (raw ?? "").trim().toLowerCase();
  const keyword = KEYWORD_EASINGS[s];
  if (keyword) return keyword;
  if (s === "step-start") return stepsEasing(1, "start");
  if (s === "step-end") return stepsEasing(1, "end");
  const fn = /^([a-z-]+)\((.*)\)$/.exec(s);
  if (!fn) return undefined;
  const [, name, body = ""] = fn;
  if (name === "cubic-bezier") {
    const n = body.split(",").map((x) => Number(x.trim()));
    const [x1, y1, x2, y2] = n;
    if (
      n.length !== 4 ||
      x1 === undefined ||
      y1 === undefined ||
      x2 === undefined ||
      y2 === undefined ||
      !n.every(Number.isFinite) ||
      x1 < 0 ||
      x1 > 1 ||
      x2 < 0 ||
      x2 > 1
    )
      return undefined;
    return [x1, y1, x2, y2];
  }
  if (name === "steps") {
    const [count, position = "end"] = body.split(",").map((x) => x.trim());
    const n = Number(count);
    if (!Number.isInteger(n) || n < 1) return undefined;
    if (position === "jump-none" && n < 2) return undefined;
    if (!["start", "end", "jump-start", "jump-end", "jump-none", "jump-both"].includes(position)) return undefined;
    return stepsEasing(n, position);
  }
  if (name === "linear") return linearEasing(body);
  return undefined;
}

/* ── the preset ───────────────────────────────────────────────────────── */

/** What a variant's `custom` may carry: a delay in seconds, or a delay and a
 *  duration override (`{ delay: 0.2, duration: preset.duration.slow }`). */
export type MotionCustom = number | { readonly delay?: number; readonly duration?: number } | undefined;

export interface MotionPreset {
  /** Seconds. */
  readonly duration: {
    readonly instant: number;
    readonly fast: number;
    readonly base: number;
    readonly slow: number;
    readonly slower: number;
  };
  readonly ease: {
    readonly standard: Easing;
    readonly enter: Easing;
    readonly exit: Easing;
    readonly emphasized: Easing;
    readonly spring: Easing;
  };
  /** Entrance travel, px. */
  readonly distance: number;
  readonly scaleEnter: number;
  readonly pressScale: number;
  /** Hover lift, px. */
  readonly lift: number;
  /** Gap between staggered siblings, seconds. */
  readonly stagger: number;
  readonly bounce: number;
  /** The OS setting or `data-motion="reduced"` — travel and bounce are already 0. */
  readonly reduced: boolean;
  /** Tweens. `fast/base/slow` move what is already there; `enter`/`exit`
   *  land and remove. */
  readonly transition: {
    readonly fast: Transition;
    readonly base: Transition;
    readonly slow: Transition;
    readonly enter: Transition;
    readonly exit: Transition;
  };
  /** Real springs (`bounce` from the style, duration from its tempo), for
   *  layout pills and pops. A style whose spring curve is `steps()` gets a
   *  tween on it instead — a spring cannot step. */
  readonly spring: { readonly soft: Transition; readonly snappy: Transition };
  /** Each has `hidden` / `visible` / `exit` states; `visible` reads `custom`. */
  readonly variants: {
    /** The generic entrance: rise + grow, mirrored on the way out. */
    readonly enter: Variants;
    /** Content replaced in place (`AnimatePresence mode="wait"`): the new copy
     *  rises in, the old one leaves upward, so the swap reads as one motion. */
    readonly exit: Variants;
    /** A surface arriving (hero, auth, a message): rise only, slower. */
    readonly fadeRise: Variants;
    /** A stamp or badge appearing: grows from small on the snappy spring. */
    readonly pop: Variants;
    /** A container whose children (with their own variants) arrive in turn. */
    readonly stagger: (delayChildren?: number, gap?: number) => Variants;
  };
  /** `offset + index × stagger`, for siblings that are not variant children. */
  readonly delay: (index: number, offset?: number) => number;
}

export interface MotionPresetOptions {
  readonly reduced?: boolean | undefined;
  /** For `rem` roles. Default 16. */
  readonly rootFontSize?: number | undefined;
}

const customOf = (custom: MotionCustom): { delay: number; duration: number | undefined } =>
  typeof custom === "number"
    ? { delay: custom, duration: undefined }
    : { delay: custom?.delay ?? 0, duration: custom?.duration };

/** Builds a preset from raw role values (any missing or unparseable one falls
 *  back to its default). Pure — the hook and the tests both go through it. */
export function createMotionPreset(
  raw: Partial<Record<MotionRole, string>> = {},
  { reduced = false, rootFontSize = 16 }: MotionPresetOptions = {},
): MotionPreset {
  const value = <T>(role: MotionRole, parse: (s: string | undefined) => T | undefined): T => {
    const parsed = parse(raw[role]);
    // The defaults are known-good; `as T` only narrows away `undefined`.
    return parsed !== undefined ? parsed : (parse(MOTION_DEFAULTS[role]) as T);
  };
  const time = (role: MotionRole) => value(role, parseDuration);
  const ease = (role: MotionRole) => value(role, parseEasing);
  const length = (role: MotionRole) => value(role, (s) => parseLength(s, rootFontSize));
  const number = (role: MotionRole) => value(role, parseNumber);

  const duration = {
    instant: time("--motion-duration-instant"),
    fast: time("--motion-duration-fast"),
    base: time("--motion-duration-base"),
    slow: time("--motion-duration-slow"),
    slower: time("--motion-duration-slower"),
  };
  const easings = {
    standard: ease("--motion-ease-standard"),
    enter: ease("--motion-ease-enter"),
    exit: ease("--motion-ease-exit"),
    emphasized: ease("--motion-ease-emphasized"),
    spring: ease("--motion-ease-spring"),
  };
  const distance = reduced ? 0 : length("--motion-distance");
  const scaleEnter = reduced ? 1 : number("--motion-scale-enter");
  // A style may squash (`1.03 0.94`): `motion` takes the first axis.
  const pressScale = reduced ? 1 : value("--motion-press-scale", (s) => parseNumber(s?.trim().split(/\s+/)[0]));
  const lift = reduced ? 0 : length("--motion-lift");
  const stagger = reduced ? 0 : time("--motion-stagger");
  const bounce = reduced ? 0 : Math.min(1, Math.max(0, number("--motion-bounce")));

  const transition = {
    fast: { duration: duration.fast, ease: easings.standard },
    base: { duration: duration.base, ease: easings.standard },
    slow: { duration: duration.slow, ease: easings.standard },
    enter: { duration: duration.base, ease: easings.enter },
    exit: { duration: duration.fast, ease: easings.exit },
  } satisfies MotionPreset["transition"];

  const stepped = /^\s*steps\(/i.test(raw["--motion-ease-spring"] ?? MOTION_DEFAULTS["--motion-ease-spring"]);
  const springOf = (visualDuration: number): Transition =>
    stepped ? { duration: visualDuration, ease: easings.spring } : { type: "spring", visualDuration, bounce };
  const spring = {
    soft: springOf(duration.slow),
    snappy: springOf(duration.base),
  };

  // Eight times the entrance shrink, so a style that refuses to scale
  // (`--motion-scale-enter: 1`) also pops without scaling.
  const popFrom = Math.min(1, Math.max(0.5, 1 - (1 - scaleEnter) * 8));

  const visible = (base: Transition, target: Record<string, number>) => (custom: MotionCustom) => {
    const { delay, duration: d } = customOf(custom);
    return {
      ...target,
      transition: {
        ...base,
        delay,
        ...(d === undefined ? {} : { duration: d }),
      },
    };
  };

  const variants = {
    enter: {
      hidden: { opacity: 0, y: distance, scale: scaleEnter },
      visible: visible(transition.enter, { opacity: 1, y: 0, scale: 1 }),
      exit: {
        opacity: 0,
        y: distance / 2,
        scale: scaleEnter,
        transition: transition.exit,
      },
    },
    exit: {
      hidden: { opacity: 0, y: distance / 2 },
      visible: visible(transition.enter, { opacity: 1, y: 0 }),
      exit: { opacity: 0, y: -distance / 2, transition: transition.exit },
    },
    fadeRise: {
      hidden: { opacity: 0, y: distance * 1.25 },
      visible: visible({ duration: duration.slower, ease: easings.enter }, { opacity: 1, y: 0 }),
      exit: { opacity: 0, transition: transition.exit },
    },
    pop: {
      hidden: { opacity: 0, scale: popFrom },
      visible: visible(spring.snappy, { opacity: 1, scale: 1 }),
      exit: { opacity: 0, scale: popFrom, transition: transition.exit },
    },
    stagger: (delayChildren = 0, gap = stagger): Variants => ({
      hidden: {},
      visible: {
        transition: {
          delayChildren: motionStagger(gap, { startDelay: delayChildren }),
        },
      },
    }),
  } satisfies MotionPreset["variants"];

  return {
    duration,
    ease: easings,
    distance,
    scaleEnter,
    pressScale,
    lift,
    stagger,
    bounce,
    reduced,
    transition,
    spring,
    variants,
    delay: (index, offset = 0) => offset + index * stagger,
  };
}

/** The Myne defaults. What the server renders, and what hydration starts from. */
export const motionPreset: MotionPreset = createMotionPreset();

/* ── live store ───────────────────────────────────────────────────────────
   One observer for the whole page, however many components use the hook; the
   preset is rebuilt only when a role value actually changed, so a snapshot is
   referentially stable between mutations (which `useSyncExternalStore`
   requires — a fresh object per call would re-render forever). */

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/** The roles as resolved on an element (normally <html>). */
export function readMotionRoles(element: Element): Record<MotionRole, string> {
  const style = getComputedStyle(element);
  const out = {} as Record<MotionRole, string>;
  for (const role of MOTION_ROLES) out[role] = style.getPropertyValue(role).trim();
  return out;
}

let snapshot: MotionPreset | undefined;
let snapshotKey = "";
const listeners = new Set<() => void>();
let stop: (() => void) | undefined;

function compute(): MotionPreset {
  const root = document.documentElement;
  const raw = readMotionRoles(root);
  const reduced =
    root.getAttribute("data-motion") === "reduced" ||
    (typeof window.matchMedia === "function" && window.matchMedia(REDUCED_QUERY).matches);
  const rootFontSize = parseFloat(getComputedStyle(root).fontSize) || 16;
  const key = JSON.stringify([raw, reduced, rootFontSize]);
  if (!snapshot || key !== snapshotKey) {
    snapshot = createMotionPreset(raw, { reduced, rootFontSize });
    snapshotKey = key;
  }
  return snapshot;
}

function refresh(): void {
  const before = snapshot;
  if (compute() !== before) for (const fn of listeners) fn();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!stop) {
    // Nothing watched while nobody listened, so the cached preset may be from
    // another style. React re-reads the snapshot right after subscribing and
    // re-renders if this changed it.
    compute();
    // `class` carries the mode and `data-skin` the style; `data-motion` is the
    // in-app reduced switch. Not `style`: no role is ever set inline, and the
    // custom-hue dial writes there on every drag tick.
    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-skin", "data-motion", "data-nerves", "data-animation"],
    });
    const query = typeof window.matchMedia === "function" ? window.matchMedia(REDUCED_QUERY) : undefined;
    query?.addEventListener("change", refresh);
    stop = () => {
      observer.disconnect();
      query?.removeEventListener("change", refresh);
    };
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stop?.();
      stop = undefined;
    }
  };
}

const getSnapshot = (): MotionPreset => snapshot ?? compute();
const getServerSnapshot = (): MotionPreset => motionPreset;

/**
 * The live motion preset for the active style. Hydration-safe: the first
 * render matches the server (the defaults), the next one is the real thing.
 *
 *   const m = useMotionPreset();
 *   <motion.div variants={m.variants.fadeRise} initial="hidden" animate="visible" custom={0.12} />
 */
export function useMotionPreset(): MotionPreset {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
