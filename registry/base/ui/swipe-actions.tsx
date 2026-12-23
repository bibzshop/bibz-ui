"use client";

/**
 * SwipeActions — a list row that reveals actions on a horizontal swipe: touch,
 * mouse drag or two-finger trackpad. Two steps: a first swipe stops at the
 * notch and shows the plates (each a button); a second swipe the same way, past
 * the threshold, runs the side's first action. Without a gesture: the "more"
 * menu, Shift+←/→ on the focused row to open a side, Esc to close. The result
 * is announced in a polite live region. One row open at a time.
 *
 * Props: `actions` (`{ value, label, icon?, side: "start" | "end", tone? }[]`;
 * `end` is revealed by swiping left; the first of a side is the one a full
 * swipe runs), `onAction(value)` (may return a promise: the row waits, then
 * closes), `menu` (default true: a "more" button in the row), `announce(action)`
 * (default `"<label> done"`), `labels`, `disabled`, `asChild` (render as your `li`).
 * Tones: `neutral` (default), `primary`, `info`, `success`, `warning`, `danger`.
 *
 * Parts: SwipeActions, SwipeActionsContent (the sliding part; the root wraps its
 * children in one), SwipeActionsPlates, SwipeActionsMenu. The gesture model is
 * `lib/swipe-model.ts`.
 *
 *   <SwipeActions actions={[{ value: "archive", label: "Archive", icon: <Archive />, side: "end" }]} onAction={run}>…</SwipeActions>
 *
 * From Maestro (`sidebar/use-swipe.ts`, `swipe-model.ts`, `swipe-plate.tsx`,
 * `swipe-announcer.tsx`): the two-step rule, the axis detection, the trackpad
 * inertia filter, cancel on pointercancel/blur, the double-fire lock. Its inline
 * confirmation, store and i18n are left out; several actions per side are new.
 */
import { cva } from "class-variance-authority";
import * as React from "react";
import {
  detectAxis,
  displayOffset,
  feedWheel,
  isSecondStep,
  newWheelTrack,
  plateLook,
  releaseOutcome,
  SWIPE_PLATE,
  type SwipeAxis,
  type SwipeDirection,
  type SwipeReveal,
  type SwipeSource,
  WHEEL_QUIET_MS,
} from "@/registry/base/lib/swipe-model";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Ellipsis } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type SwipeActionTone = "neutral" | "primary" | "info" | "success" | "warning" | "danger";

export interface SwipeAction {
  value: string;
  label: string;
  icon?: React.ReactNode;
  side: "start" | "end";
  tone?: SwipeActionTone;
}

const plateVariants = cva(
  "flex h-full min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden px-1 text-xs font-medium whitespace-nowrap outline-none transition-[background-color,color,flex-grow] duration-fast focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      tone: {
        neutral: "bg-muted text-foreground data-armed:bg-inverse data-armed:text-inverse-foreground",
        primary: "bg-primary/15 text-primary data-armed:bg-primary data-armed:text-primary-foreground",
        info: "bg-info/15 text-info data-armed:bg-info data-armed:text-info-foreground",
        success: "bg-success/15 text-success data-armed:bg-success data-armed:text-success-foreground",
        warning: "bg-warning/20 text-warning data-armed:bg-warning data-armed:text-warning-foreground",
        danger:
          "bg-destructive/15 text-destructive data-armed:bg-destructive-fill data-armed:text-destructive-foreground",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

/* ── one open row at a time ───────────────────────────────────────────── */

let openRow: string | null = null;
const openListeners = new Set<() => void>();
const setOpenRow = (key: string | null) => {
  openRow = key;
  for (const listener of openListeners) listener();
};
const subscribeOpen = (listener: () => void) => {
  openListeners.add(listener);
  return () => {
    openListeners.delete(listener);
  };
};
// The trackpad's momentum must not pass from a closed row to its neighbour.
const wheelTail = { active: false, track: newWheelTrack() };

/* ── the gesture ──────────────────────────────────────────────────────── */

const CLICK_GRACE_MS = 80;
const TOUCH_LONG_PRESS_MS = 500;

interface Gesture {
  source: SwipeSource;
  axis: SwipeAxis;
  startX: number;
  startY: number;
  base: number;
  pointerId: number;
  samples: { t: number; x: number }[];
}

function velocityOf(samples: readonly { t: number; x: number }[]): number {
  const last = samples[samples.length - 1];
  const first = samples.find((sample) => last !== undefined && last.t - sample.t <= 100);
  if (last === undefined || first === undefined || last.t === first.t) return 0;
  return ((last.x - first.x) / (last.t - first.t)) * 1000;
}

function useSwipe({
  reveal,
  disabled,
  onFire,
}: {
  reveal: SwipeReveal;
  disabled: boolean;
  onFire(direction: SwipeDirection): Promise<void>;
}) {
  const key = React.useId();
  const ref = React.useRef<HTMLElement | null>(null);
  const elastic = !useMotionPreset().reduced;
  const [rest, setRest] = React.useState(0);
  const [live, setLive] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const [gestureBase, setGestureBase] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const firing = React.useRef(false);
  const restRef = React.useRef(0);
  const gesture = React.useRef<Gesture | null>(null);
  const wheel = React.useRef({ lastAt: 0, sx: 0, sy: 0, axis: "pending" as SwipeAxis, base: 0 });
  const wheelTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const suppressClick = React.useRef(false);
  const latest = React.useRef({ reveal, disabled, onFire, elastic });
  latest.current = { reveal, disabled, onFire, elastic };
  const heldWidth = React.useRef<number | undefined>(undefined);
  const widthOf = React.useCallback(() => heldWidth.current ?? ref.current?.offsetWidth ?? 0, []);

  const setRestOffset = React.useCallback(
    (value: number) => {
      restRef.current = value;
      setRest(value);
      setLive(value);
      if (value !== 0) setOpenRow(key);
      else if (openRow === key) setOpenRow(null);
    },
    [key],
  );
  const reset = React.useCallback(() => {
    wheelTail.active = false;
    setRestOffset(0);
  }, [setRestOffset]);
  const openSide = React.useCallback(
    (direction: SwipeDirection) => {
      const notch = latest.current.reveal[direction];
      if (notch > 0) setRestOffset(direction === "left" ? -notch : notch);
    },
    [setRestOffset],
  );

  const fire = React.useCallback(
    (direction: SwipeDirection) => {
      if (firing.current) return;
      firing.current = true;
      setBusy(true);
      const width = widthOf();
      setRestOffset(direction === "left" ? -width : width);
      void Promise.resolve()
        .then(() => latest.current.onFire(direction))
        .finally(() => {
          firing.current = false;
          setBusy(false);
          if (ref.current?.isConnected) reset();
        });
    },
    [reset, setRestOffset, widthOf],
  );

  const release = React.useCallback(
    (offset: number, velocity: number, base: number) => {
      const outcome = releaseOutcome(offset, velocity, widthOf(), latest.current.reveal, base);
      if (outcome === "open") openSide(offset < 0 ? "left" : "right");
      else if (outcome === "close") reset();
      else fire(offset < 0 ? "left" : "right");
    },
    [fire, openSide, reset, widthOf],
  );

  // A cancelled drag (pointercancel, lost capture, blur) goes back where it started; it never fires.
  const endPointer = React.useCallback(
    (pointerId: number, x: number, cancelled: boolean) => {
      const g = gesture.current;
      if (g === null || g.pointerId !== pointerId) return;
      gesture.current = null;
      if (g.axis !== "horizontal") return;
      setDragging(false);
      const width = widthOf();
      heldWidth.current = undefined;
      if (cancelled) {
        if (g.base === 0) reset();
        else setRestOffset(g.base);
        return;
      }
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      }, CLICK_GRACE_MS);
      const offset = displayOffset(
        g.base + (x - g.startX),
        width,
        latest.current.reveal,
        latest.current.elastic,
        g.base,
      );
      release(offset, velocityOf(g.samples), g.base);
    },
    [release, reset, setRestOffset, widthOf],
  );

  const movePointer = React.useCallback(
    (pointerId: number, clientX: number, clientY: number, timeStamp: number) => {
      const g = gesture.current;
      if (g === null || g.pointerId !== pointerId) return;
      const dx = clientX - g.startX;
      const dy = clientY - g.startY;
      if (g.axis === "pending") {
        // A touch held still is a long press (the context menu), not a drag.
        const heldFor = timeStamp - (g.samples[0]?.t ?? timeStamp);
        if (g.source === "touch" && heldFor > TOUCH_LONG_PRESS_MS) {
          gesture.current = null;
          return;
        }
        g.axis = detectAxis(g.source, dx, dy);
        if (g.axis === "vertical") gesture.current = null;
        if (g.axis === "horizontal") {
          try {
            ref.current?.setPointerCapture?.(pointerId);
          } catch {
            // The pointer already ended: the window listener catches the end.
          }
          heldWidth.current = ref.current?.offsetWidth ?? 0;
          setGestureBase(g.base);
          setDragging(true);
        }
      }
      if (g.axis !== "horizontal") return;
      g.samples.push({ t: timeStamp, x: clientX });
      if (g.samples.length > 40) g.samples.shift();
      setLive(displayOffset(g.base + dx, widthOf(), latest.current.reveal, latest.current.elastic, g.base));
    },
    [widthOf],
  );

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || latest.current.disabled || firing.current) return;
    if ((event.target as Element).closest("[data-swipe-ignore]") !== null) return;
    suppressClick.current = false;
    gesture.current = {
      source: event.pointerType === "touch" ? "touch" : "mouse",
      axis: "pending",
      startX: event.clientX,
      startY: event.clientY,
      base: restRef.current,
      pointerId: event.pointerId,
      samples: [{ t: event.timeStamp, x: event.clientX }],
    };
  };

  React.useEffect(() => {
    const onWindowMove = (event: PointerEvent) => {
      if (gesture.current?.pointerId === event.pointerId) {
        movePointer(event.pointerId, event.clientX, event.clientY, event.timeStamp);
      }
    };
    const onWindowEnd = (event: PointerEvent) =>
      endPointer(event.pointerId, event.clientX, event.type === "pointercancel");
    const onBlur = () => {
      const g = gesture.current;
      if (g !== null) endPointer(g.pointerId, g.startX, true);
    };
    window.addEventListener("pointermove", onWindowMove);
    window.addEventListener("pointerup", onWindowEnd);
    window.addEventListener("pointercancel", onWindowEnd);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("pointermove", onWindowMove);
      window.removeEventListener("pointerup", onWindowEnd);
      window.removeEventListener("pointercancel", onWindowEnd);
      window.removeEventListener("blur", onBlur);
    };
  }, [endPointer, movePointer]);

  // Prevent mobile browsers (iOS Safari, Android Chrome, Firefox) from hijacking a horizontal
  // touch swipe as a vertical scroll or history edge-swipe and firing `pointercancel`.
  React.useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const onTouchMove = (event: TouchEvent) => {
      const g = gesture.current;
      if (g === null || g.source !== "touch") return;
      if (g.axis === "horizontal") {
        if (event.cancelable) event.preventDefault();
        return;
      }
      const touch = event.touches[0];
      if (!touch) return;
      const dx = touch.clientX - g.startX;
      const dy = touch.clientY - g.startY;
      const detected = detectAxis("touch", dx, dy);
      if (detected === "horizontal" || (Math.abs(dx) >= 6 && Math.abs(dx) > Math.abs(dy) * 1.15)) {
        if (event.cancelable) event.preventDefault();
      }
    };
    element.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      element.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  // Trackpad: a native, non-passive `wheel` (to hold back the browser's swipe-to-go-back).
  React.useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const finish = () => {
      const w = wheel.current;
      clearTimeout(wheelTimer.current);
      wheelTimer.current = undefined;
      if (w.axis !== "horizontal") return;
      setDragging(false);
      const offset = displayOffset(w.base + w.sx, widthOf(), latest.current.reveal, latest.current.elastic, w.base);
      heldWidth.current = undefined;
      release(offset, 0, w.base);
      w.axis = "pending";
      w.sx = 0;
      w.sy = 0;
      wheelTail.active = true;
    };
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.deltaMode !== 0 || latest.current.disabled || firing.current) return;
      const w = wheel.current;
      if (gesture.current?.axis === "horizontal") return;
      if (event.deltaX === 0 && event.deltaY === 0) {
        finish();
        return;
      }
      const now = event.timeStamp;
      const abs = Math.abs(event.deltaX);
      const verdict = feedWheel(wheelTail.track, now, abs);
      if (wheelTail.active) {
        const horizontal = abs > 0 && abs >= Math.abs(event.deltaY);
        if (horizontal && !verdict.fresh) {
          // The previous gesture's momentum: swallowed, the row stays put.
          w.lastAt = now;
          event.preventDefault();
          return;
        }
        wheelTail.active = false;
        w.sx = 0;
        w.sy = 0;
        w.axis = "pending";
        w.base = restRef.current;
      }
      if (now - w.lastAt > WHEEL_QUIET_MS) {
        w.sx = 0;
        w.sy = 0;
        w.axis = "pending";
        w.base = restRef.current;
      }
      w.lastAt = now;
      if (w.axis === "vertical") return;
      // The offset follows the fingers: to the left is negative.
      w.sx -= event.deltaX;
      w.sy += Math.abs(event.deltaY);
      if (w.axis === "pending") {
        w.axis = detectAxis("trackpad", w.sx, w.sy);
        if (w.axis === "horizontal") {
          heldWidth.current = element.offsetWidth;
          setGestureBase(w.base);
          setDragging(true);
        }
      }
      if (w.axis !== "horizontal") return;
      event.preventDefault();
      setLive(displayOffset(w.base + w.sx, widthOf(), latest.current.reveal, latest.current.elastic, w.base));
      if (verdict.inertia) {
        finish();
        return;
      }
      clearTimeout(wheelTimer.current);
      wheelTimer.current = setTimeout(finish, WHEEL_QUIET_MS);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      element.removeEventListener("wheel", onWheel);
      clearTimeout(wheelTimer.current);
    };
  }, [release, widthOf]);

  // One open row at a time.
  const open = React.useSyncExternalStore(
    subscribeOpen,
    () => openRow,
    () => null,
  );
  React.useEffect(() => {
    if (open !== key && restRef.current !== 0 && !firing.current) setRestOffset(0);
  }, [open, key, setRestOffset]);

  // An open row closes on Escape, a press elsewhere, or a vertical scroll (never while firing).
  const isOpen = rest !== 0;
  React.useEffect(() => {
    if (!isOpen) return;
    const dismiss = () => {
      if (!firing.current) reset();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    const onDown = (event: PointerEvent) => {
      if (ref.current?.contains(event.target as Node) !== true) dismiss();
    };
    const onScroll = () => {
      if (wheel.current.axis !== "horizontal") dismiss();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [isOpen, reset]);

  // A click on the content of an open row closes it; a click right after a drag is swallowed.
  const onClickCapture = (event: React.MouseEvent) => {
    if ((event.target as Element).closest("[data-swipe-ignore]") !== null) return;
    if (suppressClick.current || firing.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (restRef.current !== 0) {
      event.preventDefault();
      event.stopPropagation();
      reset();
    }
  };

  return {
    ref,
    offset: dragging ? live : rest,
    dragging,
    busy,
    canFire: dragging && isSecondStep(live, gestureBase),
    widthOf,
    fire,
    reset,
    openSide,
    handlers: {
      onPointerDown,
      onPointerUp: (event: React.PointerEvent<HTMLElement>) => endPointer(event.pointerId, event.clientX, false),
      onPointerCancel: (event: React.PointerEvent<HTMLElement>) => endPointer(event.pointerId, event.clientX, true),
      onClickCapture,
    },
  };
}

/**
 * One polite live region for every row, on `document.body`: a row that an
 * action removes (archive, delete) still gets its result read.
 */
function announce(text: string) {
  if (typeof document === "undefined") return;
  let region = document.querySelector<HTMLElement>("[data-slot=swipe-actions-announcer]");
  if (!region) {
    region = document.createElement("div");
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    region.dataset.slot = "swipe-actions-announcer";
    region.style.cssText =
      "position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0";
    document.body.append(region);
  }
  region.textContent = "";
  const target = region;
  // A fresh text node after a tick, so the same message twice is read twice.
  setTimeout(() => {
    target.textContent = text;
  }, 50);
}

/* ── parts ────────────────────────────────────────────────────────────── */

const DEFAULT_LABELS = {
  more: "More actions",
  announce: (action: SwipeAction) => `${action.label} done`,
};
export type SwipeActionsLabels = typeof DEFAULT_LABELS;

interface SwipeActionsContextValue {
  actions: readonly SwipeAction[];
  /** Slides the row out, runs the action, slides it back. */
  run(action: SwipeAction): void;
  /** Runs the action in place (from the menu). */
  perform(action: SwipeAction): Promise<void>;
  swipe: ReturnType<typeof useSwipe>;
  labels: SwipeActionsLabels;
  menu: boolean;
  disabled: boolean;
}

const SwipeActionsContext = React.createContext<SwipeActionsContextValue | null>(null);

function useSwipeActions() {
  const context = React.useContext(SwipeActionsContext);
  if (!context) throw new Error("SwipeActions parts must be inside <SwipeActions>.");
  return context;
}

/** `end` actions are revealed by a swipe to the left. */
const directionOf = (side: SwipeAction["side"]): SwipeDirection => (side === "end" ? "left" : "right");

export interface SwipeActionsProps extends Omit<React.ComponentProps<"div">, "onClick"> {
  actions: readonly SwipeAction[];
  onAction?(value: string): void | Promise<void>;
  menu?: boolean;
  labels?: Partial<SwipeActionsLabels>;
  disabled?: boolean;
  effect?: EffectProp;
  asChild?: boolean;
}

function SwipeActions({
  actions,
  onAction,
  menu = true,
  labels: labelsProp,
  disabled = false,
  effect,
  asChild = false,
  className,
  children,
  onKeyDown,
  ...props
}: SwipeActionsProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const count = (side: SwipeAction["side"]) => actions.filter((a) => a.side === side).length;
  const reveal: SwipeReveal = { left: count("end") * SWIPE_PLATE, right: count("start") * SWIPE_PLATE };

  const perform = async (action: SwipeAction) => {
    await onAction?.(action.value);
    announce(labels.announce(action));
  };
  const swipe = useSwipe({
    reveal,
    disabled,
    onFire: async (direction) => {
      const action = actions.find((a) => directionOf(a.side) === direction);
      if (action) await perform(action);
    },
  });
  const run = (action: SwipeAction) => swipe.fire(directionOf(action.side));

  const rootProps = {
    ref: swipe.ref as React.Ref<HTMLDivElement>,
    "data-slot": "swipe-actions",
    "data-open": swipe.offset !== 0 || undefined,
    "data-dragging": swipe.dragging || undefined,
    ...effectProps(effect),
    tabIndex: 0,
    className: cn(
      "group/swipe relative isolate touch-pan-y select-none overflow-hidden outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50",
      swipe.dragging && "select-none",
      effectClass(effect),
      className,
    ),
    onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || disabled || !event.shiftKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        swipe.openSide(event.key === "ArrowLeft" ? "left" : "right");
      }
    },
    ...swipe.handlers,
    ...props,
  };
  const inner = (content: React.ReactNode) => (
    <>
      <SwipeActionsPlates side="start" />
      <SwipeActionsPlates side="end" />
      <SwipeActionsContent>{content}</SwipeActionsContent>
    </>
  );
  return (
    <SwipeActionsContext.Provider value={{ actions, run, perform, swipe, labels, menu, disabled }}>
      {asChild && React.isValidElement<{ children?: React.ReactNode }>(children) ? (
        // The child is the root; its own children slide.
        <Slot {...rootProps}>{React.cloneElement(children, undefined, inner(children.props.children))}</Slot>
      ) : (
        <div {...rootProps}>{inner(children)}</div>
      )}
    </SwipeActionsContext.Provider>
  );
}

/** The sliding part. */
function SwipeActionsContent({ className, style, children, ...props }: React.ComponentProps<"div">) {
  const { swipe, menu } = useSwipeActions();
  return (
    <div
      data-slot="swipe-actions-content"
      className={cn(
        // Opaque over the plates, clear at rest: on another ground than the page, set `--swipe-ground` on a parent.
        "relative z-10 flex items-center gap-2 group-data-open/swipe:bg-(--swipe-ground,var(--background))",
        !swipe.dragging && "transition-transform duration-base ease-standard motion-reduced:transition-none",
        className,
      )}
      style={{ transform: swipe.offset ? `translateX(${swipe.offset}px)` : undefined, ...style }}
      {...props}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {menu ? <SwipeActionsMenu /> : null}
    </div>
  );
}

/** One side's plates, behind the content; buttons once revealed. */
function SwipeActionsPlates({
  side,
  className,
  ...props
}: React.ComponentProps<"div"> & { side: SwipeAction["side"] }) {
  const { actions, run, swipe } = useSwipeActions();
  const direction = directionOf(side);
  const own = actions.filter((a) => a.side === side);
  const showing = (direction === "left" && swipe.offset < 0) || (direction === "right" && swipe.offset > 0);
  if (own.length === 0) return null;
  const look = plateLook(showing ? swipe.offset : 0, swipe.widthOf(), own.length * SWIPE_PLATE, swipe.canFire);
  const revealed = showing && !swipe.dragging && !swipe.busy;
  // The first action sits at the outer edge: it is the one a full swipe runs.
  const ordered = side === "end" ? [...own].reverse() : own;
  const primary = own[0];
  return (
    <div
      data-slot="swipe-actions-plates"
      data-side={side}
      aria-hidden={!revealed || undefined}
      className={cn("absolute inset-y-0 flex", side === "end" ? "right-0" : "left-0", className)}
      style={{ width: showing ? look.reveal : 0, opacity: showing ? look.opacity : 0 }}
      {...props}
    >
      {ordered.map((action) => {
        const isPrimary = action === primary;
        const armed = (look.armed || swipe.busy) && isPrimary;
        return (
          <button
            key={action.value}
            type="button"
            data-swipe-ignore=""
            data-slot="swipe-actions-plate"
            data-armed={armed || undefined}
            tabIndex={revealed ? 0 : -1}
            disabled={swipe.busy}
            onClick={() => run(action)}
            className={plateVariants({ tone: action.tone })}
            style={
              look.armed || swipe.busy
                ? { flex: isPrimary ? "1 1 0" : "0 0 0", padding: isPrimary ? undefined : 0 }
                : { flex: "1 1 0" }
            }
          >
            <span
              className="flex flex-col items-center gap-0.5"
              style={{ opacity: look.shown, transform: `scale(${look.scale})` }}
            >
              {action.icon}
              <span>{action.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** The gesture-free way: every action in a menu, from a button in the row. */
function SwipeActionsMenu({ className, ...props }: Omit<React.ComponentProps<typeof IconButton>, "label">) {
  const { actions, perform, labels, swipe, disabled } = useSwipeActions();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          data-swipe-ignore=""
          data-slot="swipe-actions-menu"
          label={labels.more}
          size="sm"
          disabled={disabled || swipe.busy}
          className={cn(
            // Faint at rest, so the room it takes at the end of the row has a reason.
            "me-2 shrink-0 text-muted-foreground opacity-50 transition-opacity duration-fast group-hover/swipe:opacity-100 group-focus-within/swipe:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100",
            className,
          )}
          {...props}
        >
          <Ellipsis />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((action) => (
          <DropdownMenuItem
            key={action.value}
            variant={action.tone === "danger" ? "destructive" : "default"}
            onSelect={() => void perform(action)}
          >
            {action.icon}
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { SwipeActions, SwipeActionsContent, SwipeActionsMenu, SwipeActionsPlates, useSwipeActions };
