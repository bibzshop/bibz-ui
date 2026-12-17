/**
 * One model for "how the theme moves", whether it comes from an animation
 * preset (an `AnimationSpec`) or from the style's own motion roles (`auto`,
 * read off the stylesheet with a probe). The motion layer draws, explains and
 * plays from it; `stageVars` scopes it to a box so a card can play a preset
 * that is not the active one.
 */
import { type CSSProperties, useLayoutEffect, useState } from "react";
import {
  type AnimationSpec,
  animationKind,
  animationVars,
  type Pose,
  staggerMax,
  type Wipe,
} from "@/registry/core/lib/engine";
import { describeEasing, sampleEasing } from "./describe";

export interface Durations {
  readonly instant: number;
  readonly fast: number;
  readonly base: number;
  readonly slow: number;
  readonly slower: number;
}

export interface MotionModel {
  readonly name: string;
  /** `preset`: an animation preset or an edited spec; `style`: the style's own roles. */
  readonly source: "preset" | "style";
  readonly spec: AnimationSpec | null;
  readonly durations: Durations;
  readonly stagger: number;
  readonly easeCss: string;
  readonly curve: [number, number][];
  readonly easing: { title: string; body: string };
  readonly enter: Pose;
  /** `null` for the style's own motion: overlays use the components' fade and zoom. */
  readonly overlay: Pose | null;
  readonly wipe: Wipe;
  readonly glitch: number;
  readonly press: { readonly scale: number; readonly y: number; readonly rotate: number };
  readonly lift: number;
}

export function modelFromSpec(spec: AnimationSpec): MotionModel {
  const d = spec.duration;
  return {
    name: spec.name,
    source: "preset",
    spec,
    durations: {
      instant: Math.round(d * 0.35),
      fast: Math.round(d * 0.55),
      base: d,
      slow: Math.round(d * 1.4),
      slower: Math.round(d * 2),
    },
    stagger: spec.stagger,
    easeCss: animationVars(spec)["--motion-ease-enter"] ?? "ease",
    curve: sampleEasing(spec.easing),
    easing: describeEasing(spec.easing),
    enter: { opacity: 0, ...spec.enter },
    overlay: { opacity: 0, ...spec.overlay },
    wipe: spec.wipe ?? "none",
    glitch: spec.glitch ?? 0,
    press: { scale: spec.press?.scale ?? 0.97, y: spec.press?.y ?? 0, rotate: spec.press?.rotate ?? 0 },
    lift: spec.lift ?? 2,
  };
}

const KEYWORD_CURVES: Record<string, [number, number, number, number]> = {
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1],
  linear: [0, 0, 1, 1],
};

/** A computed CSS easing (keyword, `cubic-bezier`, `steps`, `linear()`) as points and words. */
export function readCssEasing(css: string): { curve: [number, number][]; easing: { title: string; body: string } } {
  const value = css.trim();
  const keyword = KEYWORD_CURVES[value];
  const bezier =
    keyword ??
    value
      .match(/cubic-bezier\(([^)]+)\)/)?.[1]
      ?.split(",")
      .map(Number);
  if (bezier && bezier.length === 4) {
    const easing = { type: "bezier", value: bezier as [number, number, number, number] } as const;
    return { curve: sampleEasing(easing), easing: describeEasing(easing) };
  }
  const steps = value.match(/steps\((\d+)/)?.[1];
  if (steps) {
    const easing = { type: "steps", count: Number(steps) } as const;
    return { curve: sampleEasing(easing), easing: describeEasing(easing) };
  }
  const linear = value.match(/linear\((.+)\)/)?.[1];
  if (linear) {
    const tokens = linear.split(",").map((t) => t.trim().split(/\s+/));
    const curve = tokens.map(([v, at], i): [number, number] => [
      at?.endsWith("%") ? Number.parseFloat(at) / 100 : i / Math.max(1, tokens.length - 1),
      Number(v),
    ]);
    const overshoot = curve.some(([, y]) => y > 1.001);
    return {
      curve,
      easing: {
        title: "Sampled spring",
        body: overshoot
          ? "A spring drawn point by point: it passes rest a little and settles."
          : "A spring drawn point by point: quick, then a soft settle.",
      },
    };
  }
  return readCssEasing("ease");
}

const ms = (v: string | undefined) => {
  const n = Number.parseFloat(v ?? "0");
  return v?.trim().endsWith("ms") ? n : n * 1000;
};

/** The style's own motion roles, measured on a hidden probe carrying `data-skin`. */
export function useStyleMotion(skin: string, enabled: boolean): MotionModel | null {
  const [model, setModel] = useState<MotionModel | null>(null);
  useLayoutEffect(() => {
    if (!enabled) return;
    const probe = document.createElement("div");
    probe.setAttribute("data-skin", skin);
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;inset:0 auto auto 0";
    const a = document.createElement("div");
    a.style.cssText =
      "transition-property:opacity,opacity,opacity,opacity,opacity;" +
      "transition-duration:var(--motion-duration-instant),var(--motion-duration-fast),var(--motion-duration-base),var(--motion-duration-slow),var(--motion-duration-slower);" +
      "transition-delay:var(--motion-stagger);transition-timing-function:var(--motion-ease-enter);" +
      "width:var(--motion-distance);height:var(--motion-lift);opacity:var(--motion-scale-enter)";
    const b = document.createElement("div");
    b.style.cssText = "opacity:var(--motion-press-scale)";
    probe.append(a, b);
    document.body.append(probe);
    const ca = getComputedStyle(a);
    const [instant, fast, base, slow, slower] = ca.transitionDuration.split(",").map(ms);
    const easeCss = ca.transitionTimingFunction.split(/,(?![^(]*\))/)[0] ?? "ease";
    const { curve, easing } = readCssEasing(easeCss);
    const distance = Number.parseFloat(ca.width) || 0;
    const next: MotionModel = {
      name: "As styled",
      source: "style",
      spec: null,
      durations: {
        instant: instant ?? 100,
        fast: fast ?? 150,
        base: base ?? 200,
        slow: slow ?? 300,
        slower: slower ?? 450,
      },
      stagger: ms(ca.transitionDelay.split(",")[0]),
      easeCss,
      curve,
      easing,
      enter: { opacity: 0, distance, scale: Number(ca.opacity) || 1 },
      overlay: null,
      wipe: "none",
      glitch: 0,
      press: { scale: Number(getComputedStyle(b).opacity) || 1, y: 0, rotate: 0 },
      lift: Number.parseFloat(ca.height) || 0,
    };
    probe.remove();
    setModel(next);
  }, [skin, enabled]);
  return enabled ? model : null;
}

/** Attributes and inline variables that make a box play `model` at `speed` (2 = twice as fast). */
export function stageVars(model: MotionModel, speed = 1): { attrs: Record<string, string>; style: CSSProperties } {
  if (model.spec) {
    return {
      attrs: { "data-animation": model.spec.id, "data-animation-kind": animationKind(model.spec) },
      style: animationVars(model.spec, speed) as CSSProperties,
    };
  }
  const d = (n: number) => `${Math.round(n / speed)}ms`;
  return {
    attrs: { "data-animation": "style", "data-animation-kind": "pose" },
    style: {
      "--motion-duration-instant": d(model.durations.instant),
      "--motion-duration-fast": d(model.durations.fast),
      "--motion-duration-base": d(model.durations.base),
      "--motion-duration-slow": d(model.durations.slow),
      "--motion-duration-slower": d(model.durations.slower),
      "--motion-stagger": d(model.stagger),
      "--anim-stagger-max": d(staggerMax(model.durations.base, model.stagger)),
      "--motion-ease-enter": model.easeCss,
      "--anim-enter-opacity": "0",
      "--anim-enter-distance": `${model.enter.distance ?? 0}px`,
      "--anim-enter-scale": String(model.enter.scale ?? 1),
      "--anim-enter-rotate": "0deg",
      "--anim-enter-rotate-x": "0deg",
      "--anim-enter-skew": "0deg",
      "--anim-enter-blur": "0px",
      "--anim-clip-from": "none",
      "--anim-clip-to": "none",
      "--anim-clip-exit": "none",
      "--anim-glitch": "0",
      "--anim-origin-fold": "50% 50%",
    } as CSSProperties,
  };
}
