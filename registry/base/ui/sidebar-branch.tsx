"use client";

/**
 * Nested navigation for `Sidebar`: collapsible branches drawn on a trunk (`SidebarBranch*`) and the
 * plain sub-menu (`SidebarMenuSub*`), which becomes a trunk when the sidebar's design is `branched`.
 * Import from `ui/sidebar`, which re-exports them.
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { assignRef, SidebarInstanceContext } from "@/registry/base/lib/sidebar-context";
import { Collapsible, CollapsibleContent } from "@/registry/base/ui/collapsible";
import { SidebarMenuButton } from "@/registry/base/ui/sidebar-parts";
import { ChevronRightIcon } from "@/registry/core/lib/icons";
import { Slot } from "@/registry/core/lib/slot";
import { cn } from "@/registry/core/lib/utils";

const SB_TRUNK_X = 10;
const SB_BRANCH_END_X = 22;
const SB_ELBOW_R = 7;

/** The bend that leaves the trunk at height `y` for a row. */
function buildBranchElbow(y: number): string {
  const r = Math.min(SB_ELBOW_R, Math.max(0, y));
  return `M ${SB_TRUNK_X} ${y - r} Q ${SB_TRUNK_X} ${y} ${SB_TRUNK_X + r} ${y} L ${SB_BRANCH_END_X} ${y}`;
}

interface SidebarBranchGroupCtx {
  readonly open: boolean;
  readonly setOpen: (open: boolean) => void;
  readonly branchId: string;
  readonly triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const SidebarBranchGroupContext = /* @__PURE__ */ React.createContext<SidebarBranchGroupCtx | null>(null);

interface SidebarBranchListCtx {
  readonly registerItem: (id: string, el: HTMLElement | null, active: boolean) => void;
  readonly setHighlightedId: (id: string | null) => void;
}

const SidebarBranchListContext = /* @__PURE__ */ React.createContext<SidebarBranchListCtx | null>(null);

export interface SidebarBranchProps extends React.ComponentProps<"li"> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** Composable collapsible branched menu item inside `SidebarMenu`. */
function SidebarBranch({ open: openProp, defaultOpen = true, onOpenChange, className, ...props }: SidebarBranchProps) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const branchId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const value = React.useMemo(() => ({ open, setOpen, branchId, triggerRef }), [open, setOpen, branchId]);

  return (
    <SidebarBranchGroupContext.Provider value={value}>
      <li
        data-slot="sidebar-branch"
        data-state={open ? "open" : "closed"}
        className={cn("group/branch relative flex flex-col", className)}
        {...props}
      />
    </SidebarBranchGroupContext.Provider>
  );
}

export interface SidebarBranchTriggerProps extends React.ComponentProps<"button"> {
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  tooltip?: string;
}

function SidebarBranchTrigger({
  icon,
  badge,
  tooltip,
  className,
  onClick,
  onKeyDown,
  ref,
  children,
  ...props
}: SidebarBranchTriggerProps) {
  const ctx = React.useContext(SidebarBranchGroupContext);
  if (!ctx) throw new Error("SidebarBranchTrigger must be used inside <SidebarBranch>.");

  const setTriggerRef = React.useCallback(
    (node: HTMLButtonElement | null) => {
      ctx.triggerRef.current = node;
      assignRef(ref, node);
    },
    [ctx.triggerRef, ref],
  );

  const focusFirstBranchItem = () => {
    if (typeof document === "undefined") return;
    const panel = document.getElementById(ctx.branchId);
    const first = panel?.querySelector<HTMLElement>(
      '[data-slot="sidebar-branch-item"]:not(:disabled), [data-slot="sidebar-menu-sub-button"]:not([aria-disabled="true"])',
    );
    first?.focus();
  };

  return (
    <SidebarMenuButton
      ref={setTriggerRef}
      data-slot="sidebar-branch-trigger"
      data-state={ctx.open ? "open" : "closed"}
      aria-expanded={ctx.open}
      aria-controls={ctx.branchId}
      tooltip={tooltip}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) ctx.setOpen(!ctx.open);
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          if (!ctx.open) ctx.setOpen(true);
          else focusFirstBranchItem();
        } else if (e.key === "ArrowDown" && ctx.open) {
          e.preventDefault();
          focusFirstBranchItem();
        } else if (e.key === "ArrowLeft" && ctx.open) {
          e.preventDefault();
          ctx.setOpen(false);
        }
      }}
      className={cn(
        "font-medium",
        // Folded to icons, the branch answers for its current page, which cannot be seen.
        "group-data-[collapsible=icon]:group-has-[[data-slot=sidebar-branch-item][data-active],[data-slot=sidebar-menu-sub-button][data-active=true]]/branch:bg-selected group-data-[collapsible=icon]:group-has-[[data-slot=sidebar-branch-item][data-active],[data-slot=sidebar-menu-sub-button][data-active=true]]/branch:text-selected-foreground",
        className,
      )}
      {...props}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {badge !== undefined ? (
        <span className="ml-auto shrink-0 rounded-(--badge-radius) bg-muted px-1.5 py-0.5 text-2xs leading-none font-medium text-muted-foreground tabular-nums group-data-[collapsible=icon]:hidden">
          {badge}
        </span>
      ) : null}
      <ChevronRightIcon
        aria-hidden
        className={cn(
          "ml-auto size-3.5 shrink-0 text-muted-foreground transition-transform duration-fast ease-standard motion-reduced:transition-none group-data-[collapsible=icon]:hidden",
          ctx.open && "rotate-90",
        )}
      />
    </SidebarMenuButton>
  );
}

function BranchedSvgTrack({
  listRef,
  itemsRef,
  highlightedId,
  itemsVersion,
  children,
  className,
  onMouseLeave,
  onKeyDown,
  ref,
  ...props
}: React.ComponentProps<"ul"> & {
  listRef: React.RefObject<HTMLUListElement | null>;
  itemsRef: React.RefObject<Map<string, { id: string; el: HTMLElement; active: boolean }>>;
  highlightedId: string | null;
  itemsVersion: number;
}) {
  const branchGroup = React.useContext(SidebarBranchGroupContext);
  const [geo, setGeo] = React.useState<{
    height: number;
    ys: number[];
    activeY: number | null;
    highlightedY: number | null;
  }>({ height: 0, ys: [], activeY: null, highlightedY: null });

  const setUlRef = React.useCallback(
    (node: HTMLUListElement | null) => {
      listRef.current = node;
      assignRef(ref, node);
    },
    [listRef, ref],
  );

  const measure = React.useCallback(() => {
    const container = listRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const height = cRect.height > 0 ? Math.round(cRect.height) : container.offsetHeight;
    const ys: number[] = [];
    let activeY: number | null = null;
    let highlightedY: number | null = null;

    const measured = Array.from(itemsRef.current.values()).map((entry) => {
      const r = entry.el.getBoundingClientRect();
      const y =
        cRect.height > 0 && r.height > 0
          ? r.top - cRect.top + r.height / 2
          : entry.el.offsetTop + entry.el.offsetHeight / 2;
      return { entry, y };
    });
    measured.sort((a, b) => a.y - b.y);

    for (const { entry, y } of measured) {
      ys.push(y);
      if (entry.active) activeY = y;
      if (entry.id === highlightedId) highlightedY = y;
    }

    setGeo((prev) => {
      const same = prev.ys.length === ys.length && prev.ys.every((v, i) => Math.abs(v - (ys[i] ?? 0)) < 0.5);
      if (prev.height === height && same && prev.activeY === activeY && prev.highlightedY === highlightedY) {
        return prev;
      }
      return { height, ys, activeY, highlightedY };
    });
  }, [highlightedId, itemsRef, listRef]);

  React.useLayoutEffect(() => {
    void itemsVersion;
    measure();
    const container = listRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    return () => ro.disconnect();
  }, [measure, listRef, itemsVersion]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const container = listRef.current;
    if (!container) return;

    const focusables = Array.from(
      container.querySelectorAll<HTMLElement>(
        '[data-slot="sidebar-branch-item"]:not(:disabled), [data-slot="sidebar-menu-sub-button"]:not([aria-disabled="true"])',
      ),
    );
    if (focusables.length === 0) return;

    const currentIndex =
      document.activeElement instanceof HTMLElement ? focusables.indexOf(document.activeElement) : -1;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = focusables[(currentIndex + 1 + focusables.length) % focusables.length];
      next?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = focusables[(currentIndex - 1 + focusables.length) % focusables.length];
      prev?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      focusables[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      focusables[focusables.length - 1]?.focus();
    } else if (e.key === "ArrowLeft" && branchGroup) {
      e.preventDefault();
      branchGroup.setOpen(false);
      branchGroup.triggerRef.current?.focus();
    } else if (e.key === "ArrowRight") {
      const activeEl = currentIndex >= 0 ? focusables[currentIndex] : null;
      if (activeEl?.getAttribute("aria-expanded") === "false") {
        e.preventDefault();
        activeEl.click();
      }
    }
  };

  const focusY = geo.highlightedY ?? geo.activeY;
  const lastY = geo.ys.at(-1) ?? 0;
  const trunkEndY = Math.max(0, lastY - SB_ELBOW_R);
  const glide = "transition-transform duration-(--nerve-lead) ease-(--nerve-ease-lead) motion-reduced:transition-none";

  return (
    <ul
      ref={setUlRef}
      data-slot="sidebar-branch-list"
      onMouseLeave={onMouseLeave}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative ml-2.5 flex min-w-0 flex-col gap-0.5 pt-1 pr-1 pb-1.5 pl-6 group-data-[collapsible=icon]:hidden",
        className,
      )}
      {...props}
    >
      {geo.height > 0 && geo.ys.length > 0 ? (
        <svg
          aria-hidden
          width={24}
          height={geo.height}
          viewBox={`0 0 24 ${geo.height}`}
          fill="none"
          className="pointer-events-none absolute top-0 left-0 overflow-visible"
        >
          <line
            x1={SB_TRUNK_X}
            y1={0}
            x2={SB_TRUNK_X}
            y2={trunkEndY}
            stroke="currentColor"
            strokeWidth={1.25}
            strokeLinecap="round"
            className="text-sidebar-border group-data-[design=organic]:text-line-strong/60"
          />
          {geo.ys.map((y, idx) => (
            <path
              key={idx}
              d={buildBranchElbow(y)}
              stroke="currentColor"
              strokeWidth={1.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-sidebar-border group-data-[design=organic]:text-line-strong/60"
            />
          ))}
          {focusY !== null ? (
            <>
              {/* The lit path is two pieces moved by transforms alone: a line that stretches down the
                  trunk, and a bend that slides with the row. */}
              <rect
                x={SB_TRUNK_X - 0.875}
                y={0}
                width={1.75}
                height={1}
                style={{ transform: `scaleY(${Math.max(0, focusY - SB_ELBOW_R)})` }}
                className={cn("fill-primary", glide)}
              />
              <g style={{ transform: `translateY(${focusY}px)` }} className={cn("text-primary", glide)}>
                <path
                  d={`M ${SB_TRUNK_X} ${-SB_ELBOW_R} Q ${SB_TRUNK_X} 0 ${SB_TRUNK_X + SB_ELBOW_R} 0 L ${SB_BRANCH_END_X} 0`}
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                />
                <circle cx={SB_BRANCH_END_X} cy={0} r={2.25} className="fill-primary" />
              </g>
            </>
          ) : null}
        </svg>
      ) : (
        <span aria-hidden className="pointer-events-none absolute top-0 bottom-3 left-2.5 w-px bg-sidebar-border" />
      )}
      <SelectionMark
        data-slot="sidebar-branch-indicator"
        active='[data-slot="sidebar-branch-item"][data-active], [data-slot="sidebar-menu-sub-button"][data-active="true"]'
        follow={false}
        className="rounded-(--nav-radius) bg-selected shadow-(--nav-shadow-active) group-data-[design=organic]:bg-background"
      />
      {children}
    </ul>
  );
}

function SidebarBranchContent({ className, children, ...props }: React.ComponentProps<"ul">) {
  const ctx = React.useContext(SidebarBranchGroupContext);
  if (!ctx) throw new Error("SidebarBranchContent must be used inside <SidebarBranch>.");
  const listRef = React.useRef<HTMLUListElement>(null);
  const itemsRef = React.useRef<Map<string, { id: string; el: HTMLElement; active: boolean }>>(new Map());
  const [highlightedId, setHighlightedId] = React.useState<string | null>(null);
  const [itemsVersion, bump] = React.useReducer((n: number) => n + 1, 0);

  const registerItem = React.useCallback((id: string, el: HTMLElement | null, active: boolean) => {
    if (el) itemsRef.current.set(id, { id, el, active });
    else itemsRef.current.delete(id);
    bump();
  }, []);

  const listCtx = React.useMemo<SidebarBranchListCtx>(() => ({ registerItem, setHighlightedId }), [registerItem]);

  return (
    <Collapsible open={ctx.open} data-slot="sidebar-branch-panel">
      <CollapsibleContent
        id={ctx.branchId}
        data-slot="sidebar-branch-content"
        className="group-data-[collapsible=icon]:hidden"
      >
        <SidebarBranchListContext.Provider value={listCtx}>
          <BranchedSvgTrack
            listRef={listRef}
            itemsRef={itemsRef}
            highlightedId={highlightedId}
            itemsVersion={itemsVersion}
            onMouseLeave={() => setHighlightedId(null)}
            className={className}
            {...props}
          >
            {children}
          </BranchedSvgTrack>
        </SidebarBranchListContext.Provider>
      </CollapsibleContent>
    </Collapsible>
  );
}

export interface SidebarBranchItemProps extends React.ComponentProps<"button"> {
  active?: boolean;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  asChild?: boolean;
}

function SidebarBranchItem({
  active = false,
  icon,
  badge,
  asChild = false,
  className,
  onMouseEnter,
  onFocus,
  onBlur,
  children,
  ref,
  ...props
}: SidebarBranchItemProps) {
  const id = React.useId();
  const branch = React.useContext(SidebarBranchListContext);
  const itemRef = React.useRef<HTMLElement | null>(null);
  const Comp = asChild ? Slot : "button";

  const setItemRef = React.useCallback(
    (node: HTMLElement | null) => {
      itemRef.current = node;
      assignRef(ref, node as HTMLButtonElement | null);
    },
    [ref],
  );

  React.useLayoutEffect(() => {
    branch?.registerItem(id, itemRef.current, active);
    return () => branch?.registerItem(id, null, false);
  }, [branch, id, active]);

  return (
    <li data-slot="sidebar-branch-item-wrap" className="relative">
      <Comp
        ref={setItemRef as React.Ref<HTMLButtonElement>}
        type={asChild ? undefined : "button"}
        data-slot="sidebar-branch-item"
        data-active={active || undefined}
        aria-current={active ? "page" : undefined}
        onMouseEnter={(e) => {
          branch?.setHighlightedId(id);
          onMouseEnter?.(e);
        }}
        onFocus={(e) => {
          branch?.setHighlightedId(id);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          branch?.setHighlightedId(null);
          onBlur?.(e);
        }}
        className={cn(
          "relative flex h-7.5 w-full items-center gap-2 rounded-(--nav-radius) px-2 text-left text-sm text-muted-foreground outline-none transition-colors duration-fast ease-standard",
          "hover:bg-accent/70 hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          "data-[active]:bg-selected data-[active]:font-medium data-[active]:text-selected-foreground data-[active]:shadow-(--nav-shadow-active)",
          "group-data-[design=organic]:text-muted-foreground group-data-[design=organic]:hover:bg-foreground/8 group-data-[design=organic]:hover:text-foreground group-data-[design=organic]:data-[active]:bg-background group-data-[design=organic]:data-[active]:text-foreground",
          "in-[[data-slot=sidebar-branch-list][data-indicator]]:data-active:bg-transparent! in-[[data-slot=sidebar-branch-list][data-indicator]]:data-active:shadow-none!",
          className,
        )}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {icon ? (
              <span aria-hidden className="flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3.5">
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
    </li>
  );
}

/* ── SidebarMenuSub (standard OR auto-branched when design === "branched") ── */

function SidebarMenuSub({
  branched,
  className,
  children,
  ...props
}: React.ComponentProps<"ul"> & { branched?: boolean }) {
  const instance = React.useContext(SidebarInstanceContext);
  const useBranched = branched ?? instance?.design === "branched";
  const listRef = React.useRef<HTMLUListElement>(null);
  const itemsRef = React.useRef<Map<string, { id: string; el: HTMLElement; active: boolean }>>(new Map());
  const [highlightedId, setHighlightedId] = React.useState<string | null>(null);
  const [itemsVersion, bump] = React.useReducer((n: number) => n + 1, 0);

  const registerItem = React.useCallback((id: string, el: HTMLElement | null, active: boolean) => {
    if (el) itemsRef.current.set(id, { id, el, active });
    else itemsRef.current.delete(id);
    bump();
  }, []);

  const listCtx = React.useMemo<SidebarBranchListCtx>(() => ({ registerItem, setHighlightedId }), [registerItem]);

  if (useBranched) {
    return (
      <SidebarBranchListContext.Provider value={listCtx}>
        <BranchedSvgTrack
          listRef={listRef}
          itemsRef={itemsRef}
          highlightedId={highlightedId}
          itemsVersion={itemsVersion}
          onMouseLeave={() => setHighlightedId(null)}
          data-sidebar="menu-sub"
          className={className}
          {...props}
        >
          {children}
        </BranchedSvgTrack>
      </SidebarBranchListContext.Provider>
    );
  }

  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      className={cn(
        "mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5",
        "group-data-[collapsible=icon]:hidden",
        "group-data-[design=organic]:border-line-strong/60",
        className,
      )}
      {...props}
    >
      {children}
    </ul>
  );
}

function SidebarMenuSubItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={cn("group/menu-sub-item relative", className)}
      {...props}
    />
  );
}

function SidebarMenuSubButton({
  asChild = false,
  size = "md",
  isActive = false,
  className,
  onMouseEnter,
  onFocus,
  onBlur,
  ref,
  ...props
}: React.ComponentProps<"a"> & {
  asChild?: boolean;
  size?: "sm" | "md";
  isActive?: boolean;
}) {
  const Comp = asChild ? Slot : "a";
  const id = React.useId();
  const branch = React.useContext(SidebarBranchListContext);
  const elRef = React.useRef<HTMLElement | null>(null);

  const setElRef = React.useCallback(
    (node: HTMLElement | null) => {
      elRef.current = node;
      assignRef(ref, node as HTMLAnchorElement | null);
    },
    [ref],
  );

  React.useLayoutEffect(() => {
    branch?.registerItem(id, elRef.current, isActive);
    return () => branch?.registerItem(id, null, false);
  }, [branch, id, isActive]);

  return (
    <Comp
      ref={setElRef as React.Ref<HTMLAnchorElement>}
      data-slot="sidebar-menu-sub-button"
      data-sidebar="menu-sub-button"
      data-size={size}
      data-active={isActive}
      onMouseEnter={(e) => {
        branch?.setHighlightedId(id);
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        branch?.setHighlightedId(id);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        branch?.setHighlightedId(null);
        onBlur?.(e);
      }}
      className={cn(
        "relative flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-(--nav-radius) px-2 text-sidebar-foreground ring-sidebar-ring outline-hidden data-[active=true]:shadow-(--nav-shadow-active) hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 active:bg-accent active:text-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground",
        "data-[active=true]:bg-selected data-[active=true]:font-medium data-[active=true]:text-selected-foreground",
        "group-data-[design=organic]:text-muted-foreground group-data-[design=organic]:hover:bg-foreground/8 group-data-[design=organic]:hover:text-foreground group-data-[design=organic]:data-[active=true]:bg-background group-data-[design=organic]:data-[active=true]:text-foreground",
        "in-[[data-slot=sidebar-branch-list][data-indicator]]:data-[active=true]:bg-transparent! in-[[data-slot=sidebar-branch-list][data-indicator]]:data-[active=true]:shadow-none!",
        size === "sm" && "text-xs",
        size === "md" && "text-sm",
        "group-data-[collapsible=icon]:hidden",
        className,
      )}
      {...props}
    />
  );
}

export {
  SidebarBranch,
  SidebarBranchContent,
  SidebarBranchItem,
  SidebarBranchTrigger,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
};
