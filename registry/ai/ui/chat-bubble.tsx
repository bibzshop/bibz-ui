"use client";

/**
 * Chat bubble — the floating entry point to an assistant: a round button that rests
 * in the top-right corner, can be dragged anywhere (its place survives a reload
 * with `storageKey`) and opens a chat panel on the half of the screen it is parked
 * in, expandable to fullscreen. Pulses while `busy`, shows a count `badge`.
 * `contained` keeps it inside its positioned parent instead of the viewport.
 * Props: `children` (the panel: a `Chat`), `title`, `open`/`defaultOpen`/`onOpenChange`,
 * `busy`, `badge`, `icon`, `face`, `size`, `storageKey`, `contained`, `labels`, `effect` (the
 * panel's material; inherits the global effect). In a narrow box the panel becomes a sheet
 * across the bottom.
 *
 * At rest it is the style's own button and nothing moves. While `busy` it turns liquid: a glow
 * breathes under it, its outline morphs and a sheen turns inside, each on its own period.
 */
import { AnimatePresence, motion, useMotionValue } from "motion/react";
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { ChevronDown, Maximize2, MessageCircle, Minimize2, X } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export interface Point {
  readonly x: number;
  readonly y: number;
}

interface Box {
  readonly width: number;
  readonly height: number;
}

/**
 * Keep a square element fully inside `box` with `margin` px to spare. The inner
 * `Math.max` matters: on a box narrower than the element plus its margins the
 * range inverts, and without it the clamp would push the element off the other edge.
 */
export function clampToBox(point: Point, size: number, box: Box, margin: number): Point {
  const maxX = Math.max(margin, box.width - size - margin);
  const maxY = Math.max(margin, box.height - size - margin);
  return { x: Math.min(Math.max(point.x, margin), maxX), y: Math.min(Math.max(point.y, margin), maxY) };
}

/** Narrow parse of whatever survived in storage; anything else restarts at the anchor. */
function parseStoredPoint(raw: string | null): Point | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      Number.isFinite((parsed as Point).x) &&
      Number.isFinite((parsed as Point).y)
    ) {
      return { x: (parsed as Point).x, y: (parsed as Point).y };
    }
  } catch {
    // Corrupt entry — fall through to the anchor rather than throwing on mount.
  }
  return null;
}

/**
 * Resting place of the orb: restored from storage, defaulted to the top-right
 * corner, re-clamped whenever the box resizes. `null` on the first render: the
 * anchor depends on the box's width, and a guess would paint the orb in the wrong
 * corner and then jump.
 */
function useDraggablePosition(
  areaRef: React.RefObject<HTMLElement | null>,
  { storageKey, size, margin, topOffset }: { storageKey?: string; size: number; margin: number; topOffset: number },
) {
  const [position, setPosition] = React.useState<Point | null>(null);
  const measure = React.useCallback(
    (): Box => ({ width: areaRef.current?.clientWidth ?? 0, height: areaRef.current?.clientHeight ?? 0 }),
    [areaRef],
  );

  React.useEffect(() => {
    const box = measure();
    let stored: Point | null = null;
    try {
      stored = storageKey ? parseStoredPoint(window.localStorage.getItem(storageKey)) : null;
    } catch {
      // Storage unavailable — session-only position.
    }
    const anchor = { x: Math.max(margin, box.width - size - margin), y: topOffset };
    setPosition(clampToBox(stored ?? anchor, size, box, margin));
    const onResize = () => setPosition((prev) => (prev ? clampToBox(prev, size, measure(), margin) : prev));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure, storageKey, size, margin, topOffset]);

  const commit = React.useCallback(
    (point: Point) => {
      const clamped = clampToBox(point, size, measure(), margin);
      setPosition(clamped);
      if (storageKey) {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(clamped));
        } catch {
          // Private mode / quota — the position simply does not survive reload.
        }
      }
    },
    [measure, storageKey, size, margin],
  );

  return { position, commit, measure };
}

export interface ChatBubbleLabels {
  readonly open: string;
  readonly close: string;
  readonly fullscreen: string;
  readonly exitFullscreen: string;
}

const defaultLabels: ChatBubbleLabels = {
  open: "Open assistant",
  close: "Close assistant",
  fullscreen: "Enter fullscreen",
  exitFullscreen: "Exit fullscreen",
};

export interface ChatBubbleProps {
  /** The panel's content — usually a `Chat`. Without it the orb is only a button. */
  readonly children?: React.ReactNode;
  /** The panel's heading (also its accessible name). */
  readonly title?: React.ReactNode;
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  /** Pulses the orb while the assistant answers behind a closed panel. */
  readonly busy?: boolean | undefined;
  /** Count badge (e.g. unread proposals). Rendered only when > 0. */
  readonly badge?: number | undefined;
  readonly size?: number | undefined;
  /** localStorage key for the resting place; omit for a session-only position. */
  readonly storageKey?: string | undefined;
  /** Distance of the default resting place from the top (clear your header). */
  readonly topOffset?: number | undefined;
  /** Live inside the nearest positioned parent instead of the viewport. */
  readonly contained?: boolean | undefined;
  readonly icon?: React.ReactNode | undefined;
  /** Replaces the orb's art (an avatar, a persona); drag, position and badge are unchanged. */
  readonly face?: React.ReactNode | undefined;
  readonly labels?: Partial<ChatBubbleLabels> | undefined;
  readonly className?: string | undefined;
  readonly panelClassName?: string | undefined;
  /** The panel's material; inherits the global effect. */
  readonly effect?: EffectProp | undefined;
}

const DRAG_MARGIN = 20;
/** Between the orb and its panel. */
const PANEL_GAP = 12;

export function ChatBubble({
  children,
  title = "Assistant",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  busy = false,
  badge = 0,
  size = 48,
  storageKey,
  topOffset = 76,
  contained = false,
  icon = <MessageCircle className="size-5" />,
  face,
  labels,
  className,
  panelClassName,
  effect,
}: ChatBubbleProps) {
  const fx = useActiveEffect(effect);
  const l = { ...defaultLabels, ...labels };
  const m = useMotionPreset();
  const areaRef = React.useRef<HTMLDivElement>(null);
  const [innerOpen, setInnerOpen] = React.useState(defaultOpen);
  const open = openProp ?? innerOpen;
  const setOpen = (next: boolean) => {
    setInnerOpen(next);
    onOpenChange?.(next);
  };
  const [fullscreen, setFullscreen] = React.useState(false);
  const { position, commit, measure } = useDraggablePosition(areaRef, {
    size,
    margin: DRAG_MARGIN,
    topOffset,
    ...(storageKey ? { storageKey } : {}),
  });
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  // Set by motion's own drag threshold, so a click never trips it.
  const dragged = React.useRef(false);
  const titleId = React.useId();

  React.useEffect(() => {
    if (!position) return;
    x.set(position.x);
    y.set(position.y);
  }, [position, x, y]);

  React.useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const handleDragEnd = () => {
    commit({ x: x.get(), y: y.get() });
    // Release after the click event that follows pointer-up has been swallowed.
    window.setTimeout(() => {
      dragged.current = false;
    }, 0);
  };

  // Open the panel on the half of the box the orb is parked in.
  const box = position ? measure() : { width: 0, height: 0 };
  const right = !position || position.x + size / 2 > box.width / 2;
  const top = !position || position.y + size / 2 < box.height / 2;
  // A phone-wide box: the panel is a sheet across the bottom, not a floating card.
  const narrow = position !== null && box.width > 0 && box.width < 520;
  // The panel starts where the orb ends, and grows from it.
  const clear = !position ? 0 : (top ? position.y : box.height - position.y - size) + size + PANEL_GAP;

  return (
    <div
      ref={areaRef}
      className={cn("pointer-events-none inset-0 z-40", contained ? "absolute overflow-hidden" : "fixed")}
    >
      <AnimatePresence>
        {open && children ? (
          <motion.div
            key="panel"
            role="dialog"
            aria-labelledby={titleId}
            initial={{ opacity: 0, scale: narrow ? 1 : 0.94, y: narrow ? 24 : 0 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: narrow ? 1 : 0.97, y: narrow ? 16 : 0, transition: m.transition.exit }}
            transition={m.transition.enter}
            style={
              fullscreen || narrow
                ? undefined
                : ({
                    [top ? "top" : "bottom"]: clear,
                    transformOrigin: `${right ? "right" : "left"} ${top ? "top" : "bottom"}`,
                    "--panel-room": `${Math.max(0, box.height - clear - 16)}px`,
                  } as React.CSSProperties)
            }
            className={cn(
              "pointer-events-auto absolute flex flex-col overflow-hidden shadow-overlay",
              fullscreen
                ? "inset-0 rounded-none"
                : narrow
                  ? "inset-x-0 bottom-0 h-[min(680px,calc(100%-4.5rem))] rounded-t-(--overlay-radius)"
                  : cn(
                      "h-[min(680px,var(--panel-room))] w-[min(440px,calc(100%-2.5rem))] rounded-(--overlay-radius)",
                      right ? "right-5" : "left-5",
                    ),
              panelClassName,
            )}
          >
            {/* The material lives on an inner layer: an effect's `position: relative` must not
                unpin the absolutely placed panel. */}
            <div
              {...effectProps(effect)}
              className={cn(
                "flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit] border border-line bg-surface-raised [--background:var(--surface-raised)]",
                fullscreen ? "border-0" : narrow && "border-x-0 border-b-0",
                effectClass(fx),
              )}
            >
              <header className="flex h-11 shrink-0 items-center gap-2 border-line border-b pr-1.5 pl-4 pointer-coarse:h-14">
                <h2 id={titleId} className="type-display min-w-0 flex-1 truncate text-sm">
                  {title}
                </h2>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setFullscreen((v) => !v)}
                  className="text-muted-foreground pointer-coarse:size-10"
                  aria-label={fullscreen ? l.exitFullscreen : l.fullscreen}
                >
                  {fullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setOpen(false)}
                  className="text-muted-foreground pointer-coarse:size-10"
                  aria-label={l.close}
                >
                  <X className="size-4" />
                </Button>
              </header>
              <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {position && !(open && fullscreen) ? (
        // motion only for the drag gesture; the liquid is CSS keyframes (`animate-blob-*`).
        <motion.div
          drag
          dragConstraints={areaRef}
          dragMomentum={false}
          dragElastic={0.04}
          onDragStart={() => {
            dragged.current = true;
          }}
          onDragEnd={handleDragEnd}
          style={{ x, y, width: size, height: size }}
          whileDrag={{ scale: 1.08, cursor: "grabbing" }}
          className={cn("pointer-events-auto absolute top-0 left-0 touch-none", className)}
        >
          <button
            type="button"
            aria-label={open ? l.close : badge > 0 ? `${l.open} (${badge > 9 ? "9+" : badge})` : l.open}
            aria-expanded={open}
            onClick={() => {
              if (dragged.current) return;
              setOpen(!open);
            }}
            className={cn(
              "group relative grid size-full cursor-grab place-items-center",
              "rounded-pill outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "transition-[scale] duration-base ease-standard hover:scale-104 active:scale-96 active:duration-instant",
            )}
          >
            {face ? (
              <span aria-hidden className="relative grid size-full place-items-center">
                {face}
              </span>
            ) : (
              <>
                {busy ? (
                  <span
                    aria-hidden
                    className="absolute -inset-1.5 animate-blob-glow rounded-full bg-primary/40 blur-lg [animation-duration:1.6s]"
                  />
                ) : null}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-0 overflow-hidden rounded-pill border border-(--button-line) bg-primary bg-[image:var(--button-sheen)] bg-origin-border shadow-floating",
                    busy && "animate-blob-morph",
                  )}
                >
                  {busy ? (
                    <span className="absolute -inset-1/2 animate-blob-sheen bg-[conic-gradient(from_0deg,transparent_0%,color-mix(in_oklab,var(--primary-foreground)_45%,transparent)_18%,transparent_38%,color-mix(in_oklab,var(--primary-foreground)_25%,transparent)_62%,transparent_85%)] opacity-60" />
                  ) : null}
                </span>
                {/* Open, it says what a press does: put the panel away. */}
                <span
                  key={open ? "close" : "open"}
                  className="relative inline-flex animate-pop-in text-primary-foreground"
                >
                  {open && children ? <ChevronDown className="size-5" /> : icon}
                </span>
              </>
            )}

            {badge > 0 && !open ? (
              <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-(--badge-radius) bg-destructive-fill px-1 font-medium text-2xs text-destructive-foreground tabular-nums leading-none ring-2 ring-background">
                {badge > 9 ? "9+" : badge}
              </span>
            ) : null}
          </button>
        </motion.div>
      ) : null}
    </div>
  );
}
