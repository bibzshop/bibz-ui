"use client";

/**
 * MobileDock — a compact, gesture-driven mobile bottom navigation bar with
 * 5 visual styles (`dock`, `floating`, `pill`, `tab-bar`, `glass-island`),
 * universal swipe-up overflow sheet (no "..." button needed), optional sleek
 * center quick-action button with liquid gooey speed-dial, and spring-animated
 * active indicators.
 *
 * Parts: MobileDock (`variant`, `contained`, `open`, `defaultOpen`, `onOpenChange`),
 * MobileDockBar (`carved`), MobileDockItem (`icon`, `label`, `active`, `badge`, `captioned`, `asChild`),
 * MobileDockAction (`icon`, `label`, `actions`), MobileDockDrawer, MobileDockDrawerTrigger.
 */
import { AnimatePresence, animate, MotionConfig, motion, useMotionValue, useTransform } from "motion/react";
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { MoreHorizontalIcon, PlusIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type MobileDockVariant = "dock" | "floating" | "pill" | "tab-bar" | "glass-island";

export interface MobileDockQuickAction {
  readonly id: string;
  readonly label: string;
  readonly icon?: React.ComponentType<{ className?: string }>;
  readonly onSelect: () => void;
}

/** Fan angles & offsets for liquid speed-dial action bubbles above the center FAB. */
export function bubbleOffset(index: number, count: number): { x: number; y: number } {
  if (count <= 1) return { x: 0, y: -64 };
  const spread = Math.min(126, 44 * (count - 1));
  const start = -90 - spread / 2;
  const deg = start + (spread / (count - 1)) * index;
  const rad = (deg * Math.PI) / 180;
  const radius = count >= 4 ? 76 : 68;
  return {
    x: Math.round(Math.cos(rad) * radius),
    y: Math.round(Math.sin(rad) * radius),
  };
}

/* ── Carved floating wings SVG geometry (inspired by MyneTabBar) ─────────── */

const KNOB = 38;
const BUBBLE = 36;
const DROPLET = 12;
const RAISE = 2;
const FLOATING_RAISE = 2;
const FLOATING_CARVED_RAISE = 4;
const CARVE_RADIUS = 24;
const CARVE_FILLET = 5;

interface CarvedWingsPaths {
  readonly left: string;
  readonly right: string;
  readonly width: number;
  readonly height: number;
}

function buildCarvedWingsPaths(width: number, height: number, centerX: number): CarvedWingsPaths | null {
  if (width <= 0 || height <= 0) return null;
  const halfH = height / 2;
  const cy = halfH - FLOATING_CARVED_RAISE;
  const f = Math.min(CARVE_FILLET, Math.max(2, halfH * 0.2));
  const carve = CARVE_RADIUS;

  const fyTop = cy - f;
  const fyBottom = height - f - cy;
  const topDisc = (carve + f) * (carve + f) - fyTop * fyTop;
  const botDisc = (carve + f) * (carve + f) - fyBottom * fyBottom;
  if (topDisc <= 0 || botDisc <= 0) return null;

  const fxTop = Math.sqrt(topDisc);
  const fxBot = Math.sqrt(botDisc);

  const minWingSpan = halfH + f + 12;
  const leftClear = centerX - Math.max(fxTop, fxBot);
  const rightClear = width - centerX - Math.max(fxTop, fxBot);
  if (leftClear < minWingSpan || rightClear < minWingSpan) return null;

  const sTop = carve / (carve + f);
  const sBot = carve / (carve + f);

  const buildSide = (dir: -1 | 1): string => {
    const mirror = (x: number) => (dir < 0 ? x : 2 * centerX - x);
    const outerEnd = dir < 0 ? halfH : width - halfH;
    const topFilletX = centerX - fxTop;
    const botFilletX = centerX - fxBot;
    const topTanX = centerX - fxTop * sTop;
    const topTanY = cy - fyTop * sTop;
    const botTanX = centerX - fxBot * sBot;
    const botTanY = cy + fyBottom * sBot;

    const swFillet = dir < 0 ? 1 : 0;
    const swCarve = dir < 0 ? 0 : 1;
    const swEnd = dir < 0 ? 1 : 0;

    return [
      `M ${outerEnd.toFixed(2)} 0`,
      `L ${mirror(topFilletX).toFixed(2)} 0`,
      `A ${f.toFixed(2)} ${f.toFixed(2)} 0 0 ${swFillet} ${mirror(topTanX).toFixed(2)} ${topTanY.toFixed(2)}`,
      `A ${carve.toFixed(2)} ${carve.toFixed(2)} 0 0 ${swCarve} ${mirror(botTanX).toFixed(2)} ${botTanY.toFixed(2)}`,
      `A ${f.toFixed(2)} ${f.toFixed(2)} 0 0 ${swFillet} ${mirror(botFilletX).toFixed(2)} ${height.toFixed(2)}`,
      `L ${outerEnd.toFixed(2)} ${height.toFixed(2)}`,
      `A ${halfH.toFixed(2)} ${halfH.toFixed(2)} 0 0 ${swEnd} ${outerEnd.toFixed(2)} 0`,
      "Z",
    ].join(" ");
  };

  return {
    left: buildSide(-1),
    right: buildSide(1),
    width,
    height,
  };
}

interface MobileDockContextValue {
  readonly id: string;
  readonly variant: MobileDockVariant;
  readonly contained: boolean;
  readonly expanded: boolean;
  readonly setExpanded: (open: boolean) => void;
  readonly dialOpen: boolean;
  readonly setDialOpen: (open: boolean) => void;
  readonly hasDrawer: boolean;
  readonly registerDrawer: (el: HTMLDivElement | null) => void;
  readonly hasAction: boolean;
  readonly actionEl: HTMLDivElement | null;
  readonly registerAction: (el: HTMLDivElement | null) => void;
  readonly carvedActive: boolean;
  readonly setCarvedActive: (active: boolean) => void;
  readonly closeAll: () => void;
}

const MobileDockContext = React.createContext<MobileDockContextValue | null>(null);

function useMobileDock() {
  const ctx = React.useContext(MobileDockContext);
  if (!ctx) throw new Error("MobileDock parts must be used inside <MobileDock>.");
  return ctx;
}

const LIFT_SPRING = { type: "spring", stiffness: 400, damping: 36 } as const;

export interface MobileDockProps extends Omit<React.ComponentProps<"nav">, "children"> {
  /**
   * Visual style of the mobile bottom navigation:
   * - `"dock"`: compact anchored sheet that lifts smoothly on swipe-up
   * - `"floating"`: floating capsule (or carved twin wings with center FAB) with swipe-up sheet
   * - `"pill"`: compact high-contrast inverse capsule (matches desktop `organic`) with swipe-up sheet
   * - `"tab-bar"`: classic thin edge-to-edge bar with captions + sliding top indicator + swipe-up sheet
   * - `"glass-island"`: compact frosted island where the active tab morphs to reveal its label inline
   */
  variant?: MobileDockVariant;
  /** Keep the dock positioned inside its parent box (demos, phone mockups) and visible on desktop. */
  contained?: boolean;
  /** Controlled expanded state for the swipe-up overflow sheet. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  children?: React.ReactNode;
}

function MobileDock({
  variant = "dock",
  contained = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  effect,
  className,
  children,
  "aria-label": ariaLabel = "Mobile navigation",
  ...props
}: MobileDockProps) {
  const id = React.useId().replace(/[^a-zA-Z0-9-]/g, "");
  const m = useMotionPreset();
  const [expanded, setExpanded] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [dialOpen, setDialOpen] = React.useState(false);
  const [drawerEl, setDrawerEl] = React.useState<HTMLDivElement | null>(null);
  const [drawerPx, setDrawerPx] = React.useState(0);
  const [actionEl, setActionEl] = React.useState<HTMLDivElement | null>(null);
  const [carvedActive, setCarvedActive] = React.useState(false);

  const isDockedEdge = variant === "dock" || variant === "tab-bar";

  // Swipe-up lift motion value — powers smooth finger-following reveal on EVERY variant!
  const lift = useMotionValue(0);
  const drawerH = useMotionValue(0);
  const expandedRef = React.useRef(expanded);
  expandedRef.current = expanded;

  const scrimOpacity = useTransform([lift, drawerH], ([l, h]) =>
    (h as number) > 0 ? Math.max(0, 1 - (l as number) / (h as number)) : 0,
  );

  const hasDrawer = drawerEl !== null;
  const hasAction = actionEl !== null;

  React.useLayoutEffect(() => {
    if (!drawerEl || !isDockedEdge) {
      drawerH.set(0);
      setDrawerPx(0);
      lift.set(0);
      return;
    }
    const measure = () => {
      const h = drawerEl.offsetHeight;
      drawerH.set(h);
      setDrawerPx(h);
      if (!expandedRef.current) lift.set(h);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(drawerEl);
    return () => ro.disconnect();
  }, [drawerEl, isDockedEdge, drawerH, lift]);

  React.useEffect(() => {
    if (!isDockedEdge) return;
    const target = expanded ? 0 : drawerH.get();
    if (m.reduced) {
      lift.set(target);
      return;
    }
    const controls = animate(lift, target, LIFT_SPRING);
    return () => controls.stop();
  }, [expanded, isDockedEdge, lift, drawerH, m.reduced]);

  React.useEffect(() => {
    if (!dialOpen && !expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDialOpen(false);
        setExpanded(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialOpen, expanded, setExpanded]);

  const closeAll = React.useCallback(() => {
    setExpanded(false);
    setDialOpen(false);
  }, [setExpanded]);

  const ctx = React.useMemo<MobileDockContextValue>(
    () => ({
      id,
      variant,
      contained,
      expanded,
      setExpanded,
      dialOpen,
      setDialOpen,
      hasDrawer,
      registerDrawer: setDrawerEl,
      hasAction,
      actionEl,
      registerAction: setActionEl,
      carvedActive,
      setCarvedActive,
      closeAll,
    }),
    [id, variant, contained, expanded, setExpanded, dialOpen, hasDrawer, hasAction, actionEl, carvedActive, closeAll],
  );

  const posClass = contained ? "absolute" : "fixed md:hidden";

  // Floating-family variants (`floating`, `pill`, `glass-island`) also support swipe-up directly on the bar!
  const handleFloatingDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: { offset: { y: number }; velocity: { y: number } },
  ) => {
    if (!hasDrawer) return;
    if (info.velocity.y < -180 || info.offset.y < -24) {
      setDialOpen(false);
      setExpanded(true);
    } else if (info.velocity.y > 180 || info.offset.y > 24) {
      setExpanded(false);
    }
  };

  return (
    <MobileDockContext.Provider value={ctx}>
      <MotionConfig reducedMotion="user">
        {/* Scrim for edge-anchored swipe-up drawer (`dock`, `tab-bar`) */}
        {hasDrawer && isDockedEdge ? (
          <motion.div
            aria-hidden
            data-slot="mobile-dock-scrim"
            className={cn(
              posClass,
              "inset-0 z-40 bg-scrim surface-scrim",
              expanded ? "pointer-events-auto" : "pointer-events-none",
            )}
            style={{ opacity: scrimOpacity }}
            onClick={closeAll}
          />
        ) : null}

        {/* Scrim for floating overflow sheet or liquid speed-dial */}
        <AnimatePresence>
          {dialOpen || (!isDockedEdge && expanded && hasDrawer) ? (
            <motion.div
              key="dock-overlay-scrim"
              aria-hidden
              data-slot="mobile-dock-scrim"
              className={cn(posClass, "inset-0 z-40 bg-scrim surface-scrim")}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={m.transition.fast}
              onClick={closeAll}
            />
          ) : null}
        </AnimatePresence>

        {isDockedEdge ? (
          <motion.nav
            data-slot="mobile-dock"
            data-variant={variant}
            data-state={expanded ? "open" : "closed"}
            data-fx-surface=""
            aria-label={ariaLabel}
            {...effectProps(effect)}
            style={{ y: lift }}
            className={cn(
              posClass,
              "inset-x-0 bottom-0 z-50 border-t border-line bg-surface-overlay pb-[env(safe-area-inset-bottom)] shadow-overlay surface-overlay",
              variant === "dock" && "rounded-t-(--overlay-radius)",
              effectClass(effect),
              className,
            )}
            drag={hasDrawer && !dialOpen ? "y" : false}
            dragConstraints={{ top: 0, bottom: drawerPx }}
            dragElastic={{ top: 0.06, bottom: 0.02 }}
            dragMomentum={false}
            onDragEnd={(_, info) => {
              const h = drawerH.get();
              const nextOpen = info.velocity.y < -220 || (info.velocity.y <= 220 && lift.get() < h / 2);
              if (nextOpen === expanded) animate(lift, nextOpen ? 0 : h, LIFT_SPRING);
              setExpanded(nextOpen);
            }}
            {...(props as React.ComponentProps<typeof motion.nav>)}
          >
            {hasDrawer ? (
              <div className="flex justify-center pt-1 pb-0">
                <button
                  type="button"
                  aria-label={expanded ? "Hide more destinations" : "Show more destinations"}
                  aria-expanded={expanded}
                  onClick={() => {
                    setDialOpen(false);
                    setExpanded(!expanded);
                  }}
                  className="group relative flex h-2.5 w-12 items-center justify-center rounded-full after:absolute after:-inset-x-3 after:-top-3.5 after:bottom-0 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span
                    aria-hidden
                    className="h-[3px] w-7 rounded-full bg-foreground/20 transition-colors group-hover:bg-foreground/40"
                  />
                </button>
              </div>
            ) : null}
            {children}
          </motion.nav>
        ) : (
          <motion.nav
            data-slot="mobile-dock"
            data-variant={variant}
            data-state={expanded ? "open" : "closed"}
            aria-label={ariaLabel}
            {...effectProps(effect)}
            drag={hasDrawer && !dialOpen ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.16, bottom: 0.12 }}
            dragSnapToOrigin
            onDragEnd={handleFloatingDragEnd}
            className={cn(
              posClass,
              "pointer-events-none inset-x-3 bottom-2.5 z-50 flex flex-col items-center gap-2 pb-[env(safe-area-inset-bottom)]",
              effectClass(effect),
              className,
            )}
            {...(props as React.ComponentProps<typeof motion.nav>)}
          >
            {children}
          </motion.nav>
        )}
      </MotionConfig>
    </MobileDockContext.Provider>
  );
}

export interface MobileDockBarProps extends React.ComponentProps<"div"> {
  /**
   * In `variant="floating"`, carve the bar into twin mirrored capsule wings
   * with a concentric circular cutout cradling the center `MobileDockAction`.
   * Defaults to `true` when a `MobileDockAction` is mounted.
   */
  carved?: boolean;
}

function MobileDockBar({ carved, className, children, ref, ...props }: MobileDockBarProps) {
  const { id, variant, hasAction, hasDrawer, expanded, setExpanded, setDialOpen, actionEl, setCarvedActive } =
    useMobileDock();
  const localRef = React.useRef<HTMLDivElement | null>(null);
  const [box, setBox] = React.useState<{ w: number; h: number; cx: number }>({ w: 0, h: 0, cx: 0 });

  const wantsCarved = variant === "floating" && (carved ?? hasAction);

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      localRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  React.useLayoutEffect(() => {
    const el = localRef.current;
    if (!wantsCarved || !el) {
      setBox((prev) => (prev.w === 0 && prev.h === 0 ? prev : { w: 0, h: 0, cx: 0 }));
      return;
    }

    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      let cx = w / 2;
      if (actionEl && el.contains(actionEl)) {
        const barRect = el.getBoundingClientRect();
        const actRect = actionEl.getBoundingClientRect();
        if (barRect.width > 0 && actRect.width > 0) {
          cx = actRect.left - barRect.left + actRect.width / 2;
        }
      }
      setBox((prev) =>
        Math.abs(prev.w - w) < 0.5 && Math.abs(prev.h - h) < 0.5 && Math.abs(prev.cx - cx) < 0.5 ? prev : { w, h, cx },
      );
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (actionEl) ro.observe(actionEl);
    return () => ro.disconnect();
  }, [wantsCarved, actionEl]);

  const wings = React.useMemo(
    () => (wantsCarved ? buildCarvedWingsPaths(box.w, box.h, box.cx) : null),
    [wantsCarved, box.w, box.h, box.cx],
  );
  const hasWings = wings !== null;

  React.useEffect(() => {
    setCarvedActive(hasWings);
    return () => setCarvedActive(false);
  }, [hasWings, setCarvedActive]);

  const clipId = `dock-wings-clip-${id}`;

  const floatingGrip = hasDrawer ? (
    <button
      type="button"
      aria-label={expanded ? "Hide more destinations" : "Show more destinations"}
      aria-expanded={expanded}
      onClick={() => {
        setDialOpen(false);
        setExpanded(!expanded);
      }}
      className="group pointer-events-auto relative -mb-1 flex h-3 w-12 items-center justify-center rounded-full after:absolute after:-inset-x-3 after:-top-3 after:bottom-0 focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span
        aria-hidden
        className="h-[3px] w-7 rounded-full bg-foreground/25 transition-colors group-hover:bg-foreground/50"
      />
    </button>
  ) : null;

  if (variant === "floating") {
    return (
      <div className="pointer-events-none flex w-full flex-col items-center gap-1">
        {floatingGrip}
        <div
          ref={setRefs}
          data-slot="mobile-dock-bar"
          data-carved={hasWings ? "true" : undefined}
          className={cn(
            "pointer-events-auto relative flex h-12.5 w-full max-w-[332px] items-center justify-around gap-0.5 px-1.5",
            hasWings
              ? "bg-transparent"
              : "rounded-pill border border-line bg-surface-overlay shadow-overlay surface-overlay",
            className,
          )}
          {...props}
        >
          {wings ? (
            <>
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 z-0 backdrop-blur-xl"
                style={{ clipPath: `url(#${clipId})` }}
              />
              <svg
                aria-hidden
                data-slot="mobile-dock-wings"
                width={wings.width}
                height={wings.height}
                viewBox={`0 0 ${wings.width} ${wings.height}`}
                className="pointer-events-none absolute inset-0 z-0 overflow-visible drop-shadow-md"
              >
                <defs>
                  <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                    <path d={wings.left} />
                    <path d={wings.right} />
                  </clipPath>
                </defs>
                <path
                  d={wings.left}
                  className="fill-surface-overlay/95 stroke-line"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={wings.right}
                  className="fill-surface-overlay/95 stroke-line"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </>
          ) : null}
          <MobileDockMark carved={hasWings} />
          {children}
        </div>
      </div>
    );
  }

  if (variant === "pill") {
    return (
      <div className="pointer-events-none flex w-full flex-col items-center gap-1">
        {floatingGrip}
        <div
          ref={setRefs}
          data-slot="mobile-dock-bar"
          className={cn(
            "pointer-events-auto relative flex h-12 items-center justify-center gap-1 rounded-pill bg-inverse px-2 text-inverse-foreground shadow-overlay",
            className,
          )}
          {...props}
        >
          <MobileDockMark />
          {children}
        </div>
      </div>
    );
  }

  if (variant === "glass-island") {
    return (
      <div className="pointer-events-none flex w-full flex-col items-center gap-1">
        {floatingGrip}
        <div
          ref={setRefs}
          data-slot="mobile-dock-bar"
          className={cn(
            "pointer-events-auto relative flex h-12 items-center justify-center gap-1 rounded-pill border border-line/80 bg-surface-overlay px-2 shadow-overlay ring-1 ring-inset ring-foreground/5 surface-overlay",
            className,
          )}
          {...props}
        >
          {children}
        </div>
      </div>
    );
  }

  if (variant === "tab-bar") {
    return (
      <div
        ref={setRefs}
        data-slot="mobile-dock-bar"
        className={cn("relative flex h-13 items-stretch px-1", className)}
        {...props}
      >
        <MobileDockMark />
        {children}
      </div>
    );
  }

  return (
    <div
      ref={setRefs}
      data-slot="mobile-dock-bar"
      className={cn("relative flex h-12 items-stretch px-1.5 pb-0.5", className)}
      {...props}
    >
      <MobileDockMark />
      {children}
    </div>
  );
}

export interface MobileDockItemProps extends React.ComponentProps<"button"> {
  icon?: React.ReactNode;
  label: string;
  active?: boolean;
  badge?: number | string | boolean;
  /** Show visible text caption beneath the icon (always shown in `tab-bar` and drawer; optional in others). */
  captioned?: boolean;
  asChild?: boolean;
}

/** What the current page stands on. The travelling mark wears it; so does an item that has none, in the drawer. */
const ITEM_PLATE = {
  dock: "rounded-full bg-primary/14 ring-1 ring-primary/20",
  floating: "rounded-pill bg-primary",
  pill: "rounded-full bg-inverse-foreground",
  "glass-island": "rounded-pill bg-primary",
  "tab-bar": "",
} as const;

/** The mark of the bar: it travels from page to page with the style's nerves, without a render. */
function MobileDockMark({ carved }: { carved?: boolean }) {
  const { variant } = useMobileDock();
  return (
    <SelectionMark
      data-slot="mobile-dock-active-pill"
      active={
        variant === "tab-bar"
          ? '[data-slot="mobile-dock-item"][data-active]'
          : '[data-slot="mobile-dock-item"][data-active] > [data-slot="mobile-dock-target"]'
      }
      follow={false}
      className={cn(
        ITEM_PLATE[variant],
        carved && "rounded-full!",
        variant === "tab-bar" &&
          "before:absolute before:top-0 before:left-1/2 before:h-0.5 before:w-7 before:-translate-x-1/2 before:rounded-full before:bg-primary",
      )}
    />
  );
}

function MobileDockItem({
  icon,
  label,
  active = false,
  badge,
  captioned: captionedProp,
  asChild = false,
  className,
  onClick,
  children,
  ...props
}: MobileDockItemProps) {
  const { id, variant, closeAll } = useMobileDock();
  const m = useMotionPreset();
  const Comp = asChild ? Slot : "button";
  const hasBadge = badge !== undefined && badge !== false && badge !== 0;

  const isPill = variant === "pill";
  const isTabBar = variant === "tab-bar";
  const isGlassIsland = variant === "glass-island";
  const captioned = captionedProp ?? isTabBar;

  const isSpringSkin = m.spring.snappy.type === "spring";
  const pillLayoutTransition = m.reduced
    ? { duration: 0 }
    : isSpringSkin
      ? { type: "spring" as const, stiffness: 460, damping: 28, mass: 0.78 }
      : m.spring.snappy;

  // Morphing inline-label island item (`glass-island` inside bar)
  if (isGlassIsland && !captionedProp) {
    return (
      <Comp
        type={asChild ? undefined : "button"}
        data-slot="mobile-dock-item"
        data-active={active || undefined}
        aria-current={active ? "page" : undefined}
        aria-label={label}
        draggable={false}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) closeAll();
        }}
        className={cn(
          "group relative z-10 flex h-9 items-center justify-center gap-1.5 rounded-pill px-2.5 text-xs font-medium outline-none transition-colors select-none focus-visible:ring-2 focus-visible:ring-ring",
          active ? "px-3.5 text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          className,
        )}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {active ? (
              <motion.span
                aria-hidden
                data-slot="mobile-dock-active-pill"
                layoutId={`mobile-dock-pill-${id}`}
                className="pointer-events-none absolute inset-0 z-0 rounded-pill bg-primary"
                transition={pillLayoutTransition}
              />
            ) : null}
            <span className="relative z-10 grid place-items-center [&_svg]:size-4.5 [&_svg]:shrink-0">
              {icon ?? children}
            </span>
            {active ? (
              <motion.span
                initial={m.reduced ? false : { opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                transition={m.transition.fast}
                className="relative z-10 max-w-20 overflow-hidden truncate whitespace-nowrap"
              >
                {label}
              </motion.span>
            ) : (
              <span className="sr-only">{label}</span>
            )}
            {hasBadge ? (
              <span
                aria-hidden
                className={cn(
                  "absolute top-1 right-1 z-20 size-1.5 rounded-full ring-2",
                  active ? "bg-primary-foreground ring-primary" : "bg-primary ring-surface-overlay",
                )}
              />
            ) : null}
          </>
        )}
      </Comp>
    );
  }

  const content = (
    <>
      <span
        data-slot="mobile-dock-target"
        className={cn(
          "relative grid place-items-center transition-transform duration-instant ease-standard group-active:scale-90 motion-reduced:group-active:scale-100",
          isPill ? "size-9" : variant === "floating" ? "h-8.5 w-11" : isTabBar ? "size-7" : "size-9",
          // The plate is painted here only where no mark travels: in the drawer, or before the page is live.
          active && [
            ITEM_PLATE[variant],
            "in-[[data-slot=mobile-dock-bar][data-indicator]]:bg-transparent in-[[data-slot=mobile-dock-bar][data-indicator]]:ring-0",
          ],
        )}
      >
        <span
          className={cn(
            "relative z-10 grid place-items-center transition-colors duration-fast [&_svg]:size-4.5 [&_svg]:shrink-0",
            isPill
              ? active
                ? "text-inverse"
                : "text-inverse-foreground/70 group-hover:text-inverse-foreground"
              : active
                ? variant === "floating"
                  ? "text-primary-foreground"
                  : "text-primary"
                : "text-muted-foreground group-hover:text-foreground",
          )}
        >
          {icon ?? children}
        </span>
        {hasBadge ? (
          <span
            aria-hidden
            className={cn(
              "absolute z-20 flex items-center justify-center rounded-(--badge-radius) text-2xs font-semibold ring-2",
              // On the dark bar the accent may be the colour of the bar itself.
              isPill
                ? "bg-inverse-foreground text-inverse ring-inverse"
                : "bg-primary text-primary-foreground ring-surface-overlay",
              typeof badge === "boolean"
                ? "top-1 right-1.5 size-1.5"
                : "top-0 right-0 h-3.5 min-w-3.5 px-1 tabular-nums",
            )}
          >
            {typeof badge === "boolean" ? null : typeof badge === "number" && badge > 99 ? "99+" : badge}
          </span>
        ) : null}
      </span>
      <span
        className={cn(
          "relative z-10 max-w-full truncate px-0.5 text-2xs leading-tight font-medium",
          !captioned && "sr-only",
        )}
      >
        {label}
      </span>
    </>
  );

  return (
    <Comp
      type={asChild ? undefined : "button"}
      data-slot="mobile-dock-item"
      data-active={active || undefined}
      aria-current={active ? "page" : undefined}
      draggable={false}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) closeAll();
      }}
      className={cn(
        "group relative z-10 flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-(--nav-radius) outline-none transition-colors duration-fast select-none focus-visible:ring-2 focus-visible:ring-ring",
        isPill && "flex-none px-0.5",
        captioned && "py-1",
        isPill
          ? active
            ? "text-inverse-foreground"
            : "text-inverse-foreground/70 hover:text-inverse-foreground"
          : active
            ? "text-foreground"
            : "text-muted-foreground hover:text-foreground",
        className,
      )}
      {...props}
    >
      {asChild ? children : content}
    </Comp>
  );
}

/* ── Sleek optional quick-action center button (liquid gooey speed-dial) ── */

const STAGE_W = 240;
const STAGE_H = 180;
const STAGE_ANCHOR_Y = 152;

const GOO_OUT = { type: "spring", stiffness: 230, damping: 14, mass: 0.85 } as const;
const GOO_IN = { type: "spring", stiffness: 420, damping: 30 } as const;

const stageBox = (size: number) => ({
  width: size,
  height: size,
  left: STAGE_W / 2 - size / 2,
  top: STAGE_ANCHOR_Y - size / 2,
});

function actionLabelAlign(x: number): string {
  if (x < -10 && Math.abs(x) < 38) return "right-0";
  if (x > 10 && Math.abs(x) < 38) return "left-0";
  return "left-1/2 -translate-x-1/2";
}

export interface MobileDockActionProps {
  icon?: React.ReactNode;
  label?: string;
  /** Multiple quick actions fan out as liquid gooey bubbles above the dock. */
  actions?: readonly MobileDockQuickAction[];
  onClick?: () => void;
  className?: string;
}

function MobileDockAction({ icon, label = "Quick actions", actions, onClick, className }: MobileDockActionProps) {
  const { id, variant, dialOpen, setDialOpen, setExpanded, registerAction, carvedActive } = useMobileDock();
  const m = useMotionPreset();
  const gooId = `dock-goo-${id}`;

  const actionRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      registerAction(node);
    },
    [registerAction],
  );

  const list = actions ?? [];
  const hasDial = list.length > 1;
  const single = list.length === 1 ? list[0] : undefined;
  const SingleIcon = single?.icon;
  const fanned = hasDial && dialOpen;
  const isPill = variant === "pill";

  const bubbleMotion = (index: number) => {
    const pos = fanned ? bubbleOffset(index, list.length) : { x: 0, y: 0 };
    if (m.reduced) {
      return {
        animate: fanned ? { ...pos, scale: 1 } : { x: 0, y: 0, scale: 0.7 },
        transition: { duration: 0.12 },
      };
    }
    return {
      animate: fanned ? { ...pos, scale: [0.35, 1.14, 0.94, 1.02, 1] } : { x: 0, y: 0, scale: 0.35 },
      transition: fanned
        ? {
            x: { ...GOO_OUT, delay: index * 0.04 },
            y: { ...GOO_OUT, delay: index * 0.04 },
            scale: { duration: 0.6, delay: index * 0.04, times: [0, 0.35, 0.6, 0.8, 1] },
          }
        : { ...GOO_IN, delay: (list.length - 1 - index) * 0.03 },
    };
  };

  const knobSquash =
    !m.reduced && hasDial ? { scale: fanned ? [1, 0.84, 1.08, 0.98, 1] : [1, 1.06, 0.97, 1] } : undefined;

  const raiseOffset =
    variant === "floating"
      ? carvedActive
        ? FLOATING_CARVED_RAISE
        : FLOATING_RAISE
      : variant === "pill" || variant === "glass-island"
        ? 0
        : RAISE;
  const stageStyle = {
    width: STAGE_W,
    height: STAGE_H,
    left: `calc(50% - ${STAGE_W / 2}px)`,
    top: `calc(50% - ${STAGE_ANCHOR_Y + raiseOffset}px)`,
  };

  const handleMainClick = () => {
    setExpanded(false);
    if (hasDial) {
      setDialOpen(!dialOpen);
    } else if (single) {
      single.onSelect();
    } else {
      onClick?.();
    }
  };

  const gooFilter =
    !m.reduced && hasDial
      ? `url(#${gooId}) drop-shadow(0 4px 10px color-mix(in oklab, var(--foreground) 16%, transparent))`
      : undefined;

  const fillClass = isPill ? "bg-inverse-foreground" : "bg-primary";
  const fgClass = isPill ? "text-inverse" : "text-primary-foreground";

  return (
    <div
      ref={actionRef}
      data-slot="mobile-dock-action"
      className={cn(
        "relative z-20 flex shrink-0 items-center justify-center",
        carvedActive ? "w-14" : "w-11",
        className,
      )}
    >
      {!m.reduced && hasDial ? (
        <svg aria-hidden className="pointer-events-none absolute size-0">
          <defs>
            <filter id={gooId}>
              <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
              <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
        </svg>
      ) : null}

      {/* Layer 1 — liquid goo discs (no oversized moat sticking out of the bar) */}
      <div
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          ...stageStyle,
          filter: gooFilter,
        }}
      >
        {hasDial
          ? list.map((action, i) => {
              const { x, y } = bubbleOffset(i, list.length);
              const bm = bubbleMotion(i);
              return (
                <React.Fragment key={action.id}>
                  {!m.reduced ? (
                    <motion.span
                      className={cn("absolute rounded-full", fillClass)}
                      style={stageBox(DROPLET)}
                      initial={false}
                      animate={
                        fanned
                          ? { x: [0, x * 0.55, x * 0.8], y: [0, y * 0.55, y * 0.8], scale: [1, 1.4, 0] }
                          : { x: 0, y: 0, scale: 0 }
                      }
                      transition={{
                        duration: fanned ? 0.45 : 0.16,
                        delay: fanned ? i * 0.04 : 0,
                        ease: "easeOut",
                      }}
                    />
                  ) : null}
                  <motion.span
                    className={cn("absolute rounded-full", fillClass)}
                    style={stageBox(BUBBLE)}
                    initial={false}
                    animate={bm.animate}
                    transition={bm.transition}
                  />
                </React.Fragment>
              );
            })
          : null}
        <motion.span
          className={cn("absolute rounded-full", fillClass, (!hasDial || m.reduced) && "shadow-sm")}
          style={stageBox(KNOB)}
          initial={false}
          animate={knobSquash}
          transition={{ duration: 0.4 }}
        />
      </div>

      {/* Layer 2 — crisp unfiltered icons, interactive hit targets, and micro-label pills */}
      <div className="pointer-events-none absolute" style={stageStyle}>
        {hasDial
          ? list.map((action, i) => {
              const ActionIcon = action.icon ?? PlusIcon;
              const { x } = bubbleOffset(i, list.length);
              const bm = bubbleMotion(i);
              return (
                <motion.button
                  key={action.id}
                  type="button"
                  aria-label={action.label}
                  title={action.label}
                  tabIndex={fanned ? 0 : -1}
                  aria-hidden={!fanned}
                  onClick={() => {
                    setDialOpen(false);
                    action.onSelect();
                  }}
                  className={cn(
                    "group absolute grid place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    fgClass,
                    fanned ? "pointer-events-auto" : "pointer-events-none",
                  )}
                  style={stageBox(BUBBLE)}
                  initial={false}
                  animate={{ ...bm.animate, opacity: fanned ? 1 : 0 }}
                  transition={{ ...bm.transition, opacity: { duration: 0.14 } }}
                  whileTap={m.reduced ? undefined : { scale: 0.88 }}
                >
                  <ActionIcon className="size-4 transition-transform duration-fast ease-spring group-hover:scale-110 motion-reduced:group-hover:scale-100" />
                  <motion.span
                    aria-hidden
                    data-slot="mobile-dock-action-label"
                    initial={false}
                    animate={
                      fanned
                        ? { opacity: 1, y: 0, scale: 1 }
                        : { opacity: 0, y: m.reduced ? 0 : -4, scale: m.reduced ? 1 : 0.9 }
                    }
                    transition={{
                      duration: m.reduced ? 0.08 : 0.16,
                      delay: fanned && !m.reduced ? i * 0.04 + 0.12 : 0,
                      ease: m.ease.enter,
                    }}
                    className={cn(
                      "pointer-events-none absolute top-full mt-1 whitespace-nowrap rounded-pill border border-line bg-surface-overlay px-2 py-0.5 text-2xs leading-tight font-medium text-foreground shadow-overlay surface-overlay transition-colors group-hover:border-primary/40 group-hover:text-primary",
                      actionLabelAlign(x),
                    )}
                  >
                    {action.label}
                  </motion.span>
                </motion.button>
              );
            })
          : null}
        <motion.button
          type="button"
          aria-label={single ? single.label : label}
          aria-expanded={hasDial ? dialOpen : undefined}
          onClick={handleMainClick}
          className={cn(
            "pointer-events-auto absolute grid place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            fgClass,
          )}
          style={stageBox(KNOB)}
          initial={false}
          animate={knobSquash}
          transition={{ duration: 0.4 }}
          whileTap={m.reduced ? undefined : { scale: 0.9 }}
        >
          <span
            className={cn(
              "grid place-items-center transition-transform duration-base ease-spring [&_svg]:size-4.5",
              fanned && "rotate-135",
            )}
          >
            {icon ?? (SingleIcon ? <SingleIcon /> : <PlusIcon />)}
          </span>
        </motion.button>
      </div>
    </div>
  );
}

export interface MobileDockDrawerProps extends React.ComponentProps<"div"> {
  /** Optional label shown at the top of the swipe-up overflow sheet. */
  heading?: string;
}

function MobileDockDrawer({ heading, className, children, ...props }: MobileDockDrawerProps) {
  const { variant, expanded, registerDrawer } = useMobileDock();
  const m = useMotionPreset();
  const isDockedEdge = variant === "dock" || variant === "tab-bar";

  const refCallback = React.useCallback(
    (node: HTMLDivElement | null) => {
      registerDrawer(node);
    },
    [registerDrawer],
  );

  if (!isDockedEdge) {
    return (
      <>
        <div ref={refCallback} className="sr-only" aria-hidden />
        <AnimatePresence>
          {expanded ? (
            <motion.div
              key="floating-drawer"
              data-slot="mobile-dock-drawer"
              initial={m.reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={m.reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
              transition={m.spring.snappy}
              className={cn(
                "pointer-events-auto w-full max-w-[332px] rounded-(--overlay-radius) border border-line bg-surface-overlay p-3 shadow-overlay surface-overlay",
                variant === "pill" && "border-inverse-foreground/15 bg-inverse text-inverse-foreground",
                className,
              )}
            >
              {heading ? (
                <p
                  className={cn(
                    "mb-2 px-1 text-xs font-medium",
                    variant === "pill" ? "text-inverse-foreground/70" : "text-muted-foreground",
                  )}
                >
                  {heading}
                </p>
              ) : null}
              <div className="grid grid-cols-4 gap-1" {...props}>
                {children}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </>
    );
  }

  return (
    <div
      ref={refCallback}
      data-slot="mobile-dock-drawer"
      aria-hidden={!expanded}
      inert={!expanded}
      className={cn("pt-1 pb-2.5", className)}
      {...props}
    >
      <span aria-hidden className="mx-4 mb-2 block h-px bg-line" />
      {heading ? <p className="mb-1.5 px-4 text-xs font-medium text-muted-foreground">{heading}</p> : null}
      <div className="grid grid-cols-4 gap-y-1 px-2">{children}</div>
    </div>
  );
}

export interface MobileDockDrawerTriggerProps extends Omit<React.ComponentProps<"button">, "children"> {
  icon?: React.ReactNode;
  label?: string;
  captioned?: boolean;
}

function MobileDockDrawerTrigger({
  icon,
  label = "More",
  captioned = false,
  className,
  onClick,
  ...props
}: MobileDockDrawerTriggerProps) {
  const { expanded, setExpanded, setDialOpen } = useMobileDock();

  return (
    <button
      type="button"
      data-slot="mobile-dock-drawer-trigger"
      data-state={expanded ? "open" : "closed"}
      aria-expanded={expanded}
      aria-label={label}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) {
          setDialOpen(false);
          setExpanded(!expanded);
        }
      }}
      className={cn(
        "relative z-10 flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        expanded && "text-primary",
        className,
      )}
      {...props}
    >
      <span className="grid size-9 place-items-center [&_svg]:size-4.5">{icon ?? <MoreHorizontalIcon />}</span>
      <span className={cn("max-w-full truncate text-2xs leading-tight font-medium", !captioned && "sr-only")}>
        {label}
      </span>
    </button>
  );
}

export { MobileDock, MobileDockAction, MobileDockBar, MobileDockDrawer, MobileDockDrawerTrigger, MobileDockItem };
