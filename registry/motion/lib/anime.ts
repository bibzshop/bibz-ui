"use client";
/**
 * The bridge between Anime.js (v4) and Bibz UI: every component of the
 * `motion` family animates through it, so all of them follow the active
 * style's tempo and obey reduced motion the same way.
 *
 *   `useMotionRoles()`  the style's motion roles (`roles.motion.css`) in Anime.js
 *                       units: durations and stagger in ms, easings as Anime.js
 *                       easings (cubic-bezier, `linear()` and `steps()` become
 *                       easing functions), distances in px, a real spring.
 *   `useAnime(setup, deps)`  runs `setup` inside an Anime.js scope bound to the
 *                       returned ref and reverts it on unmount or when `deps`
 *                       (or the style) change — StrictMode-safe.
 *
 * Reduced motion lives here and nowhere else. When the OS asks for it, or
 * `data-motion="reduced"` is set on <html> or an ancestor, every animation
 * created through the context jumps to its end state (`reduced: "end"`, the
 * default) or is not played at all (`reduced: "skip"`, for decoration such as
 * loops and scroll-linked drift). Loops created with `whileVisible` pause while
 * their root is off-screen; Anime.js already pauses everything while the tab is
 * hidden.
 */
import {
  type AnimatableObject,
  type AnimatableProperty,
  type AnimatableParams,
  type AnimationParams,
  createAnimatable,
  animate as animeAnimate,
  createScope,
  createTimeline,
  cubicBezier,
  type EasingParam,
  type JSAnimation,
  type Scope,
  type StaggerFunction,
  type StaggerParams,
  stagger as animeStagger,
  spring,
  type TargetsParam,
  type Timeline,
  type TimelineParams,
} from "animejs";
import * as React from "react";

import { type MotionPreset, motionPreset, useMotionPreset } from "@/registry/core/lib/motion";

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

/** Builds the roles from a parsed preset (pure: the hook and the tests use it). */
export function toMotionRoles(preset: MotionPreset): MotionRoles {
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
    reduced: preset.reduced,
  };
}

const cache = new WeakMap<MotionPreset, MotionRoles>();
const rolesOf = (preset: MotionPreset): MotionRoles => {
  let roles = cache.get(preset);
  if (!roles) {
    roles = toMotionRoles(preset);
    cache.set(preset, roles);
  }
  return roles;
};

/** The Myne defaults, for code outside React. */
export const motionRoles: MotionRoles = rolesOf(motionPreset);

/** The live roles of the active style; a stable object until the style, the
 *  mode or the motion preference changes. */
export function useMotionRoles(): MotionRoles {
  return rolesOf(useMotionPreset());
}

/**
 * Where nothing is painted (happy-dom, jsdom), animations are settled like
 * under reduced motion, so tests and snapshots see the final state. Tests may
 * flip `animeEnv.instant` to exercise the animated path.
 */
export const animeEnv = {
  instant: typeof navigator !== "undefined" && /HappyDOM|jsdom/i.test(navigator.userAgent),
};

/** Reduced motion for one element: the OS setting, or `data-motion="reduced"`
 *  on its nearest ancestor that sets it (a preview tile, or <html>). */
export function isReducedMotion(el?: Element | null): boolean {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return true;
  const host = el?.closest("[data-motion]") ?? document.documentElement;
  return host.getAttribute("data-motion") === "reduced";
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
    const observers: IntersectionObserver[] = [];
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
      if (typeof IntersectionObserver === "undefined") return cb(true);
      const io = new IntersectionObserver((entries) => cb(entries.some((e) => e.isIntersecting)), {
        threshold: amount,
      });
      io.observe(root);
      observers.push(io);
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
      stagger: (gap = roles.stagger, params) => animeStagger(reduced ? 0 : gap, params),
      onView: (onEnter, { once = true, amount = 0.25, onLeave } = {}) => {
        if (reduced) return;
        let done = false;
        observe(amount, (visible) => {
          if (done || !alive) return;
          if (visible) {
            done = once;
            scope.execute(onEnter);
          } else onLeave?.();
        });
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
      for (const io of observers) io.disconnect();
      scope.revert();
    };
  }, [roles, ...deps]);

  return ref;
}
