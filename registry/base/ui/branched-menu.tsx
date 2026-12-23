"use client";

/**
 * BranchedMenu — a collapsible vertical navigation menu where child items branch
 * off a vertical trunk, with an animated SVG elbow tracing from the trunk to the
 * active or hovered item.
 *
 * Parts: BranchedMenu, BranchedMenuGroup (`open`, `defaultOpen`, `onOpenChange`),
 * BranchedMenuTrigger (`icon`, `badge`, `asChild`), BranchedMenuBranch,
 * BranchedMenuItem (`active`, `icon`, `badge`, `asChild`).
 *
 * Keyboard: ArrowUp / ArrowDown / Home / End move across visible triggers and
 * items; ArrowRight opens a group or enters its branch; ArrowLeft closes a group
 * or returns from a branch item to its trigger.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { ChevronRightIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const TRUNK_X = 10;
const BRANCH_END_X = 22;
const ELBOW_RADIUS = 7;

interface ItemEntry {
  id: string;
  el: HTMLElement;
  active: boolean;
}

interface BranchedMenuGroupContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  branchId: string;
  triggerRef: React.RefObject<HTMLElement | null>;
}

const BranchedMenuGroupContext = React.createContext<BranchedMenuGroupContextValue | null>(null);

function useBranchedMenuGroup() {
  const ctx = React.useContext(BranchedMenuGroupContext);
  if (!ctx) throw new Error("BranchedMenuGroup parts must be used inside <BranchedMenuGroup>.");
  return ctx;
}

interface BranchedMenuBranchContextValue {
  registerItem: (id: string, el: HTMLElement | null, active: boolean) => void;
  setHighlightedId: (id: string | null) => void;
}

const BranchedMenuBranchContext = React.createContext<BranchedMenuBranchContextValue | null>(null);

export interface BranchedMenuProps extends React.ComponentProps<"nav"> {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function BranchedMenu({ className, effect, onKeyDown, ...props }: BranchedMenuProps) {
  const navRef = React.useRef<HTMLElement>(null);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;

    const nav = navRef.current;
    if (!nav) return;

    const nodes = Array.from(
      nav.querySelectorAll<HTMLElement>(
        '[data-slot="branched-menu-trigger"]:not([disabled]):not([aria-disabled="true"]), [data-slot="branched-menu-item"]:not([disabled]):not([aria-disabled="true"])',
      ),
    );
    if (nodes.length === 0) return;

    const currentIndex = nodes.indexOf(document.activeElement as HTMLElement);
    let nextIndex = currentIndex;

    if (event.key === "ArrowDown") nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % nodes.length;
    else if (event.key === "ArrowUp") nextIndex = currentIndex <= 0 ? nodes.length - 1 : currentIndex - 1;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = nodes.length - 1;

    const nextNode = nodes[nextIndex];
    if (nextIndex !== currentIndex && nextNode) {
      event.preventDefault();
      nextNode.focus();
    }
  };

  return (
    <nav
      ref={navRef}
      data-slot="branched-menu"
      onKeyDown={handleKeyDown}
      {...effectProps(effect)}
      className={cn("flex w-full flex-col gap-1 text-sm", effectClass(effect), className)}
      {...props}
    />
  );
}

export interface BranchedMenuGroupProps extends React.ComponentProps<"div"> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function BranchedMenuGroup({
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  className,
  ...props
}: BranchedMenuGroupProps) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const branchId = React.useId();
  const triggerRef = React.useRef<HTMLElement | null>(null);

  const value = React.useMemo(() => ({ open, setOpen, branchId, triggerRef }), [open, setOpen, branchId]);

  return (
    <BranchedMenuGroupContext.Provider value={value}>
      <div
        data-slot="branched-menu-group"
        data-state={open ? "open" : "closed"}
        className={cn("flex flex-col", className)}
        {...props}
      />
    </BranchedMenuGroupContext.Provider>
  );
}

export interface BranchedMenuTriggerProps extends React.ComponentProps<"button"> {
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  asChild?: boolean;
}

function BranchedMenuTrigger({
  icon,
  badge,
  asChild = false,
  className,
  onClick,
  onKeyDown,
  children,
  ...props
}: BranchedMenuTriggerProps) {
  const { open, setOpen, branchId, triggerRef } = useBranchedMenuGroup();
  const Comp = asChild ? Slot : "button";

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) setOpen(!open);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "ArrowRight") {
      if (!open) {
        event.preventDefault();
        setOpen(true);
      } else {
        const branch = document.getElementById(branchId);
        const first = branch?.querySelector<HTMLElement>(
          '[data-slot="branched-menu-item"]:not([disabled]):not([aria-disabled="true"])',
        );
        if (first) {
          event.preventDefault();
          first.focus();
        }
      }
    } else if (event.key === "ArrowLeft" && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  return (
    <Comp
      ref={triggerRef as React.Ref<HTMLButtonElement>}
      type={asChild ? undefined : "button"}
      data-slot="branched-menu-trigger"
      data-state={open ? "open" : "closed"}
      aria-expanded={open}
      aria-controls={branchId}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        "group/trigger flex w-full items-center gap-2 rounded-(--nav-radius) px-2 py-1.5 text-left text-sm font-medium text-foreground outline-none transition-colors duration-fast ease-standard",
        "hover:bg-accent/60 hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          <ChevronRightIcon
            aria-hidden
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-base ease-enter motion-reduced:transition-none",
              open && "rotate-90 text-foreground",
            )}
          />
          {icon ? (
            <span
              aria-hidden
              className="flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4"
            >
              {icon}
            </span>
          ) : null}
          <span className="min-w-0 flex-1 truncate">{children}</span>
          {badge !== undefined ? (
            <span className="ml-auto shrink-0 rounded-(--badge-radius) bg-muted px-1.5 py-0.5 text-2xs leading-none font-medium text-muted-foreground tabular-nums">
              {badge}
            </span>
          ) : null}
        </>
      )}
    </Comp>
  );
}

/** The bend that leaves the trunk at height `y` for a row. */
function buildElbowPath(y: number): string {
  const r = Math.min(ELBOW_RADIUS, Math.max(0, y));
  return `M ${TRUNK_X} ${y - r} Q ${TRUNK_X} ${y} ${TRUNK_X + r} ${y} L ${BRANCH_END_X} ${y}`;
}

export interface BranchedMenuBranchProps extends React.ComponentProps<"div"> {}

function BranchedMenuBranch({ className, children, ...props }: BranchedMenuBranchProps) {
  const { open, branchId } = useBranchedMenuGroup();
  const m = useMotionPreset();
  const listRef = React.useRef<HTMLDivElement>(null);
  const itemsRef = React.useRef<Map<string, ItemEntry>>(new Map());
  const [highlightedId, setHighlightedId] = React.useState<string | null>(null);
  const [geometry, setGeometry] = React.useState<{
    height: number;
    ys: number[];
    activeY: number | null;
    highlightedY: number | null;
  }>({ height: 0, ys: [], activeY: null, highlightedY: null });

  const measure = React.useCallback(() => {
    const container = listRef.current;
    if (!container) return;

    const height = container.offsetHeight;
    const ys: number[] = [];
    let activeY: number | null = null;
    let highlightedY: number | null = null;

    const entries = Array.from(itemsRef.current.values()).sort((a, b) => a.el.offsetTop - b.el.offsetTop);
    for (const entry of entries) {
      const y = entry.el.offsetTop + entry.el.offsetHeight / 2;
      ys.push(y);
      if (entry.active) activeY = y;
      if (entry.id === highlightedId) highlightedY = y;
    }

    setGeometry((prev) => {
      const sameYs = prev.ys.length === ys.length && prev.ys.every((v, i) => v === ys[i]);
      if (prev.height === height && sameYs && prev.activeY === activeY && prev.highlightedY === highlightedY) {
        return prev;
      }
      return { height, ys, activeY, highlightedY };
    });
  }, [highlightedId]);

  const registerItem = React.useCallback(
    (id: string, el: HTMLElement | null, active: boolean) => {
      if (el) itemsRef.current.set(id, { id, el, active });
      else itemsRef.current.delete(id);
      measure();
    },
    [measure],
  );

  React.useLayoutEffect(() => {
    if (!open) return;
    measure();
    const container = listRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [open, measure]);

  const ctx = React.useMemo<BranchedMenuBranchContextValue>(() => ({ registerItem, setHighlightedId }), [registerItem]);

  const focusY = geometry.highlightedY ?? geometry.activeY;
  const lastY = geometry.ys.at(-1) ?? 0;
  const trunkEndY = Math.max(0, lastY - ELBOW_RADIUS);
  const glide = "transition-transform duration-(--nerve-lead) ease-(--nerve-ease-lead) motion-reduced:transition-none";

  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          key="branch"
          id={branchId}
          data-slot="branched-menu-branch"
          initial={m.reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={m.reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
          transition={m.transition.base}
          className="overflow-hidden"
        >
          <BranchedMenuBranchContext.Provider value={ctx}>
            <div
              ref={listRef}
              data-slot="branched-menu-list"
              onMouseLeave={() => setHighlightedId(null)}
              className={cn("relative flex flex-col gap-0.5 pt-0.5 pr-1 pb-1 pl-6", className)}
              {...props}
            >
              {geometry.height > 0 && geometry.ys.length > 0 ? (
                <svg
                  aria-hidden
                  width={24}
                  height={geometry.height}
                  viewBox={`0 0 24 ${geometry.height}`}
                  fill="none"
                  className="pointer-events-none absolute top-0 left-0 overflow-visible"
                >
                  {/* Vertical trunk */}
                  <line
                    x1={TRUNK_X}
                    y1={0}
                    x2={TRUNK_X}
                    y2={trunkEndY}
                    stroke="currentColor"
                    strokeWidth={1.25}
                    strokeLinecap="round"
                    className="text-line"
                  />
                  {/* Passive branch elbows */}
                  {geometry.ys.map((y, index) => (
                    <path
                      key={index}
                      d={buildElbowPath(y)}
                      stroke="currentColor"
                      strokeWidth={1.25}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-line"
                    />
                  ))}
                  {/* Active / hovered animated elbow */}
                  {focusY !== null ? (
                    <>
                      {/* Two pieces moved by transforms alone: a line that stretches down the trunk, and
                          a bend that slides with the row. */}
                      <rect
                        x={TRUNK_X - 0.875}
                        y={0}
                        width={1.75}
                        height={1}
                        style={{ transform: `scaleY(${Math.max(0, focusY - ELBOW_RADIUS)})` }}
                        className={cn("fill-primary", glide)}
                      />
                      <g style={{ transform: `translateY(${focusY}px)` }} className={cn("text-primary", glide)}>
                        <path
                          d={`M ${TRUNK_X} ${-ELBOW_RADIUS} Q ${TRUNK_X} 0 ${TRUNK_X + ELBOW_RADIUS} 0 L ${BRANCH_END_X} 0`}
                          stroke="currentColor"
                          strokeWidth={1.75}
                          strokeLinecap="round"
                        />
                        <circle cx={BRANCH_END_X} cy={0} r={2.25} className="fill-primary" />
                      </g>
                    </>
                  ) : null}
                </svg>
              ) : (
                <span aria-hidden className="pointer-events-none absolute top-0 bottom-3 left-2.5 w-px bg-line" />
              )}
              <SelectionMark
                data-slot="branched-menu-indicator"
                active='[data-slot="branched-menu-item"][data-active]'
                follow={false}
                className="rounded-(--nav-radius) bg-selected shadow-(--nav-shadow-active)"
              />
              {children}
            </div>
          </BranchedMenuBranchContext.Provider>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export interface BranchedMenuItemProps extends React.ComponentProps<"button"> {
  active?: boolean;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  asChild?: boolean;
}

function BranchedMenuItem({
  active = false,
  icon,
  badge,
  asChild = false,
  className,
  onMouseEnter,
  onFocus,
  onBlur,
  onKeyDown,
  children,
  ...props
}: BranchedMenuItemProps) {
  const id = React.useId();
  const branch = React.useContext(BranchedMenuBranchContext);
  const group = React.useContext(BranchedMenuGroupContext);
  const itemRef = React.useRef<HTMLElement | null>(null);
  const Comp = asChild ? Slot : "button";

  React.useLayoutEffect(() => {
    branch?.registerItem(id, itemRef.current, active);
    return () => branch?.registerItem(id, null, false);
  }, [branch, id, active]);

  const handleMouseEnter = (event: React.MouseEvent<HTMLButtonElement>) => {
    branch?.setHighlightedId(id);
    onMouseEnter?.(event);
  };

  const handleFocus = (event: React.FocusEvent<HTMLButtonElement>) => {
    branch?.setHighlightedId(id);
    onFocus?.(event);
  };

  const handleBlur = (event: React.FocusEvent<HTMLButtonElement>) => {
    branch?.setHighlightedId(null);
    onBlur?.(event);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "ArrowLeft" && group?.triggerRef.current) {
      event.preventDefault();
      group.triggerRef.current.focus();
    }
  };

  return (
    <Comp
      ref={itemRef as React.Ref<HTMLButtonElement>}
      type={asChild ? undefined : "button"}
      data-slot="branched-menu-item"
      data-active={active || undefined}
      aria-current={active ? "page" : undefined}
      onMouseEnter={handleMouseEnter}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative flex w-full items-center gap-2 rounded-(--nav-radius) px-2.5 py-1.5 text-left text-sm text-muted-foreground outline-none transition-colors duration-fast ease-standard",
        "hover:bg-accent/60 hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "data-[active]:bg-selected data-[active]:font-medium data-[active]:text-selected-foreground",
        "in-[[data-slot=branched-menu-list][data-indicator]]:data-active:bg-transparent!",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {icon ? (
            <span
              aria-hidden
              className={cn(
                "flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3.5",
                active ? "text-current" : "text-muted-foreground",
              )}
            >
              {icon}
            </span>
          ) : null}
          <span className="min-w-0 flex-1 truncate">{children}</span>
          {badge !== undefined ? (
            <span className="ml-auto shrink-0 rounded-(--badge-radius) bg-muted px-1.5 py-0.5 text-2xs leading-none font-medium text-muted-foreground tabular-nums">
              {badge}
            </span>
          ) : null}
        </>
      )}
    </Comp>
  );
}

export { BranchedMenu, BranchedMenuBranch, BranchedMenuGroup, BranchedMenuItem, BranchedMenuTrigger };
