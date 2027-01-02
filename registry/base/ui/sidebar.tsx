"use client";

/**
 * Sidebar — a modular, multi-slot, animated application navigation system.
 *
 * Supports multiple concurrent sidebars (`slot="primary" | "secondary" | "inspector"` on
 * left, dual-left, or right), drag-to-resize width (`resizable`, `SidebarRail`),
 * appearance settings (`design`: classic | organic | flyout | branched | bento;
 * `variant`: sidebar | floating | inset | merged; `collapsible`: icon | offcanvas | none;
 * `hoverMode`: none | expand | flyout; `mobileMode`: sheet | dock | floating-dock |
 * pill-dock | tab-bar | glass-island), animated branched sub-menus (`SidebarBranch*`),
 * floating flyout panels (`SidebarFlyout*`), automatic mobile bottom dock transformation
 * (`MobileDock`), and an embeddable appearance & section customizer (`SidebarCustomizer`).
 *
 * Parts: SidebarProvider, Sidebar, SidebarTrigger, SidebarTriggerGroup, SidebarRail, SidebarInset,
 * SidebarHeader, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel,
 * SidebarGroupAction, SidebarGroupContent, SidebarMenu, SidebarMenuItem,
 * SidebarMenuButton, SidebarMenuAction, SidebarMenuBadge, SidebarMenuSkeleton,
 * SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton, SidebarInput,
 * SidebarSeparator, SidebarBranch, SidebarBranchTrigger, SidebarBranchContent,
 * SidebarBranchItem, SidebarFlyout, SidebarFlyoutHeader, SidebarFlyoutSection,
 * SidebarFlyoutItem, SidebarFlyoutFooter, SidebarMobileBar, SidebarCustomizer.
 * Hooks: useSidebar, useSidebarAppearance, useSidebarLayout (effective design, collapsible,
 * canCollapse, state… of a slot). The provider's wrapper mirrors the primary slot as
 * `data-sidebar-design | -variant | -side | -collapsible | -hover-mode | -mobile-mode |
 * -can-collapse | -state`, for `group-data-[sidebar-can-collapse=false]/sidebar-wrapper:hidden`.
 * In a header, wrap the trigger and its separator in `SidebarTriggerGroup` so they hide together.
 */
import * as React from "react";
import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import {
  DEFAULT_SIDEBAR_APPEARANCE,
  DEFAULT_SIDEBAR_LAYOUT,
  ORGANIC_SURFACE_STYLE,
  resolveMobileDockVariant,
  resolveSidebarLayout,
  resolveSidebarState,
  SIDEBAR_COOKIE_MAX_AGE,
  SIDEBAR_COOKIE_NAME,
  SIDEBAR_KEYBOARD_SHORTCUT,
  SIDEBAR_WIDTH,
  SIDEBAR_WIDTH_ICON,
  type SidebarAppearance,
  type SidebarCollapsible,
  type SidebarDesign,
  type SidebarHoverMode,
  SidebarInstanceContext,
  type SidebarInstanceContextValue,
  type SidebarLayout,
  type SidebarMobileMode,
  type SidebarMobileNavItem,
  SidebarProviderContext,
  type SidebarProviderContextValue,
  type SidebarSide,
  type SidebarVariant,
  sameLayout,
  useSidebar,
  useSidebarAppearance,
  useSidebarLayout,
} from "@/registry/base/lib/sidebar-context";
import type { MobileDockQuickAction } from "@/registry/base/ui/mobile-dock";
import { TooltipProvider } from "@/registry/base/ui/tooltip";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type {
  SidebarAppearance,
  SidebarCollapsible,
  SidebarDesign,
  SidebarHoverMode,
  SidebarLayout,
  SidebarMobileMode,
  SidebarMobileNavItem,
  SidebarSide,
  SidebarState,
  SidebarVariant,
  UseSidebarLayoutReturn,
  UseSidebarReturn,
} from "@/registry/base/lib/sidebar-context";
export { DEFAULT_SIDEBAR_APPEARANCE } from "@/registry/base/lib/sidebar-context";
export * from "@/registry/base/ui/sidebar-branch";
export * from "@/registry/base/ui/sidebar-customizer";
export * from "@/registry/base/ui/sidebar-flyout";
export * from "@/registry/base/ui/sidebar-parts";

// Sheet, drawer and dock: only a small screen downloads them.
const SidebarMobile = React.lazy(() => import("./sidebar-mobile"));

export interface SidebarProviderProps extends React.ComponentProps<"div"> {
  /** Initial open state for the `"primary"` sidebar. */
  defaultOpen?: boolean;
  /** Controlled open state for the `"primary"` sidebar. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Initial open states for named sidebar slots (`primary`, `secondary`, `inspector`…). */
  defaultSlots?: Readonly<Record<string, boolean>>;
  /** Controlled open states for named slots. */
  slots?: Readonly<Record<string, boolean>>;
  onSlotOpenChange?: (slot: string, open: boolean) => void;
  /** Global sidebar appearance settings (connectable to Appearance settings). */
  appearance?: Partial<SidebarAppearance>;
  defaultAppearance?: Partial<SidebarAppearance>;
  onAppearanceChange?: (appearance: SidebarAppearance) => void;
  /** Optional localStorage key to persist user appearance choices across reloads. */
  persistKey?: string;
  /** Keep sidebars positioned inside this wrapper instead of viewport `fixed` (ideal for previews & multi-pane frames). */
  contained?: boolean;
  /** Force mobile rendering (useful for responsive previews and testing). */
  forceMobile?: boolean;
  /** Disable the ⌘B / Ctrl+B keyboard shortcut (useful when rendering multiple previews on one page). */
  disableShortcut?: boolean;
}

function readStoredAppearance(key: string | undefined): Partial<SidebarAppearance> | null {
  if (!key || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SidebarAppearance>;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  defaultSlots,
  slots: slotsProp,
  onSlotOpenChange,
  appearance: appearanceProp,
  defaultAppearance,
  onAppearanceChange,
  persistKey,
  contained = false,
  forceMobile,
  disableShortcut = false,
  className,
  style,
  children,
  ...props
}: SidebarProviderProps) {
  const detectedMobile = useIsMobile();
  const isMobile = forceMobile ?? detectedMobile;
  const [openMobile, setOpenMobile] = React.useState(false);

  const [internalSlots, setInternalSlots] = React.useState<Record<string, boolean>>(() => ({
    primary: defaultOpen,
    ...defaultSlots,
  }));
  const [internalAppearance, setInternalAppearance] = React.useState<SidebarAppearance>(() => ({
    ...DEFAULT_SIDEBAR_APPEARANCE,
    ...defaultAppearance,
    ...readStoredAppearance(persistKey),
  }));

  const appearance = React.useMemo<SidebarAppearance>(
    () => ({
      ...internalAppearance,
      ...appearanceProp,
    }),
    [internalAppearance, appearanceProp],
  );

  const [slotLayouts, setSlotLayouts] = React.useState<Readonly<Record<string, SidebarLayout>>>({});

  const registerSlotLayout = React.useCallback((slot: string, layout: SidebarLayout | null) => {
    setSlotLayouts((prev) => {
      const current = prev[slot];
      if (layout === null) {
        if (!current) return prev;
        const { [slot]: _removed, ...rest } = prev;
        return rest;
      }
      return current && sameLayout(current, layout) ? prev : { ...prev, [slot]: layout };
    });
  }, []);

  const primaryFallback = React.useMemo(() => resolveSidebarLayout({}, appearance), [appearance]);
  const getSlotLayout = React.useCallback(
    (slot: string) => slotLayouts[slot] ?? (slot === "primary" ? primaryFallback : DEFAULT_SIDEBAR_LAYOUT),
    [slotLayouts, primaryFallback],
  );

  const setAppearance = React.useCallback(
    (patch: Partial<SidebarAppearance>) => {
      const next: SidebarAppearance = { ...appearance, ...patch };
      if (!appearanceProp) {
        setInternalAppearance(next);
      }
      if (persistKey && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(persistKey, JSON.stringify(next));
        } catch {
          // Storage unavailable
        }
      }
      onAppearanceChange?.(next);
    },
    [appearance, appearanceProp, persistKey, onAppearanceChange],
  );

  const slots = React.useMemo<Readonly<Record<string, boolean>>>(() => {
    const merged: Record<string, boolean> = { ...internalSlots, ...slotsProp };
    if (openProp !== undefined) merged.primary = openProp;
    return merged;
  }, [internalSlots, slotsProp, openProp]);

  const getSlotOpen = React.useCallback(
    (slot: string) => {
      if (slot in slots) return Boolean(slots[slot]);
      return true;
    },
    [slots],
  );

  const setSlotOpen = React.useCallback(
    (slot: string, value: boolean | ((prev: boolean) => boolean)) => {
      const current = slot in slots ? Boolean(slots[slot]) : true;
      const next = typeof value === "function" ? value(current) : value;

      if (slot === "primary" && setOpenProp) {
        setOpenProp(next);
      } else if (!slotsProp) {
        setInternalSlots((prev) => ({ ...prev, [slot]: next }));
      }
      onSlotOpenChange?.(slot, next);

      if (slot === "primary" && typeof document !== "undefined" && !contained) {
        // biome-ignore lint/suspicious/noDocumentCookie: the shadcn sidebar persists its state in a cookie
        document.cookie = `${SIDEBAR_COOKIE_NAME}=${next}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
      }
    },
    [slots, setOpenProp, slotsProp, onSlotOpenChange, contained],
  );

  const toggleSlot = React.useCallback(
    (slot: string) => {
      setSlotOpen(slot, (prev) => !prev);
    },
    [setSlotOpen],
  );

  React.useEffect(() => {
    if (disableShortcut || contained) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === SIDEBAR_KEYBOARD_SHORTCUT && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        if (isMobile) setOpenMobile((prev) => !prev);
        else toggleSlot("primary");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [disableShortcut, contained, isMobile, toggleSlot]);

  const contextValue = React.useMemo<SidebarProviderContextValue>(
    () => ({
      slots,
      getSlotOpen,
      setSlotOpen,
      toggleSlot,
      getSlotLayout,
      registerSlotLayout,
      openMobile,
      setOpenMobile,
      isMobile,
      contained,
      appearance,
      setAppearance,
    }),
    [
      slots,
      getSlotOpen,
      setSlotOpen,
      toggleSlot,
      getSlotLayout,
      registerSlotLayout,
      openMobile,
      isMobile,
      contained,
      appearance,
      setAppearance,
    ],
  );

  const primary = getSlotLayout("primary");

  return (
    <SidebarProviderContext.Provider value={contextValue}>
      <TooltipProvider>
        <div
          data-slot="sidebar-wrapper"
          data-contained={contained ? "true" : undefined}
          data-mobile-view={isMobile ? "true" : undefined}
          data-sidebar-design={primary.design}
          data-sidebar-variant={primary.variant}
          data-sidebar-side={primary.side}
          data-sidebar-collapsible={primary.collapsible}
          data-sidebar-hover-mode={primary.hoverMode}
          data-sidebar-mobile-mode={primary.mobileMode}
          data-sidebar-can-collapse={primary.canCollapse ? "true" : "false"}
          data-sidebar-state={resolveSidebarState(primary, getSlotOpen("primary"))}
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH,
              "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
              ...style,
            } as React.CSSProperties
          }
          className={cn(
            "group/sidebar-wrapper relative flex h-full min-h-svh w-full has-data-[variant=inset]:bg-sidebar",
            contained ? "min-h-0 overflow-hidden" : "overflow-x-clip",
            className,
          )}
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarProviderContext.Provider>
  );
}

const BULGE_H = 112;
const BULGE_BLEED = 4;
const BULGE_PROTRUSION = 18;
const BULGE_W = BULGE_BLEED + BULGE_PROTRUSION;

function OrganicEdgeBulge({ activeY, side }: { activeY: number | null; side: SidebarSide }) {
  if (activeY === null) return null;

  const isRight = side === "right";
  const midY = BULGE_H / 2;
  // 4px bleed tucked inside the inverse capsule guarantees zero subpixel seam gap at any DPR,
  // while vertical tangents at y=0, y=midY, and y=BULGE_H create smooth concave fillets.
  const d = isRight
    ? `M ${BULGE_W} 0 L ${BULGE_PROTRUSION} 0 C ${BULGE_PROTRUSION} 28, 0 32, 0 ${midY} C 0 ${BULGE_H - 32}, ${BULGE_PROTRUSION} ${BULGE_H - 28}, ${BULGE_PROTRUSION} ${BULGE_H} L ${BULGE_W} ${BULGE_H} Z`
    : `M 0 0 L ${BULGE_BLEED} 0 C ${BULGE_BLEED} 28, ${BULGE_W} 32, ${BULGE_W} ${midY} C ${BULGE_W} ${BULGE_H - 32}, ${BULGE_BLEED} ${BULGE_H - 28}, ${BULGE_BLEED} ${BULGE_H} L 0 ${BULGE_H} Z`;

  return (
    <div
      aria-hidden
      data-slot="sidebar-organic-bulge"
      style={{ transform: `translateY(${activeY - midY}px)` }}
      className={cn(
        "pointer-events-none absolute top-0 z-0 transition-transform duration-(--nerve-lead) ease-(--nerve-ease-lead) motion-reduced:transition-none",
        isRight ? "-left-[18px]" : "-right-[18px]",
      )}
    >
      <svg
        width={BULGE_W}
        height={BULGE_H}
        viewBox={`0 0 ${BULGE_W} ${BULGE_H}`}
        className="block overflow-visible"
        style={{ fill: "var(--sb-organic-bg)" }}
      >
        <path d={d} />
      </svg>
    </div>
  );
}

export interface SidebarProps extends React.ComponentProps<"div"> {
  /** Named sidebar slot for multi-sidebar layouts (`"primary"`, `"secondary"`, `"inspector"`, etc.). */
  slot?: string;
  side?: SidebarSide;
  variant?: SidebarVariant;
  collapsible?: SidebarCollapsible;
  /** Hover behavior when collapsed: `"expand"` expands on hover, `"flyout"` opens contextual flyouts. */
  hoverMode?: SidebarHoverMode;
  /** Animated visual design preset. */
  design?: SidebarDesign;
  /** Mobile presentation: slide-over `"sheet"` or automatic `MobileDock` (`"dock" | "floating-dock" | "pill-dock" | "tab-bar" | "glass-island"`). */
  mobileMode?: SidebarMobileMode;
  /** Items shown in the automatic mobile bottom bar when a dock `mobileMode` is active. */
  mobileItems?: readonly SidebarMobileNavItem[];
  /** Overflow items tucked into the mobile dock's swipe-up sheet. */
  mobileOverflowItems?: readonly SidebarMobileNavItem[];
  /** Optional center quick-action button for the mobile bottom bar (omit for a clean 4- or 5-tab bar). */
  mobileActions?: readonly MobileDockQuickAction[];
  /** Number of visible tabs in the mobile dock when no center action is shown (`4` or `5`). */
  mobileTabCount?: 4 | 5;
  /** Keep this sidebar contained inside its parent wrapper (inherits `SidebarProvider.contained`). */
  contained?: boolean;
  /** Width override for secondary or custom-width sidebars (e.g. `"18rem"` or `"260px"`). */
  width?: string;
  /** Allow dragging `SidebarRail` to resize the sidebar horizontally (default `true`). */
  resizable?: boolean;
  /** Minimum width in px when resizing (default `196`). */
  minWidth?: number;
  /** Maximum width in px when resizing (default `420`). */
  maxWidth?: number;
  /** Called while/after the user drags the resize rail. */
  onWidthChange?: (widthPx: number) => void;
  /** Material surface effect modifier applied to the sidebar surface. */
  effect?: EffectProp;
}

function Sidebar({
  slot = "primary",
  side: sideProp,
  variant: variantProp,
  collapsible: collapsibleProp,
  hoverMode: hoverModeProp,
  design: designProp,
  mobileMode: mobileModeProp,
  mobileItems,
  mobileOverflowItems,
  mobileActions,
  mobileTabCount,
  contained: containedProp,
  width,
  resizable = true,
  minWidth = 196,
  maxWidth = 420,
  onWidthChange,
  effect,
  className,
  style,
  onPointerEnter,
  onPointerLeave,
  children,
  ...props
}: SidebarProps) {
  const provider = React.useContext(SidebarProviderContext);
  if (!provider) {
    throw new Error("Sidebar must be used within a SidebarProvider.");
  }

  const instanceId = React.useId().replace(/[^a-zA-Z0-9-]/g, "");

  // Explicit props win; the primary slot then follows the provider's appearance (and the customizer).
  const inherited = slot === "primary" ? provider.appearance : null;
  const layout = React.useMemo(
    () =>
      resolveSidebarLayout(
        {
          side: sideProp,
          variant: variantProp,
          design: designProp,
          collapsible: collapsibleProp,
          hoverMode: hoverModeProp,
          mobileMode: mobileModeProp,
        },
        inherited,
      ),
    [sideProp, variantProp, designProp, collapsibleProp, hoverModeProp, mobileModeProp, inherited],
  );
  const { side, variant, design, collapsible, hoverMode, mobileMode } = layout;
  const contained = containedProp ?? provider.contained;

  const { registerSlotLayout } = provider;
  React.useEffect(() => {
    registerSlotLayout(slot, layout);
    return () => registerSlotLayout(slot, null);
  }, [registerSlotLayout, slot, layout]);

  const isMobile = provider.isMobile;
  const state = resolveSidebarState(layout, provider.getSlotOpen(slot));

  const [hovered, setHovered] = React.useState(false);
  const [resizedWidth, setResizedWidth] = React.useState<number | null>(null);
  const [isResizing, setIsResizing] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const innerRef = React.useRef<HTMLDivElement>(null);
  const activeItemsRef = React.useRef<Map<string, { el: HTMLElement; active: boolean }>>(new Map());
  const [organicActiveY, setOrganicActiveY] = React.useState<number | null>(null);

  const canHoverExpand = hoverMode === "expand" && state === "collapsed" && collapsible !== "none" && !isMobile;
  const effectiveState: "expanded" | "collapsed" =
    state === "expanded" || (canHoverExpand && hovered) ? "expanded" : "collapsed";
  const isIconCollapsed = effectiveState === "collapsed" && collapsible === "icon";
  const isOffcanvasCollapsed = effectiveState === "collapsed" && collapsible === "offcanvas";
  const canResizeNow = resizable && !isMobile && design !== "flyout" && effectiveState === "expanded";

  const measureCurrentWidth = React.useCallback(() => {
    const measured = innerRef.current?.getBoundingClientRect().width;
    if (measured && measured > 0) return Math.round(measured);
    return resizedWidth ?? 256;
  }, [resizedWidth]);

  const resizeBy = React.useCallback(
    (clientX: number, startX: number, startWidth: number) => {
      const delta = side === "left" ? clientX - startX : startX - clientX;
      const next = Math.min(maxWidth, Math.max(minWidth, Math.round(startWidth + delta)));
      setResizedWidth(next);
      onWidthChange?.(next);
    },
    [side, minWidth, maxWidth, onWidthChange],
  );

  const resetWidth = React.useCallback(() => {
    setResizedWidth(null);
  }, []);

  const measureOrganic = React.useCallback(() => {
    const container = innerRef.current;
    if (!container || design !== "organic") {
      setOrganicActiveY(null);
      return;
    }
    const cRect = container.getBoundingClientRect();
    let foundY: number | null = null;
    for (const entry of activeItemsRef.current.values()) {
      if (entry.active) {
        const r = entry.el.getBoundingClientRect();
        if (cRect.height > 0 && r.height > 0) {
          foundY = r.top - cRect.top + r.height / 2;
        } else {
          // Fallback for jsdom / happy-dom where rects are 0
          foundY = entry.el.offsetTop + entry.el.offsetHeight / 2;
        }
        break;
      }
    }
    setOrganicActiveY((prev) => (prev === foundY ? prev : foundY));
  }, [design]);

  const registerActiveItem = React.useCallback(
    (id: string, el: HTMLElement | null, active: boolean) => {
      if (el) activeItemsRef.current.set(id, { el, active });
      else activeItemsRef.current.delete(id);
      measureOrganic();
    },
    [measureOrganic],
  );

  React.useLayoutEffect(() => {
    if (design !== "organic" || !isIconCollapsed) return;
    measureOrganic();
    const container = innerRef.current;
    if (!container) return;
    const scroller = container.querySelector<HTMLElement>('[data-slot="sidebar-content"]');
    scroller?.addEventListener("scroll", measureOrganic, { passive: true });
    if (typeof ResizeObserver === "undefined") {
      return () => scroller?.removeEventListener("scroll", measureOrganic);
    }
    const ro = new ResizeObserver(measureOrganic);
    ro.observe(container);
    return () => {
      ro.disconnect();
      scroller?.removeEventListener("scroll", measureOrganic);
    };
  }, [design, isIconCollapsed, measureOrganic]);

  // Clear hover state if sidebar is explicitly opened, or if hoverMode turns off
  React.useEffect(() => {
    if (state === "expanded" || hoverMode !== "expand") setHovered(false);
  }, [state, hoverMode]);

  // Safety net (like Maestro's ZenSidebar): when hover-expanded, close if pointer moves outside
  // the container (covers fast flicks, edge-peek slides, and touch/pointer leave edge cases).
  React.useEffect(() => {
    if (!canHoverExpand || !hovered || isResizing) return;
    const doc = containerRef.current?.ownerDocument;
    if (!doc) return;
    const onDocMove = (ev: PointerEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      if (containerRef.current?.contains(target)) return;
      if (target.closest?.("[data-radix-popper-content-wrapper]")) return;
      setHovered(false);
    };
    doc.addEventListener("pointermove", onDocMove);
    return () => doc.removeEventListener("pointermove", onDocMove);
  }, [canHoverExpand, hovered, isResizing]);

  const instanceCtx = React.useMemo<SidebarInstanceContextValue>(
    () => ({
      slot,
      instanceId,
      side,
      variant,
      collapsible,
      hoverMode,
      design,
      layout,
      state,
      effectiveState,
      hovered: canHoverExpand && hovered,
      resizable: canResizeNow,
      isResizing,
      setResizing: setIsResizing,
      resizeBy,
      measureCurrentWidth,
      resetWidth,
      registerActiveItem,
    }),
    [
      slot,
      instanceId,
      side,
      variant,
      collapsible,
      hoverMode,
      design,
      layout,
      state,
      effectiveState,
      canHoverExpand,
      hovered,
      canResizeNow,
      isResizing,
      resizeBy,
      measureCurrentWidth,
      resetWidth,
      registerActiveItem,
    ],
  );

  const dockVariant = isMobile && slot === "primary" ? resolveMobileDockVariant(mobileMode) : null;

  const resolvedWidth = resizedWidth !== null ? `${resizedWidth}px` : width;
  const widthStyle: React.CSSProperties | undefined =
    resolvedWidth || design === "organic"
      ? ({
          ...(design === "organic" ? ORGANIC_SURFACE_STYLE : {}),
          ...(resolvedWidth ? { "--sidebar-width": resolvedWidth } : {}),
          ...style,
        } as React.CSSProperties)
      : style;

  // ── Non-collapsible desktop sidebar ──
  if (collapsible === "none" && !isMobile) {
    return (
      <SidebarInstanceContext.Provider value={instanceCtx}>
        <div
          data-slot="sidebar"
          data-sidebar-slot={slot}
          data-design={design}
          data-variant={variant}
          data-side={side}
          data-state="expanded"
          data-fx-surface=""
          {...effectProps(effect)}
          style={widthStyle}
          className={cn(
            "group relative flex w-(--sidebar-width) shrink-0 flex-col bg-sidebar text-sidebar-foreground",
            // Exactly as tall as its parent, whatever the menu holds. In the viewport layout the wrapper has only a
            // minimum height, where `h-full` counts for nothing: the sidebar stretches to the page instead.
            contained ? "h-full min-h-0" : "max-h-full min-h-full self-stretch",
            side === "right" && "order-last",
            variant === "floating" && [
              "m-2 rounded-(--rail-radius) border border-sidebar-border shadow-raised",
              contained ? "h-[calc(100%-1rem)]" : "max-h-[calc(100%-1rem)] min-h-[calc(100%-1rem)]",
            ],
            design === "organic" && [
              contained ? "h-[calc(100%-1.25rem)]" : "max-h-[calc(100%-1.25rem)] min-h-[calc(100%-1.25rem)]",
              "m-2.5 rounded-[24px] border border-line/60 bg-(--sb-organic-bg) text-foreground shadow-raised",
            ],
            effectClass(effect),
            className,
          )}
          {...props}
        >
          <div
            ref={innerRef}
            data-sidebar="sidebar"
            data-slot="sidebar-inner"
            className="relative isolate flex min-h-0 w-full flex-1 flex-col"
          >
            {children}
          </div>
        </div>
      </SidebarInstanceContext.Provider>
    );
  }

  // ── Mobile rendering (Swipeable Sheet OR MobileDock + Sheet) ──
  if (isMobile) {
    if (slot !== "primary") return null;

    return (
      <SidebarInstanceContext.Provider value={instanceCtx}>
        {/* The empty dock keeps the inset's bottom padding from the first paint. */}
        <React.Suspense fallback={dockVariant ? <div data-slot="mobile-dock" hidden /> : null}>
          <SidebarMobile
            contained={contained}
            dockVariant={dockVariant}
            items={mobileItems}
            overflowItems={mobileOverflowItems}
            actions={mobileActions}
            tabCount={mobileTabCount}
          >
            {children}
          </SidebarMobile>
        </React.Suspense>
      </SidebarInstanceContext.Provider>
    );
  }

  // ── Desktop rendering (in-flow for contained/secondary, fixed-gap for viewport primary) ──
  const isInFlow = contained || slot !== "primary";
  const isPaddedShell = variant === "floating" || variant === "inset" || design === "organic" || design === "flyout";
  const isHoverOverlay = canHoverExpand && hovered;
  const organicCollapsed = design === "organic" && isIconCollapsed;

  const innerSurfaceClass = cn(
    "surface-rail relative isolate flex h-full w-full flex-col transition-[border-radius,box-shadow,background-color] duration-base ease-standard",
    design === "organic"
      ? cn(
          "border border-line/60 bg-(--sb-organic-bg) text-foreground shadow-raised",
          organicCollapsed ? "rounded-[26px] py-2" : "rounded-[24px] py-1",
        )
      : design === "flyout"
        ? "rounded-(--overlay-radius) border border-sidebar-border bg-sidebar text-sidebar-foreground shadow-overlay"
        : design === "bento"
          ? cn(
              "bg-sidebar text-sidebar-foreground",
              variant === "floating" || isHoverOverlay
                ? "rounded-(--rail-radius) border border-sidebar-border shadow-overlay"
                : variant === "merged"
                  ? "sidebar-surface border-transparent"
                  : side === "left"
                    ? "border-r border-sidebar-border"
                    : "border-l border-sidebar-border",
            )
          : cn(
              "bg-sidebar text-sidebar-foreground",
              variant === "floating" && "rounded-(--rail-radius) border border-sidebar-border shadow-raised",
              variant === "merged" && "sidebar-surface border-transparent",
              variant === "sidebar" &&
                (side === "left" ? "border-r border-sidebar-border" : "border-l border-sidebar-border"),
              isHoverOverlay && "rounded-(--rail-radius) border border-sidebar-border shadow-overlay",
            ),
  );

  const sidebarGapWidth =
    state === "collapsed" && collapsible === "offcanvas"
      ? "w-0"
      : state === "collapsed" && collapsible === "icon"
        ? isPaddedShell
          ? "w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
          : "w-(--sidebar-width-icon)"
        : "w-(--sidebar-width)";

  const containerWidth = isOffcanvasCollapsed
    ? "w-(--sidebar-width)"
    : isIconCollapsed
      ? isPaddedShell
        ? "w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
        : "w-(--sidebar-width-icon)"
      : "w-(--sidebar-width)";

  const containerElement = (
    <div
      ref={containerRef}
      data-slot="sidebar-container"
      data-hover-expanded={isHoverOverlay ? "true" : undefined}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (canHoverExpand) setHovered(true);
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        if (canHoverExpand && !isResizing) setHovered(false);
      }}
      className={cn(
        "z-20 flex",
        isResizing
          ? "transition-none"
          : "transition-[left,right,width,transform,opacity] duration-base ease-emphasized motion-reduced:transition-none",
        // Fixed: top and bottom give the height. A `svh` height can fall short of the window (the page does not).
        isInFlow ? "absolute inset-y-0 h-full" : "fixed inset-y-0",
        side === "left" ? "left-0" : "right-0",
        isOffcanvasCollapsed &&
          (side === "left"
            ? "-translate-x-full pointer-events-none opacity-0"
            : "translate-x-full pointer-events-none opacity-0"),
        isHoverOverlay && "z-30",
        isPaddedShell && "p-2",
        containerWidth,
        className,
      )}
      {...props}
    >
      <div
        ref={innerRef}
        data-sidebar="sidebar"
        data-slot="sidebar-inner"
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(innerSurfaceClass, effectClass(effect))}
      >
        {organicCollapsed ? <OrganicEdgeBulge activeY={organicActiveY} side={side} /> : null}
        {children}
      </div>
    </div>
  );

  return (
    <SidebarInstanceContext.Provider value={instanceCtx}>
      <div
        className={cn(
          "group peer relative hidden shrink-0 text-sidebar-foreground md:block",
          contained && "block",
          isInFlow && "min-h-full self-stretch",
          side === "right" && "order-last",
        )}
        style={widthStyle}
        data-state={effectiveState}
        data-pinned-state={state}
        data-collapsible={effectiveState === "collapsed" ? collapsible : ""}
        data-variant={variant}
        data-design={design}
        data-hover-mode={hoverMode}
        data-side={side}
        data-sidebar-slot={slot}
        data-slot="sidebar"
      >
        {/* Edge-hover trigger strip for Maestro-style offcanvas peek */}
        {hoverMode === "expand" && collapsible === "offcanvas" && state === "collapsed" && !hovered ? (
          <div
            aria-hidden
            data-slot="sidebar-edge-trigger"
            onPointerEnter={() => setHovered(true)}
            className={cn(
              isInFlow ? "absolute" : "fixed",
              "inset-y-0 z-30 w-3",
              side === "left" ? "left-0" : "right-0",
            )}
          />
        ) : null}

        {/* Layout reservation gap */}
        <div
          data-slot="sidebar-gap"
          className={cn(
            "relative h-full bg-transparent",
            isResizing
              ? "transition-none"
              : "transition-[width] duration-base ease-emphasized motion-reduced:transition-none",
            side === "right" && "rotate-180",
            sidebarGapWidth,
          )}
        />

        {containerElement}

        {/* A light scrim behind an off-canvas sidebar that is only peeking */}
        {hoverMode === "expand" && collapsible === "offcanvas" ? (
          <div
            aria-hidden
            className={cn(
              "pointer-events-none z-10 bg-scrim/40 surface-scrim transition-opacity duration-fast ease-standard motion-reduced:transition-none",
              isInFlow ? cn("absolute inset-y-0 w-screen", side === "left" ? "left-0" : "right-0") : "fixed inset-0",
              isHoverOverlay ? "opacity-100" : "opacity-0",
            )}
          />
        ) : null}
      </div>
    </SidebarInstanceContext.Provider>
  );
}

export { Sidebar, SidebarProvider, useSidebar, useSidebarAppearance, useSidebarLayout };
