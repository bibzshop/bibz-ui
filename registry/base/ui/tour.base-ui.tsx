"use client";

/**
 * Tour — a guided tour: each step points at an element (a ref, a CSS selector or a function),
 * dims the page around it and shows a card beside it, positioned by `popover`, connected by
 * an optional animated dashed SVG leader line.
 * Props: `steps` (`{ target?, title, content?, side?, align? }[]`; no target or a missing one
 * centres the card), `open` / `defaultOpen` / `onOpenChange`, `step` / `defaultStep` /
 * `onStepChange`, `onComplete`, `onSkip`, `spotlight` (dim around the target), `showLine`
 * (animated dashed SVG connector from target edge to card, default true when a target exists),
 * `padding` (around the target, px), `labels`, `className` (the card).
 * Keyboard: Escape skips, ← and → move between steps; focus goes to the card at each step and
 * back to where it was when the tour ends. Scrolling to a target follows reduced motion.
 * Parts: Tour, TourSpotlight (the dimmed cut-out, usable alone), TourLine (the dashed SVG
 * connector, usable alone), useTour (step, count, next, back, skip: for custom step content).
 *
 * Base UI twin of `tour.tsx` (docs/primitives.md): the card is the library's `Popover`, anchored
 * to a fixed box kept over the target (Radix anchors to the target itself, a virtual element).
 */
import { motion } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";

import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { Button } from "@/registry/base/ui/button";
import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";
import { XIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

export type TourTarget = React.RefObject<Element | null> | string | (() => Element | null);

export interface TourStep {
  /** What to point at. None, or not found: the card is centred. */
  target?: TourTarget;
  title: React.ReactNode;
  content?: React.ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
}

interface TourContextValue {
  step: number;
  count: number;
  next: () => void;
  back: () => void;
  skip: () => void;
}

const TourContext = React.createContext<TourContextValue | null>(null);

/** The tour's state and moves, for content inside a step. */
function useTour() {
  const ctx = React.useContext(TourContext);
  if (!ctx) throw new Error("useTour must be used inside a <Tour> step.");
  return ctx;
}

function resolveTarget(target: TourTarget | undefined): Element | null {
  if (!target || typeof document === "undefined") return null;
  if (typeof target === "string") return document.querySelector(target);
  if (typeof target === "function") return target();
  return target.current;
}

/** The target's box, kept in sync with scroll, resize and layout changes. */
function useRect(el: Element | null) {
  const [rect, setRect] = React.useState<DOMRect | null>(null);
  React.useLayoutEffect(() => {
    if (!el) {
      setRect(null);
      return;
    }
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setRect(el.getBoundingClientRect()));
    };
    setRect(el.getBoundingClientRect());
    const observer = new ResizeObserver(update);
    observer.observe(el);
    // The card changes place without changing size: its positioner writes it in a style.
    const moved = new MutationObserver(update);
    if (el.parentElement) moved.observe(el.parentElement, { attributes: true, attributeFilter: ["style"] });
    el.addEventListener("transitionend", update);
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      moved.disconnect();
      el.removeEventListener("transitionend", update);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [el]);
  return rect;
}

/**
 * A cut-out around `rect` with the scrim everywhere else, and a transparent layer that keeps the
 * page from being clicked while the tour runs. Without a rect, the scrim covers everything.
 */
function TourSpotlight({
  rect,
  padding = 6,
  className,
  ...props
}: React.ComponentProps<"div"> & { rect: DOMRect | null; padding?: number }) {
  if (typeof document === "undefined") return null;
  // In a portal: `fixed` must be relative to the viewport, not to a transformed ancestor.
  return createPortal(
    <div data-slot="tour-spotlight" aria-hidden className="fixed inset-0 z-50" {...props}>
      {rect ? (
        <div
          className={cn(
            "absolute rounded-(--field-radius) ring-1 ring-primary/40 shadow-[0_0_0_100vmax_var(--color-scrim)] transition-[top,left,width,height,opacity] duration-(--nerve-trail) ease-(--nerve-ease-lead) will-change-[top,left,width,height] motion-reduced:transition-none",
            className,
          )}
          style={{
            top: rect.top - padding,
            left: rect.left - padding,
            width: rect.width + padding * 2,
            height: rect.height + padding * 2,
          }}
        />
      ) : (
        <div className={cn("absolute inset-0 bg-scrim transition-opacity duration-base ease-standard", className)} />
      )}
    </div>,
    document.body,
  );
}

/** Where a line leaves one range and reaches the other: straight across when they face each other. */
function facing(a1: number, a2: number, b1: number, b2: number): [number, number] {
  const from = Math.max(a1, b1);
  const to = Math.min(a2, b2);
  if (from <= to) return [(from + to) / 2, (from + to) / 2];
  return a2 < b1 ? [a2, b1] : [a1, b2];
}

/** Animated dashed SVG connector with an endpoint dot between the target's nearest edge and the tour card. */
function TourLine({
  targetRect,
  cardRect,
  padding = 6,
  stepKey,
}: {
  targetRect: DOMRect | null;
  cardRect: DOMRect | null;
  padding?: number;
  stepKey?: string | number;
}) {
  const m = useMotionPreset();
  if (typeof document === "undefined" || !targetRect || !cardRect) return null;
  if (targetRect.width <= 0 || targetRect.height <= 0 || cardRect.width <= 0 || cardRect.height <= 0) return null;

  const tLeft = targetRect.left - padding;
  const tRight = targetRect.right + padding;
  const tTop = targetRect.top - padding;
  const tBottom = targetRect.bottom + padding;
  const tx = (tLeft + tRight) / 2;
  const ty = (tTop + tBottom) / 2;

  const cx = (cardRect.left + cardRect.right) / 2;
  const cy = (cardRect.top + cardRect.bottom) / 2;

  const dx = cx - tx;
  const dy = cy - ty;

  let x1: number;
  let y1: number;
  let x2: number;
  let y2: number;
  let d: string;

  // Beside the target, or above and below it: what counts is the gap, not the centres.
  if (cardRect.left >= tRight || cardRect.right <= tLeft) {
    const right = dx >= 0;
    x1 = right ? tRight : tLeft;
    x2 = right ? cardRect.left : cardRect.right;
    [y1, y2] = facing(tTop + 6, tBottom - 6, cardRect.top + 12, cardRect.bottom - 12);
    const mx = (x1 + x2) / 2;
    d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
  } else {
    const below = dy >= 0;
    [x1, x2] = facing(tLeft + 6, tRight - 6, cardRect.left + 12, cardRect.right - 12);
    y1 = below ? tBottom : tTop;
    y2 = below ? cardRect.top : cardRect.bottom;
    const my = (y1 + y2) / 2;
    d = `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
  }

  if (Math.hypot(x2 - x1, y2 - y1) < 2) return null;

  return createPortal(
    <svg
      data-slot="tour-line"
      aria-hidden
      className="pointer-events-none fixed inset-0 z-50 size-full overflow-visible text-primary"
    >
      <motion.path
        key={`path-${stepKey ?? ""}`}
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 4"
        strokeLinecap="round"
        initial={m.reduced ? { opacity: 1 } : { pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 0.9 }}
        transition={m.reduced ? { duration: 0 } : m.transition.base}
      />
      <motion.circle
        key={`halo-${stepKey ?? ""}`}
        cx={x1}
        cy={y1}
        r={5}
        fill="currentColor"
        initial={m.reduced ? { opacity: 0.2 } : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 0.2 }}
        transition={m.reduced ? { duration: 0 } : m.spring.snappy}
      />
      <motion.circle
        key={`dot-${stepKey ?? ""}`}
        cx={x1}
        cy={y1}
        r={2.5}
        fill="currentColor"
        initial={m.reduced ? { opacity: 1 } : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={m.reduced ? { duration: 0 } : m.spring.snappy}
      />
    </svg>,
    document.body,
  );
}

function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (value: T) => void) {
  const [inner, setInner] = React.useState(defaultValue);
  const current = value === undefined ? inner : value;
  const set = React.useCallback(
    (next: T) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

export interface TourProps {
  steps: readonly TourStep[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  /** "Done" on the last step. */
  onComplete?: () => void;
  /** "Skip", the close button or Escape. */
  onSkip?: (step: number) => void;
  spotlight?: boolean;
  /** Dashed SVG connector line from the target's nearest edge to the tour card. */
  showLine?: boolean;
  /** Space around the target, px. */
  padding?: number;
  labels?: Partial<Record<"next" | "back" | "done" | "skip" | "close", string>>;
  /** The card. */
  className?: string;
}

function Tour({
  steps,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  onComplete,
  onSkip,
  spotlight = true,
  showLine = true,
  padding = 6,
  labels,
  className,
}: TourProps) {
  const t = { next: "Next", back: "Back", done: "Done", skip: "Skip", close: "Close tour", ...labels };
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const [stepIndex, setStep] = useControllable(stepProp, defaultStep, onStepChange);
  const count = steps.length;
  const index = Math.min(Math.max(stepIndex, 0), Math.max(count - 1, 0));
  const current = steps[index];
  const { reduced } = useMotionPreset();

  // Resolved after mount and on every step: a selector's element may appear later.
  const [target, setTarget] = React.useState<Element | null>(null);
  React.useLayoutEffect(() => {
    setTarget(open ? resolveTarget(current?.target) : null);
  }, [open, current]);
  const rect = useRect(target);

  React.useEffect(() => {
    target?.scrollIntoView({ block: "center", inline: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [target, reduced]);

  // Focus: the card at each step, then back to where it was when the tour closes.
  const card = React.useRef<HTMLDivElement | null>(null);
  const [cardEl, setCardEl] = React.useState<HTMLDivElement | null>(null);
  const setCardRef = React.useCallback((node: HTMLDivElement | null) => {
    card.current = node;
    setCardEl(node);
  }, []);
  const cardRect = useRect(open && target ? cardEl : null);

  const returnTo = React.useRef<HTMLElement | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: refocus the card on every step.
  React.useEffect(() => {
    if (!open) return;
    if (!returnTo.current && document.activeElement instanceof HTMLElement) returnTo.current = document.activeElement;
    const frame = requestAnimationFrame(() => card.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open, index]);
  React.useEffect(() => {
    if (open || !returnTo.current) return;
    returnTo.current.focus({ preventScroll: true });
    returnTo.current = null;
  }, [open]);

  const close = React.useCallback(() => setOpen(false), [setOpen]);
  const ctx = React.useMemo<TourContextValue>(
    () => ({
      step: index,
      count,
      next: () => {
        if (index < count - 1) setStep(index + 1);
        else {
          onComplete?.();
          close();
        }
      },
      back: () => {
        if (index > 0) setStep(index - 1);
      },
      skip: () => {
        onSkip?.(index);
        close();
      },
    }),
    [index, count, setStep, onComplete, onSkip, close],
  );

  const titleId = React.useId();
  const bodyId = React.useId();
  if (!open || !current) return null;
  const last = index === count - 1;
  // Beside its target there is no room for a card on a phone: it goes under it.
  const beside = current.side === "left" || current.side === "right";
  const side = target && !(beside && window.innerWidth < 640) ? (current.side ?? "bottom") : "bottom";

  return (
    <TourContext.Provider value={ctx}>
      {spotlight ? <TourSpotlight rect={target ? rect : null} padding={padding} /> : null}
      {showLine && target ? <TourLine targetRect={rect} cardRect={cardRect} padding={padding} stepKey={index} /> : null}
      <Popover open>
        {/* A fixed box over the target (no target: a point a third down the viewport, so the card
            sits near the middle), in the body so no transformed ancestor moves it. */}
        {typeof document === "undefined"
          ? null
          : createPortal(
              <PopoverAnchor
                aria-hidden
                className="pointer-events-none fixed"
                style={
                  target && rect
                    ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
                    : { top: "33.333vh", left: "50vw", width: 0, height: 0 }
                }
              />,
              document.body,
            )}
        <PopoverContent
          ref={setCardRef}
          data-slot="tour"
          tabIndex={-1}
          aria-labelledby={titleId}
          aria-describedby={current.content ? bodyId : undefined}
          side={side}
          align={target ? (current.align ?? "center") : "center"}
          sideOffset={target ? padding + 14 : 0}
          collisionPadding={12}
          className={cn("flex w-80 max-w-[calc(100vw-1.5rem)] flex-col gap-3 focus-visible:outline-none", className)}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={() => ctx.skip()}
          onKeyDown={(event) => {
            const target = event.target as HTMLElement;
            if (target.closest("input, textarea, [contenteditable]")) return;
            if (event.key === "ArrowRight") ctx.next();
            else if (event.key === "ArrowLeft") ctx.back();
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div id={titleId} data-slot="tour-title" className="font-medium text-balance">
              {current.title}
            </div>
            <button
              type="button"
              aria-label={t.close}
              title={t.close}
              onClick={ctx.skip}
              className="-mt-1 -mr-1 inline-flex size-6 shrink-0 items-center justify-center rounded-(--button-radius) text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4"
            >
              <XIcon aria-hidden />
            </button>
          </div>
          {current.content ? (
            <div id={bodyId} data-slot="tour-content" className="-mt-2 text-sm text-pretty text-muted-foreground">
              {current.content}
            </div>
          ) : null}
          <div data-slot="tour-footer" className="flex items-center justify-between gap-3 pt-1">
            <div data-slot="tour-progress" className="relative flex items-center gap-1.5">
              <span className="sr-only">
                Step {index + 1} of {count}
              </span>
              <SelectionMark
                data-slot="tour-progress-mark"
                active="[data-active]"
                follow={false}
                className="rounded-pill bg-primary"
              />
              {steps.map((s, i) => (
                <span
                  key={i}
                  aria-hidden
                  data-active={i === index || undefined}
                  className="size-1.5 rounded-pill bg-muted-foreground/30"
                  title={typeof s.title === "string" ? s.title : undefined}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {index === 0 && !last ? (
                <Button size="sm" variant="ghost" onClick={ctx.skip}>
                  {t.skip}
                </Button>
              ) : index > 0 ? (
                <Button size="sm" variant="ghost" onClick={ctx.back}>
                  {t.back}
                </Button>
              ) : null}
              <Button size="sm" onClick={ctx.next}>
                {last ? t.done : t.next}
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </TourContext.Provider>
  );
}

export { Tour, TourLine, TourSpotlight, useTour };
