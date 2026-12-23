"use client";
/**
 * NumberRoll — an odometer for figures. Each digit is its own column that
 * rolls in the direction the number moved (up rolls 9 on to 0, never back
 * through 8…1); unchanged digits stay still; new places slide open and lost
 * places fold away, so 999 → 1,000 opens a separator and a digit. Pure CSS
 * transitions, tabular figures, the full value in a screen-reader node.
 *
 * Props: `value`, `format` (Intl options: currency, percent, compact,
 * decimals…), `locale`, `prefix`, `suffix`, `from` (rolls from it on first
 * view), `trigger` ("view" | "mount"), `duration` (ms), `direction`
 * ("auto" | "up" | "down").
 *
 *   <NumberRoll value={total} format={{ style: "currency", currency: "EUR" }} from={0} />
 */
import * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";
import { useReducedMotion, watchView } from "@/registry/motion/lib/view";

/** Turns of 0–9 on a wheel: one either side of the one at rest. */
const COPIES = 3;
const MIDDLE = 1;
/** The style's own: a soft wheel goes a little too far and comes back, a stepped one clicks round. */
const ROLL_EASE = "var(--nerve-ease-pop, cubic-bezier(0.16, 1, 0.3, 1))";
const FOLD_EASE = "var(--motion-ease-enter, cubic-bezier(0.16, 1, 0.3, 1))";

type Direction = "auto" | "up" | "down";

export interface NumberRollProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children" | "prefix"> {
  value: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  /** Rolls from this value the first time the number is shown. */
  from?: number;
  trigger?: "view" | "mount";
  /** Roll duration, ms. Default: the style's slower duration × 1.4. */
  duration?: number;
  direction?: Direction;
}

interface Glyph {
  key: string;
  char: string;
  digit: boolean;
  /** Slides open when mounted (false for the first render). */
  enter: boolean;
  leaving: boolean;
}

/** Keys glyphs by their place counted from the right, so units stay units. */
function toGlyphs(text: string, enter: boolean): Glyph[] {
  const chars = [...text];
  let digits = 0;
  let others = 0;
  const out: Glyph[] = [];
  for (let i = chars.length - 1; i >= 0; i--) {
    const char = chars[i] as string;
    const digit = char >= "0" && char <= "9";
    const key = digit ? `d${digits++}` : `s${others++}${char}`;
    out.unshift({ key, char, digit, enter, leaving: false });
  }
  return out;
}

function mergeGlyphs(prev: Glyph[], next: Glyph[]): Glyph[] {
  const nextKeys = new Set(next.map((g) => g.key));
  const merged = [...next];
  prev.forEach((g, index) => {
    if (nextKeys.has(g.key) || g.leaving) return;
    merged.splice(Math.min(index, merged.length), 0, { ...g, leaving: true });
  });
  return merged;
}

function useInView<T extends Element>(enabled: boolean) {
  const ref = React.useRef<T>(null);
  const [seen, setSeen] = React.useState(!enabled);
  React.useEffect(() => {
    if (seen || !ref.current || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    return watchView(ref.current, 0.4, (visible) => {
      if (visible) setSeen(true);
    });
  }, [seen]);
  return [ref, seen] as const;
}

function DigitColumn({
  digit,
  direction,
  duration,
  animate,
}: {
  digit: number;
  direction: "up" | "down";
  duration: number;
  animate: boolean;
}) {
  const [pos, setPos] = React.useState(MIDDLE * 10 + digit);
  const [moving, setMoving] = React.useState(false);
  const last = React.useRef(digit);

  React.useLayoutEffect(() => {
    const from = last.current;
    if (from === digit) return;
    last.current = digit;
    if (!animate) {
      setMoving(false);
      setPos(MIDDLE * 10 + digit);
      return;
    }
    const step = direction === "up" ? (digit - from + 10) % 10 : -((from - digit + 10) % 10);
    setMoving(true);
    // Values that change faster than the roll pile up: past the end of the wheel, the same digit a turn back.
    setPos((p) => {
      const next = p + step;
      return next < 0 ? next + 10 : next >= COPIES * 10 ? next - 10 : next;
    });
  }, [digit, direction, animate]);

  return (
    <span
      // The edges of the wheel fade only while it turns: at rest a tall figure keeps its head and feet.
      className={cn(
        "relative inline-block overflow-clip",
        moving && "[mask-image:linear-gradient(transparent,black_18%,black_82%,transparent)]",
      )}
      aria-hidden
    >
      <span className="invisible">0</span>
      <span
        className="absolute inset-x-0 top-0 flex flex-col items-center"
        style={{
          transform: `translateY(calc(${-pos} * 1lh))`,
          transition: moving ? `transform ${duration}ms ${ROLL_EASE}` : "none",
        }}
        onTransitionEnd={() => {
          setMoving(false);
          setPos(MIDDLE * 10 + last.current);
        }}
      >
        {Array.from({ length: COPIES * 10 }, (_, i) => (
          <span key={i} className="h-[1lh]">
            {i % 10}
          </span>
        ))}
      </span>
    </span>
  );
}

function GlyphSlot({
  glyph,
  duration,
  animate,
  direction,
  onGone,
}: {
  glyph: Glyph;
  duration: number;
  animate: boolean;
  direction: "up" | "down";
  onGone: (key: string) => void;
}) {
  const [open, setOpen] = React.useState(!animate || !glyph.enter);
  React.useEffect(() => {
    if (open) return;
    const id = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(id);
  }, [open]);

  React.useEffect(() => {
    if (!glyph.leaving) return;
    if (!animate) {
      onGone(glyph.key);
      return;
    }
    const id = window.setTimeout(() => onGone(glyph.key), duration * 0.6);
    return () => window.clearTimeout(id);
  }, [glyph.leaving, glyph.key, animate, duration, onGone]);

  const shown = open && !glyph.leaving;
  return (
    <span
      data-slot="number-roll-glyph"
      className="inline-grid"
      style={{
        gridTemplateColumns: shown ? "1fr" : "0fr",
        opacity: shown ? 1 : 0,
        transition: animate
          ? `grid-template-columns ${duration * 0.6}ms ${FOLD_EASE}, opacity ${duration * 0.4}ms ${FOLD_EASE}`
          : "none",
      }}
    >
      <span className="min-w-0 overflow-hidden">
        {glyph.digit ? (
          <DigitColumn digit={Number(glyph.char)} direction={direction} duration={duration} animate={animate} />
        ) : (
          <span aria-hidden className="whitespace-pre">
            {glyph.char}
          </span>
        )}
      </span>
    </span>
  );
}

export function NumberRoll({
  value,
  format,
  locale,
  prefix,
  suffix,
  from,
  trigger = "view",
  duration: durationProp,
  direction = "auto",
  className,
  ...props
}: NumberRollProps) {
  const { duration: roles } = useMotionPreset();
  const duration = durationProp ?? Math.round(roles.slower * 1400);
  const formatKey = JSON.stringify(format ?? {});
  // biome-ignore lint/correctness/useExhaustiveDependencies: `format` is compared by value.
  const formatter = React.useMemo(() => new Intl.NumberFormat(locale, format), [locale, formatKey]);
  const [ref, seen] = useInView<HTMLSpanElement>(from !== undefined && trigger === "view");

  const reduced = useReducedMotion(ref);
  const shownValue = from !== undefined && !seen ? from : value;
  const text = formatter.format(shownValue);
  const previous = React.useRef(shownValue);
  const resolved: "up" | "down" = direction === "auto" ? (shownValue >= previous.current ? "up" : "down") : direction;

  const [glyphs, setGlyphs] = React.useState(() => toGlyphs(text, false));
  const [lastText, setLastText] = React.useState(text);
  if (lastText !== text) {
    setLastText(text);
    setGlyphs((prev) => mergeGlyphs(prev, toGlyphs(text, true)));
  }
  React.useEffect(() => {
    previous.current = shownValue;
  }, [shownValue]);

  const drop = React.useCallback((key: string) => {
    setGlyphs((prev) => prev.filter((g) => !(g.key === key && g.leaving)));
  }, []);

  const animate = !reduced;
  return (
    <span
      ref={ref}
      data-slot="number-roll"
      className={cn("inline-flex items-baseline whitespace-nowrap tabular-nums", className)}
      {...props}
    >
      <span className="sr-only">{formatter.format(value)}</span>
      {prefix != null && <span aria-hidden>{prefix}</span>}
      {/* A number reads left to right on a right-to-left page too. */}
      <span aria-hidden dir="ltr" className="inline-flex">
        {glyphs.map((glyph) => (
          <GlyphSlot
            key={glyph.key}
            glyph={glyph}
            duration={duration}
            animate={animate}
            direction={resolved}
            onGone={drop}
          />
        ))}
      </span>
      {suffix != null && <span aria-hidden>{suffix}</span>}
    </span>
  );
}
