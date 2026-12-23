"use client";
/**
 * The bridge between Anime.js (v5) and Bibz UI: every component of the
 * `motion` family animates through it, so all of them follow the active
 * style's tempo and obey reduced motion the same way.
 *
 *   `useMotionRoles()`  the style's motion roles (`roles.motion.css`) in Anime.js
 *                       units: durations and stagger in ms, easings as Anime.js
 *                       easings (cubic-bezier, `linear()` and `steps()` become
 *                       easing functions), distances in px, a real spring. Read
 *                       on the page, or on the nearest `ThemeScope`.
 *   `roles.nerve`       how the style moves (`nerves.css`): it glides, springs,
 *                       snaps, inks or stands still. `entrance()` turns it into
 *                       keyframes, so the same reveal is not the same everywhere.
 *   `useAnime(setup, deps)`  runs `setup` inside an Anime.js scope bound to the
 *                       returned ref and reverts it on unmount or when `deps`
 *                       (or the style) change — StrictMode-safe.
 *   `ctx.loop(…)`       an endless decoration as a native Web Animation: the
 *                       browser runs it, no JavaScript frame.
 *   `cascade` `graphemes` `scrollSync`  small helpers the components share.
 *
 * Reduced motion lives here and nowhere else. When the OS asks for it, or
 * `data-motion="reduced"` is set on <html> or an ancestor, every animation
 * created through the context jumps to its end state (`reduced: "end"`, the
 * default) or is not played at all (`reduced: "skip"`, for decoration such as
 * loops and scroll-linked drift). Loops pause while their root is off-screen
 * (one IntersectionObserver per threshold for the whole page); Anime.js already
 * pauses everything while the tab is hidden.
 */
import {
  type AnimatableObject,
  type AnimatableParams,
  type AnimatableProperty,
  type AnimationParams,
  animate as animeAnimate,
  stagger as animeStagger,
  createAnimatable,
  createScope,
  createTimeline,
  cubicBezier,
  type EasingParam,
  type JSAnimation,
  type Scope,
  type StaggerFunction,
  type StaggerParams,
  spring,
  type TargetsParam,
  type Timeline,
  type TimelineParams,
} from "animejs";
import * as React from "react";

import {
  createMotionPreset,
  type MotionPreset,
  motionPreset,
  parseDuration,
  parseEasing,
  parseLength,
  parseNumber,
  readMotionRoles,
} from "@/registry/core/lib/motion";
import { ThemeRootContext } from "@/registry/core/lib/theme-root";
import { isReducedMotion, watchView } from "@/registry/motion/lib/view";

export { isReducedMotion };

/**
 * What the nerves of a style make of a movement:
 *   `glide`   eased, no overshoot        `spring`  squashes and overshoots
 *   `snap`    a few hard steps           `ink`     drawn on, edge first, hardly moving
 *   `still`   appears where it is
 */
export type NerveCharacter = "glide" | "spring" | "snap" | "ink" | "still";

/** The nerves of the style, in Anime.js units. */
export interface NerveRoles {
  readonly character: NerveCharacter;
  readonly ease: EasingParam;
  /** `ease` held at its end once it gets there: for what must not overshoot (opacity, a clip). */
  readonly fade: EasingParam;
  /** How long an entrance of a block takes, and its way out, ms. */
  readonly enter: number;
  readonly exit: number;
  /** Where something that pops starts from. */
  readonly scale: number;
  readonly y: number;
  /** How flat it gets on the way (1: not at all). */
  readonly squash: number;
}

/** The style's motion roles, in Anime.js units. */
export interface MotionRoles {
  /** Milliseconds. */
  readonly duration: {
    readonly instant: number;
    readonly fast: number;
    readonly base: number;
    readonly slow: number;
    readonly slower: number;
  };
  readonly ease: {
    readonly standard: EasingParam;
    readonly enter: EasingParam;
    readonly exit: EasingParam;
    readonly emphasized: EasingParam;
    /** The style's sampled spring curve (a tween). */
    readonly spring: EasingParam;
  };
  /** A real spring with the style's bounce, settling in about `duration` ms
   *  (a stepped style gets its stepped curve instead). Use without `duration`. */
  readonly spring: (duration?: number) => EasingParam;
  /** Entrance travel, px. */
  readonly distance: number;
  readonly scaleEnter: number;
  readonly pressScale: number;
  /** Hover lift, px. */
  readonly lift: number;
  /** Gap between staggered siblings, ms. */
  readonly stagger: number;
  readonly bounce: number;
  readonly nerve: NerveRoles;
  readonly reduced: boolean;
}

/** A `motion` easing (keyword, bezier array or function) as an Anime.js easing. */
export function toAnimeEase(ease: MotionPreset["ease"]["standard"] | undefined): EasingParam {
  if (typeof ease === "function") return ease;
  if (Array.isArray(ease) && ease.length === 4) {
    const [x1, y1, x2, y2] = ease as readonly number[];
    return cubicBezier(x1, y1, x2, y2);
  }
  return "linear";
}

const NERVES = {
  "--nerve-ease-pop": "cubic-bezier(0.16, 1, 0.3, 1)",
  "--nerve-pop": "170ms",
  "--nerve-pop-out": "110ms",
  "--nerve-pop-scale": "0.97",
  "--nerve-pop-y": "4px",
  "--nerve-squash": "1",
} as const;
type NerveToken = keyof typeof NERVES;

/** Builds the nerves from their raw tokens (pure). */
export function toNerveRoles(raw: Partial<Record<NerveToken, string>> = {}, slower = 450): NerveRoles {
  const get = (name: NerveToken) => raw[name] || NERVES[name];
  const ease = toAnimeEase(parseEasing(get("--nerve-ease-pop")));
  const pop = (parseDuration(get("--nerve-pop")) ?? 0.17) * 1000;
  const scale = parseNumber(get("--nerve-pop-scale")) ?? 1;
  const y = parseLength(get("--nerve-pop-y")) ?? 0;
  const squash = parseNumber(get("--nerve-squash")) ?? 1;
  const curve = typeof ease === "function" ? ease : (t: number) => t;
  const overshoots = [0.45, 0.6, 0.7, 0.8, 0.9].some((t) => curve(t) > 1.004);
  const character: NerveCharacter = /^\s*steps\(/i.test(get("--nerve-ease-pop"))
    ? "snap"
    : overshoots || squash < 1
      ? "spring"
      : y === 0
        ? "still"
        : scale === 1
          ? "ink"
          : "glide";
  // A popup is small and near; a block is large and comes from further: it takes longer, in proportion.
  const enter = { snap: pop * 2.2, still: pop * 1.5, ink: Math.max(pop * 2.2, slower), spring: pop * 1.7, glide: 0 }[
    character
  ];
  return {
    character,
    ease,
    fade: overshoots ? (t: number) => (t > 0.45 ? 1 : Math.min(1, Math.max(0, curve(t)))) : ease,
    enter: Math.round(enter || slower * 1.2),
    exit: Math.round((parseDuration(get("--nerve-pop-out")) ?? 0.11) * 1000),
    scale,
    y,
    squash,
  };
}

/** Builds the roles from a parsed preset (pure: the hook and the tests use it). */
export function toMotionRoles(preset: MotionPreset, nerves?: Partial<Record<NerveToken, string>>): MotionRoles {
  const ms = (s: number) => Math.round(s * 1000);
  const ease = {
    standard: toAnimeEase(preset.ease.standard),
    enter: toAnimeEase(preset.ease.enter),
    exit: toAnimeEase(preset.ease.exit),
    emphasized: toAnimeEase(preset.ease.emphasized),
    spring: toAnimeEase(preset.ease.spring),
  };
  // The preset builds a tween instead of a spring for a stepped style.
  const real = preset.spring.snappy.type === "spring";
  return {
    duration: {
      instant: ms(preset.duration.instant),
      fast: ms(preset.duration.fast),
      base: ms(preset.duration.base),
      slow: ms(preset.duration.slow),
      slower: ms(preset.duration.slower),
    },
    ease,
    spring: (duration = ms(preset.duration.slow)) => (real ? spring({ bounce: preset.bounce, duration }) : ease.spring),
    distance: preset.distance,
    scaleEnter: preset.scaleEnter,
    pressScale: preset.pressScale,
    lift: preset.lift,
    stagger: ms(preset.stagger),
    bounce: preset.bounce,
    nerve: toNerveRoles(nerves, ms(preset.duration.slower)),
    reduced: preset.reduced,
  };
}

/** The Myne defaults, for code outside React. */
export const motionRoles: MotionRoles = toMotionRoles(motionPreset);

/* One reading and one observer per themed element (<html>, each `ThemeScope`),
   however many components move under it. */
interface Themed {
  readonly listeners: Set<() => void>;
  readonly stop: () => void;
  roles: MotionRoles;
  key: string;
}
const themed = new Map<Element, Themed>();
const REDUCED = "(prefers-reduced-motion: reduce)";

function readRoles(el: Element): { key: string; make: () => MotionRoles } {
  const style = getComputedStyle(el);
  const raw = readMotionRoles(el);
  const nerves = {} as Record<NerveToken, string>;
  for (const name of Object.keys(NERVES) as NerveToken[]) nerves[name] = style.getPropertyValue(name).trim();
  const reduced = isReducedMotion(el);
  const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return {
    key: JSON.stringify([raw, nerves, reduced, rootFontSize]),
    make: () => toMotionRoles(createMotionPreset(raw, { reduced, rootFontSize }), nerves),
  };
}

function rolesOn(el: Element): Themed {
  const known = themed.get(el);
  if (known) return known;
  const { key, make } = readRoles(el);
  const listeners = new Set<() => void>();
  const refresh = () => {
    const next = readRoles(el);
    if (next.key === entry.key) return;
    entry.key = next.key;
    entry.roles = next.make();
    for (const fn of listeners) fn();
  };
  // Not `style`: no motion role is ever set inline, and a hue dial writes there on every tick.
  const watched = { attributes: true, attributeFilter: ["class", "data-skin", "data-motion", "data-nerves"] };
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, watched);
  if (el !== document.documentElement) observer.observe(el, watched);
  const query = typeof window.matchMedia === "function" ? window.matchMedia(REDUCED) : undefined;
  query?.addEventListener("change", refresh);
  const entry: Themed = {
    listeners,
    key,
    roles: make(),
    stop: () => {
      observer.disconnect();
      query?.removeEventListener("change", refresh);
    },
  };
  themed.set(el, entry);
  return entry;
}

/** The live roles of the active style, on the page or in the nearest `ThemeScope`; a stable
 *  object until the style, the mode or the motion preference changes. */
export function useMotionRoles(): MotionRoles {
  const scope = React.use(ThemeRootContext);
  const subscribe = React.useCallback(
    (listener: () => void) => {
      const el = scope ?? document.documentElement;
      const entry = rolesOn(el);
      entry.listeners.add(listener);
      return () => {
        entry.listeners.delete(listener);
        if (entry.listeners.size > 0) return;
        entry.stop();
        themed.delete(el);
      };
    },
    [scope],
  );
  return React.useSyncExternalStore(
    subscribe,
    () => rolesOn(scope ?? document.documentElement).roles,
    () => motionRoles,
  );
}

/**
 * How something enters in the active style: rises and settles, squashes and
 * overshoots, steps in, is drawn on, or just appears. `travel` multiplies the
 * way it covers, `px` sets it. Ends flat (no transform, no clip).
 */
export function entrance(
  roles: MotionRoles,
  { travel = 1, px }: { travel?: number; px?: number } = {},
): AnimationParams {
  const { nerve } = roles;
  const d = px ?? roles.distance * 2.5 * travel;
  const fade = { opacity: { from: 0, to: 1, ease: nerve.fade } };
  switch (nerve.character) {
    case "still":
      return fade;
    case "snap":
      // On from the first step, then a few hard ones to its place.
      return { opacity: { from: 0, to: 1, ease: (t: number) => (t > 0 ? 1 : 0) }, translateY: [d, 0] };
    case "ink":
      // The bottom and the sides stay open: a shadow is not cut on the way.
      return {
        ...fade,
        clipPath: ["inset(-10% 100% -10% -10%)", "inset(-10% -10% -10% -10%)"],
        translateY: [Math.min(d, nerve.y), 0],
      };
    case "spring":
      return {
        opacity: { from: 0, to: 1, ease: nerve.fade, duration: nerve.enter * 0.6 },
        translateY: [d * 1.4, 0],
        scaleX: [Math.min(1, nerve.scale + (1 - nerve.squash) * 0.5), 1],
        scaleY: [nerve.scale - (1 - nerve.squash) * 0.6, 1],
      };
    default:
      return { ...fade, translateY: [d, 0] };
  }
}

/** Takes off what an entrance leaves behind: at rest a clip still cuts, and a transform still traps what is `fixed`. */
export function settled(targets: Iterable<Element>): void {
  for (const el of targets) {
    const { style } = el as HTMLElement;
    style.clipPath = "";
    style.filter = "";
    style.transform = "";
  }
}

/**
 * Where nothing is painted (happy-dom, jsdom), animations are settled like
 * under reduced motion, so tests and snapshots see the final state. Tests may
 * flip `animeEnv.instant` to exercise the animated path.
 */
export const animeEnv = {
  instant: typeof navigator !== "undefined" && /HappyDOM|jsdom/i.test(navigator.userAgent),
};

/**
 * The gap between `count` siblings, ms: `gap`, shortened when the list is long so
 * the last one never waits more than about half a second.
 */
export const cascade = (gap: number, count: number): number => Math.min(gap, 480 / Math.max(1, count - 1));

/** A text as its visible characters (an emoji or an accented letter is one). */
export function graphemes(text: string): string[] {
  if (typeof Intl === "undefined" || !("Segmenter" in Intl)) return Array.from(text);
  return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
}

/**
 * Anime.js `onScroll({ sync })` for a `smooth` of 0 (locked to the scroll) to 1
 * (about four seconds behind). Anime.js 5 changed what the number means; this
 * keeps the lag `smooth` always had (0.5: about 0.4 s to catch up).
 */
export function scrollSync(smooth: number): true | number {
  if (smooth <= 0) return true;
  const kept = 0.99 - 0.19 * Math.max(0.01, 1 - smooth);
  return Math.log(-150 * Math.log(kept)) / Math.log(227);
}

/** An endless decoration started by `ctx.loop`. */
export interface Loop {
  /** Pause it (a hover), or let it go on. Off-screen pauses are separate. */
  readonly hold: (on: boolean) => void;
  /** Where it is, ms from its start; set it to carry on after a rebuild. */
  readonly animation: Animation;
  readonly cancel: () => void;
}

export interface PlayOptions {
  /** Under reduced motion: jump to the end state (default), leave the element
   *  as it is and never play (decoration, loops, scroll drift), or play as
   *  usual (feedback the user drives, such as a scroll progress bar). */
  readonly reduced?: "end" | "skip" | "keep";
  /** Pause while the root is off-screen (loops). */
  readonly whileVisible?: boolean;
}

export interface ViewOptions {
  /** Fire once (default) or on every entry, calling `onLeave` on exit. */
  readonly once?: boolean;
  /** Share of the root that must be visible, 0–1. Default 0.25. */
  readonly amount?: number;
  readonly onLeave?: () => void;
}

/** When a one-shot animation plays. */
export type Trigger = "mount" | "view";

export interface AnimeContext<T extends Element = HTMLElement> {
  readonly root: T;
  readonly roles: MotionRoles;
  /** Reduced motion, or a headless environment: everything is settled at once. */
  readonly reduced: boolean;
  readonly scope: Scope;
  /** Anime.js `animate`, registered on the scope and subject to the policy.
   *  Give explicit `[from, to]` values: the end state must not depend on the
   *  computed style of the moment. */
  readonly animate: (targets: TargetsParam, params: AnimationParams, options?: PlayOptions) => JSAnimation;
  /** Anime.js `createTimeline`, same rules. Fill it synchronously. */
  readonly timeline: (params?: TimelineParams, options?: PlayOptions) => Timeline;
  /** Anime.js `createAnimatable` for pointer-driven decoration (magnetic,
   *  tilt): `null` under reduced motion, where the element stays put. */
  readonly animatable: <K extends string>(
    targets: TargetsParam,
    params: AnimatableParams,
  ) => (AnimatableObject & Record<K, AnimatableProperty>) | null;
  /** An endless native animation (compositor-driven for transforms and opacity):
   *  paused off-screen, cancelled on cleanup, `null` under reduced motion. */
  readonly loop: (target: Element, keyframes: Keyframe[], timing: KeyframeAnimationOptions) => Loop | null;
  /** Anime.js `stagger`, the gap defaulting to the style's. */
  readonly stagger: (gap?: number, params?: StaggerParams) => StaggerFunction<number>;
  /** Calls `onEnter` when the root scrolls into view. Not called under
   *  reduced motion, where the animations are already settled. */
  readonly onView: (onEnter: () => void, options?: ViewOptions) => void;
  /** Plays a tickable created with `autoplay: false` on mount, or when the
   *  root scrolls into view (`once: false` rewinds it on exit to replay). */
  readonly start: (
    tickable: JSAnimation | Timeline,
    on?: Trigger,
    options?: { once?: boolean; amount?: number },
  ) => void;
  /** Runs `fn` once the whole commit is done (every ref attached: a
   *  container passed as a ref from a sibling or a parent), in the scope. */
  readonly defer: (fn: () => void) => undefined;
  /** Runs `fn` later (an event handler) with the scope active, so what it
   *  creates is reverted with the rest. */
  readonly run: <R>(fn: () => R) => R;
}

export type AnimeSetup<T extends Element> = (ctx: AnimeContext<T>) => undefined | (() => void);

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * Runs `setup` in an Anime.js scope rooted at the returned ref. The layout
 * effect sets the first frame before paint (no flash of the end state); the
 * scope is reverted — every animation and inline style undone — on unmount and
 * before each re-run. `setup` may return a cleanup for listeners it added.
 */
export function useAnime<T extends Element = HTMLDivElement>(
  setup: AnimeSetup<T>,
  deps: React.DependencyList,
): React.RefObject<T | null> {
  const ref = React.useRef<T>(null);
  const roles = useMotionRoles();
  const setupRef = React.useRef(setup);
  setupRef.current = setup;

  useIsomorphicLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduced = roles.reduced || animeEnv.instant || isReducedMotion(root);
    const scope = createScope({ root: root as unknown as HTMLElement });
    const loops = new Set<JSAnimation | Timeline>();
    const heldByView = new Set<JSAnimation | Timeline>();
    const stops: (() => void)[] = [];
    let alive = true;
    let onScreen = true;

    const apply = <A extends JSAnimation | Timeline>(make: (autoplay: boolean | undefined) => A, o: PlayOptions) => {
      if (!reduced || o.reduced === "keep") {
        const tickable = scope.execute(() => make(undefined));
        if (o.whileVisible) {
          if (loops.size === 0) watchLoops();
          loops.add(tickable);
          if (!onScreen) {
            tickable.pause();
            heldByView.add(tickable);
          }
        }
        return tickable;
      }
      const tickable = scope.execute(() => make(false));
      // A timeline is filled after it is created: settle it once setup is done.
      queueMicrotask(() => {
        if (!alive) return;
        if (o.reduced === "skip") tickable.revert();
        else tickable.complete();
      });
      return tickable;
    };

    const observe = (amount: number, cb: (visible: boolean) => void) => {
      stops.push(watchView(root, amount, cb));
    };

    // Loops pause while the root is off-screen, and resume only if they were
    // playing when it left (a loop paused on hover stays paused).
    const watchLoops = () =>
      observe(0, (visible) => {
        onScreen = visible;
        for (const loop of loops) {
          if (!visible && !loop.paused && !loop.completed) {
            loop.pause();
            heldByView.add(loop);
          } else if (visible && heldByView.delete(loop)) loop.play();
        }
      });

    const ctx: AnimeContext<T> = {
      root,
      roles,
      reduced,
      scope,
      animate: (targets, params, o = {}) =>
        apply(
          (autoplay) => animeAnimate(targets, autoplay === undefined ? params : { ...params, autoplay, loop: false }),
          o,
        ),
      timeline: (params = {}, o = {}) =>
        apply((autoplay) => createTimeline(autoplay === undefined ? params : { ...params, autoplay, loop: false }), o),
      animatable: <K extends string>(targets: TargetsParam, params: AnimatableParams) =>
        reduced
          ? null
          : (scope.execute(() => createAnimatable(targets, params)) as AnimatableObject &
              Record<K, AnimatableProperty>),
      loop: (target, keyframes, timing) => {
        if (reduced || typeof target.animate !== "function") return null;
        const animation = target.animate(keyframes, { iterations: Number.POSITIVE_INFINITY, ...timing });
        let held = false;
        let seen = false;
        const sync = () => (seen && !held ? animation.play() : animation.pause());
        sync();
        const unwatch = watchView(root, 0, (visible) => {
          seen = visible;
          sync();
        });
        const cancel = () => {
          unwatch();
          animation.cancel();
        };
        stops.push(cancel);
        return {
          animation,
          cancel,
          hold: (on) => {
            held = on;
            if (animation.playState !== "idle") sync();
          },
        };
      },
      stagger: (gap = roles.stagger, params) => animeStagger(reduced ? 0 : gap, params),
      onView: (onEnter, { once = true, amount = 0.25, onLeave } = {}) => {
        if (reduced) return;
        let done = false;
        observe(amount, (visible) => {
          if (done || !alive) return;
          if (visible) {
            done = once;
            scope.execute(onEnter);
          } else if (amount === 0) onLeave?.();
        });
        // It leaves once nothing of it shows: put back at the threshold, the end would vanish in sight.
        if (onLeave && amount > 0) observe(0, (visible) => !visible && alive && onLeave());
      },
      start: (tickable, on = "mount", { once = true, amount } = {}) => {
        if (reduced) return;
        if (on === "mount") tickable.play();
        else
          ctx.onView(() => tickable.restart(), {
            once,
            amount,
            onLeave: once ? undefined : () => tickable.pause().seek(0),
          });
      },
      defer: (fn) => {
        queueMicrotask(() => {
          if (alive) scope.execute(fn);
        });
        return undefined;
      },
      run: (fn) => scope.execute(fn),
    };

    scope.add(() => setupRef.current(ctx));

    return () => {
      alive = false;
      for (const stop of stops) stop();
      scope.revert();
    };
  }, [roles, ...deps]);

  return ref;
}
