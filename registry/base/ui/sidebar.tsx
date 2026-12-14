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
import { cva, type VariantProps } from "class-variance-authority";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import {
  MobileDock,
  MobileDockAction,
  MobileDockBar,
  MobileDockDrawer,
  MobileDockItem,
  type MobileDockQuickAction,
  type MobileDockVariant,
} from "@/registry/base/ui/mobile-dock";
import { Separator } from "@/registry/base/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/registry/base/ui/sheet";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  CopyIcon,
  MenuIcon,
  PanelLeftIcon,
  PanelRightIcon,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const SIDEBAR_COOKIE_NAME = "sidebar_state";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const SIDEBAR_WIDTH = "16rem";
const SIDEBAR_WIDTH_MOBILE = "19.5rem";
const SIDEBAR_WIDTH_ICON = "3.25rem";
const SIDEBAR_KEYBOARD_SHORTCUT = "b";

/* ── Public types ────────────────────────────────────────────────────────── */

export type SidebarSide = "left" | "right";
export type SidebarVariant = "sidebar" | "floating" | "inset" | "merged";
export type SidebarCollapsible = "offcanvas" | "icon" | "none";
export type SidebarHoverMode = "none" | "expand" | "flyout";
export type SidebarDesign = "classic" | "organic" | "flyout" | "branched" | "bento";
export type SidebarMobileMode = "sheet" | "dock" | "floating-dock" | "pill-dock" | "tab-bar" | "glass-island";

function resolveMobileDockVariant(mode: SidebarMobileMode): MobileDockVariant | null {
  if (mode === "dock") return "dock";
  if (mode === "floating-dock") return "floating";
  if (mode === "pill-dock") return "pill";
  if (mode === "tab-bar") return "tab-bar";
  if (mode === "glass-island") return "glass-island";
  return null;
}

export interface SidebarAppearance {
  readonly design: SidebarDesign;
  readonly variant: SidebarVariant;
  readonly collapsible: SidebarCollapsible;
  readonly hoverMode: SidebarHoverMode;
  readonly mobileMode: SidebarMobileMode;
  readonly side: SidebarSide;
}

export const DEFAULT_SIDEBAR_APPEARANCE: SidebarAppearance = {
  design: "classic",
  variant: "sidebar",
  collapsible: "offcanvas",
  hoverMode: "none",
  mobileMode: "sheet",
  side: "left",
};

/** A sidebar's effective settings: its own props, then the provider's appearance (primary slot), then the defaults. */
export interface SidebarLayout extends SidebarAppearance {
  /** False when the sidebar cannot fold: `collapsible="none"`, or `design="flyout"` (always an icon rail). */
  readonly canCollapse: boolean;
}

export type SidebarState = "expanded" | "collapsed";

const LAYOUT_KEYS = ["side", "variant", "design", "collapsible", "hoverMode", "mobileMode", "canCollapse"] as const;

function sameLayout(a: SidebarLayout, b: SidebarLayout): boolean {
  return LAYOUT_KEYS.every((key) => a[key] === b[key]);
}

/** The one place that turns props + appearance into effective settings. */
function resolveSidebarLayout(own: Partial<SidebarAppearance>, inherited: SidebarAppearance | null): SidebarLayout {
  const base = inherited ?? DEFAULT_SIDEBAR_APPEARANCE;
  const design = own.design ?? base.design;
  const collapsible = design === "flyout" ? "icon" : (own.collapsible ?? base.collapsible);
  return {
    side: own.side ?? base.side,
    variant: own.variant ?? base.variant,
    design,
    collapsible,
    hoverMode: own.hoverMode ?? (design === "flyout" ? "flyout" : base.hoverMode),
    mobileMode: own.mobileMode ?? base.mobileMode,
    canCollapse: collapsible !== "none" && design !== "flyout",
  };
}

const DEFAULT_SIDEBAR_LAYOUT = resolveSidebarLayout({}, null);

/** Pinned state: a flyout rail is always collapsed, a non-collapsible sidebar always expanded. */
function resolveSidebarState(layout: SidebarLayout, open: boolean): SidebarState {
  if (layout.design === "flyout") return "collapsed";
  if (layout.collapsible === "none") return "expanded";
  return open ? "expanded" : "collapsed";
}

export interface SidebarMobileNavItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: React.ReactNode;
  readonly active?: boolean;
  readonly badge?: number | string | boolean;
  readonly onSelect?: () => void;
  readonly href?: string;
}

/* ── Provider context (multi-slot + appearance) ─────────────────────────── */

interface SidebarProviderContextValue {
  readonly slots: Readonly<Record<string, boolean>>;
  readonly getSlotOpen: (slot: string) => boolean;
  readonly setSlotOpen: (slot: string, value: boolean | ((prev: boolean) => boolean)) => void;
  readonly toggleSlot: (slot: string) => void;
  /** The mounted sidebar's layout for a slot, or what it would resolve to from the provider alone. */
  readonly getSlotLayout: (slot: string) => SidebarLayout;
  readonly registerSlotLayout: (slot: string, layout: SidebarLayout | null) => void;
  readonly openMobile: boolean;
  readonly setOpenMobile: (open: boolean | ((prev: boolean) => boolean)) => void;
  readonly isMobile: boolean;
  readonly contained: boolean;
  readonly appearance: SidebarAppearance;
  readonly setAppearance: (patch: Partial<SidebarAppearance>) => void;
}

const SidebarProviderContext = React.createContext<SidebarProviderContextValue | null>(null);

interface SidebarInstanceContextValue {
  readonly slot: string;
  readonly instanceId: string;
  readonly side: SidebarSide;
  readonly variant: SidebarVariant;
  readonly collapsible: SidebarCollapsible;
  readonly hoverMode: SidebarHoverMode;
  readonly design: SidebarDesign;
  readonly layout: SidebarLayout;
  readonly state: SidebarState;
  readonly effectiveState: SidebarState;
  readonly hovered: boolean;
  readonly resizable: boolean;
  readonly isResizing: boolean;
  readonly setResizing: (resizing: boolean) => void;
  readonly resizeBy: (clientX: number, startX: number, startWidth: number) => void;
  readonly measureCurrentWidth: () => number;
  readonly resetWidth: () => void;
  readonly registerActiveItem: (id: string, el: HTMLElement | null, active: boolean) => void;
}

const SidebarInstanceContext = React.createContext<SidebarInstanceContextValue | null>(null);

export interface UseSidebarReturn {
  readonly state: "expanded" | "collapsed";
  readonly effectiveState: "expanded" | "collapsed";
  readonly open: boolean;
  readonly setOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  readonly openMobile: boolean;
  readonly setOpenMobile: (open: boolean | ((prev: boolean) => boolean)) => void;
  readonly isMobile: boolean;
  readonly toggleSidebar: () => void;
  readonly slot: string;
  readonly canCollapse: boolean;
  readonly hovered: boolean;
  readonly design: SidebarDesign;
  readonly appearance: SidebarAppearance;
  readonly setAppearance: (patch: Partial<SidebarAppearance>) => void;
  readonly getSlotOpen: (slot: string) => boolean;
  readonly setSlotOpen: (slot: string, value: boolean | ((prev: boolean) => boolean)) => void;
  readonly toggleSlot: (slot: string) => void;
}

function useSidebar(slotOverride?: string): UseSidebarReturn {
  const provider = React.useContext(SidebarProviderContext);
  const instance = React.useContext(SidebarInstanceContext);
  if (!provider) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  const slot = slotOverride ?? instance?.slot ?? "primary";
  const open = provider.getSlotOpen(slot);
  const state: "expanded" | "collapsed" = open ? "expanded" : "collapsed";
  const hovered = slotOverride ? false : (instance?.hovered ?? false);
  const effectiveState: "expanded" | "collapsed" = open || hovered ? "expanded" : "collapsed";

  const setOpen = React.useCallback(
    (value: boolean | ((prev: boolean) => boolean)) => {
      provider.setSlotOpen(slot, value);
    },
    [provider, slot],
  );

  const toggleSidebar = React.useCallback(() => {
    if (provider.isMobile && slot === "primary") {
      provider.setOpenMobile((prev) => !prev);
      return;
    }
    provider.toggleSlot(slot);
  }, [provider, slot]);

  const layout = readLayout(provider, instance, slot);

  return React.useMemo(
    () => ({
      state,
      effectiveState,
      open,
      setOpen,
      openMobile: provider.openMobile,
      setOpenMobile: provider.setOpenMobile,
      isMobile: provider.isMobile,
      toggleSidebar,
      slot,
      canCollapse: layout.canCollapse,
      hovered,
      design: layout.design,
      appearance: provider.appearance,
      setAppearance: provider.setAppearance,
      getSlotOpen: provider.getSlotOpen,
      setSlotOpen: provider.setSlotOpen,
      toggleSlot: provider.toggleSlot,
    }),
    [state, effectiveState, open, setOpen, provider, toggleSidebar, slot, hovered, layout],
  );
}

function readLayout(
  provider: SidebarProviderContextValue,
  instance: SidebarInstanceContextValue | null,
  slot: string,
): SidebarLayout {
  return instance && instance.slot === slot ? instance.layout : provider.getSlotLayout(slot);
}

export interface UseSidebarLayoutReturn extends SidebarLayout {
  readonly slot: string;
  /** Pinned state (flyout → collapsed, `collapsible="none"` → expanded). */
  readonly state: SidebarState;
  /** `state`, plus a hover-expand, as seen from inside the sidebar itself. */
  readonly effectiveState: SidebarState;
  readonly isMobile: boolean;
  /** Whether a `SidebarTrigger` for this slot renders: the sidebar can fold (desktop) or is the mobile sheet. */
  readonly showTrigger: boolean;
}

/**
 * The effective layout of a sidebar slot (default: the enclosing sidebar, else `"primary"`), after
 * props, provider appearance and `SidebarCustomizer` changes. Use it to adapt what sits around the
 * sidebar, e.g. `const { design, canCollapse } = useSidebarLayout()`. For CSS, the provider's wrapper
 * mirrors the primary slot as `data-sidebar-*` attributes.
 */
function useSidebarLayout(slotOverride?: string): UseSidebarLayoutReturn {
  const provider = React.useContext(SidebarProviderContext);
  const instance = React.useContext(SidebarInstanceContext);
  if (!provider) {
    throw new Error("useSidebarLayout must be used within a SidebarProvider.");
  }
  const slot = slotOverride ?? instance?.slot ?? "primary";
  const layout = readLayout(provider, instance, slot);
  const state = resolveSidebarState(layout, provider.getSlotOpen(slot));
  const effectiveState = instance && instance.slot === slot ? instance.effectiveState : state;
  const isMobile = provider.isMobile;
  const showTrigger = isMobile ? slot === "primary" : layout.canCollapse;
  return React.useMemo(
    () => ({ ...layout, slot, state, effectiveState, isMobile, showTrigger }),
    [layout, slot, state, effectiveState, isMobile, showTrigger],
  );
}

function useSidebarAppearance() {
  const provider = React.useContext(SidebarProviderContext);
  if (!provider) {
    throw new Error("useSidebarAppearance must be used within a SidebarProvider.");
  }
  return {
    appearance: provider.appearance,
    setAppearance: provider.setAppearance,
  };
}

/* ── SidebarProvider ─────────────────────────────────────────────────────── */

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
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={0}>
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
      </MotionConfig>
    </SidebarProviderContext.Provider>
  );
}

/* ── Organic SVG bulge helper ────────────────────────────────────────────── */

const BULGE_H = 112;
const BULGE_BLEED = 4;
const BULGE_PROTRUSION = 18;
const BULGE_W = BULGE_BLEED + BULGE_PROTRUSION;

function OrganicEdgeBulge({ activeY, side }: { activeY: number | null; side: SidebarSide }) {
  const m = useMotionPreset();
  if (activeY === null) return null;

  const isRight = side === "right";
  const midY = BULGE_H / 2;
  // 4px bleed tucked inside the inverse capsule guarantees zero subpixel seam gap at any DPR,
  // while vertical tangents at y=0, y=midY, and y=BULGE_H create smooth concave fillets.
  const d = isRight
    ? `M ${BULGE_W} 0 L ${BULGE_PROTRUSION} 0 C ${BULGE_PROTRUSION} 28, 0 32, 0 ${midY} C 0 ${BULGE_H - 32}, ${BULGE_PROTRUSION} ${BULGE_H - 28}, ${BULGE_PROTRUSION} ${BULGE_H} L ${BULGE_W} ${BULGE_H} Z`
    : `M 0 0 L ${BULGE_BLEED} 0 C ${BULGE_BLEED} 28, ${BULGE_W} 32, ${BULGE_W} ${midY} C ${BULGE_W} ${BULGE_H - 32}, ${BULGE_BLEED} ${BULGE_H - 28}, ${BULGE_BLEED} ${BULGE_H} L 0 ${BULGE_H} Z`;

  return (
    <motion.div
      aria-hidden
      data-slot="sidebar-organic-bulge"
      className={cn("pointer-events-none absolute top-0 z-0", isRight ? "-left-[18px]" : "-right-[18px]")}
      initial={false}
      animate={{ y: activeY - midY }}
      transition={m.reduced ? { duration: 0 } : m.spring.snappy}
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
    </motion.div>
  );
}

/* ── Automatic mobile dock item extraction (zero-boilerplate fallback) ──── */

function extractNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node).trim();
  if (!node || typeof node === "boolean") return "";
  if (Array.isArray(node)) {
    for (const child of node) {
      const text = extractNodeText(child);
      if (text) return text;
    }
    return "";
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    if (node.type === "svg") return "";
    if (typeof node.type === "string" || node.type === React.Fragment) {
      return extractNodeText(node.props.children);
    }
  }
  return "";
}

function extractFirstIcon(node: React.ReactNode): React.ReactNode | undefined {
  let found: React.ReactNode | undefined;
  React.Children.forEach(node, (child) => {
    if (found !== undefined || !React.isValidElement<{ children?: React.ReactNode }>(child)) return;
    if (child.type === React.Fragment) {
      found = extractFirstIcon(child.props.children);
      return;
    }
    if (child.type === "svg" || typeof child.type !== "string") {
      found = child;
      return;
    }
    if (child.type === "span" && !extractNodeText(child.props.children)) {
      const inner = extractFirstIcon(child.props.children);
      if (inner !== undefined) found = inner;
    }
  });
  return found;
}

function extractBadgeValue(node: React.ReactNode): number | string | undefined {
  const raw = extractNodeText(node);
  if (!raw) return undefined;
  const num = Number(raw);
  return Number.isFinite(num) && raw === String(num) ? num : raw;
}

function extractMobileItemsFromChildren(children: React.ReactNode): SidebarMobileNavItem[] {
  const collected: SidebarMobileNavItem[] = [];

  const pushFromButton = (
    buttonEl: React.ReactElement<React.ComponentProps<typeof SidebarMenuButton>>,
    badge?: number | string,
    parentKey?: React.Key | null,
  ) => {
    const bProps = buttonEl.props;
    let contentChildren: React.ReactNode = bProps.children;
    let href: string | undefined;
    let childOnClick: React.MouseEventHandler<HTMLElement> | undefined;

    if (bProps.asChild && React.isValidElement(bProps.children)) {
      const inner = bProps.children as React.ReactElement<{
        href?: string;
        to?: string;
        onClick?: React.MouseEventHandler<HTMLElement>;
        children?: React.ReactNode;
      }>;
      href = inner.props.href ?? inner.props.to;
      childOnClick = inner.props.onClick;
      contentChildren = inner.props.children;
    }

    const tooltipLabel =
      typeof bProps.tooltip === "string"
        ? bProps.tooltip.trim()
        : bProps.tooltip && typeof bProps.tooltip === "object" && typeof bProps.tooltip.children === "string"
          ? bProps.tooltip.children.trim()
          : "";
    const textLabel = extractNodeText(contentChildren);
    const label = textLabel || tooltipLabel || `Item ${collected.length + 1}`;
    const icon = extractFirstIcon(contentChildren);
    const btnOnClick = bProps.onClick;

    const onSelect: ((e?: React.MouseEvent<HTMLButtonElement>) => void) | undefined =
      btnOnClick || childOnClick || href
        ? (e) => {
            if (btnOnClick) btnOnClick((e ?? {}) as React.MouseEvent<HTMLButtonElement>);
            if (childOnClick) childOnClick((e ?? {}) as React.MouseEvent<HTMLElement>);
            if (!btnOnClick && !childOnClick && href && typeof window !== "undefined") {
              window.location.assign(href);
            }
          }
        : undefined;

    const rawKey = parentKey ?? buttonEl.key;
    const cleanKey = rawKey !== null && rawKey !== undefined ? String(rawKey).replace(/^\.\$/, "") : "";
    const id = cleanKey ? `auto-${cleanKey}-${collected.length}` : `auto-${collected.length}-${label}`;

    collected.push({
      id,
      label,
      icon,
      active: Boolean(bProps.isActive),
      badge,
      href,
      onSelect,
    });
  };

  const walk = (node: React.ReactNode) => {
    React.Children.forEach(node, (child) => {
      if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return;

      if (
        child.type === SidebarHeader ||
        child.type === SidebarFooter ||
        child.type === SidebarFlyout ||
        child.type === SidebarRail ||
        child.type === SidebarBranchContent ||
        child.type === SidebarMenuSub
      ) {
        return;
      }

      if (child.type === SidebarMenuItem) {
        let buttonEl: React.ReactElement<React.ComponentProps<typeof SidebarMenuButton>> | null = null;
        let badgeVal: number | string | undefined;

        React.Children.forEach(child.props.children, (itemChild) => {
          if (!React.isValidElement<{ children?: React.ReactNode }>(itemChild)) return;
          if (itemChild.type === SidebarMenuButton && !buttonEl) {
            buttonEl = itemChild as React.ReactElement<React.ComponentProps<typeof SidebarMenuButton>>;
          } else if (itemChild.type === SidebarMenuBadge && badgeVal === undefined) {
            badgeVal = extractBadgeValue(itemChild.props.children);
          }
        });

        if (buttonEl) {
          pushFromButton(buttonEl, badgeVal, child.key);
          return;
        }
      }

      if (child.type === SidebarMenuButton) {
        pushFromButton(
          child as React.ReactElement<React.ComponentProps<typeof SidebarMenuButton>>,
          undefined,
          child.key,
        );
        return;
      }

      if (child.props.children) {
        walk(child.props.children);
      }
    });
  };

  walk(children);
  return collected;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (!ref) return;
  if (typeof ref === "function") ref(value);
  else (ref as React.MutableRefObject<T | null>).current = value;
}

/* ── Sidebar ─────────────────────────────────────────────────────────────── */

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

const ORGANIC_SURFACE_STYLE = {
  "--sb-organic-bg": "color-mix(in oklab, var(--surface-raised) 84%, var(--foreground) 10%)",
} as React.CSSProperties;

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
  const m = useMotionPreset();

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

  const dockVariant = resolveMobileDockVariant(mobileMode);
  const useDock = isMobile && slot === "primary" && dockVariant !== null;
  const autoMobileItems = React.useMemo(
    () => (useDock && mobileItems === undefined ? extractMobileItemsFromChildren(children) : []),
    [useDock, mobileItems, children],
  );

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
            "group relative flex h-full w-(--sidebar-width) shrink-0 flex-col bg-sidebar text-sidebar-foreground",
            side === "right" && "order-last",
            variant === "floating" &&
              "m-2 h-[calc(100%-1rem)] rounded-(--rail-radius) border border-sidebar-border shadow-raised",
            design === "organic" &&
              "m-2.5 h-[calc(100%-1.25rem)] rounded-[24px] border border-line/60 bg-(--sb-organic-bg) text-foreground shadow-raised",
            effectClass(effect),
            className,
          )}
          {...props}
        >
          <div
            ref={innerRef}
            data-sidebar="sidebar"
            data-slot="sidebar-inner"
            className="relative isolate flex h-full w-full flex-col"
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

    const isRightSide = side === "right";
    const sheetContent = contained ? (
      <>
        {/* Edge swipe/tap trigger when in sheet mode so users can drag the drawer open directly */}
        {!useDock && !provider.openMobile ? (
          <motion.div
            aria-hidden
            data-slot="sidebar-mobile-edge"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.1}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              const pulled = isRightSide
                ? info.offset.x < -20 || info.velocity.x < -150
                : info.offset.x > 20 || info.velocity.x > 150;
              if (pulled) provider.setOpenMobile(true);
            }}
            onClick={() => provider.setOpenMobile(true)}
            className={cn(
              "absolute inset-y-0 z-30 flex w-4 cursor-grab items-center justify-center active:cursor-grabbing",
              isRightSide ? "right-0" : "left-0",
            )}
          >
            <span
              aria-hidden
              className="h-14 w-1 rounded-full bg-foreground/20 transition-colors hover:bg-foreground/40"
            />
          </motion.div>
        ) : null}

        <AnimatePresence>
          {provider.openMobile ? (
            <>
              <motion.div
                key="mobile-sheet-scrim"
                aria-hidden
                data-slot="sidebar-mobile-scrim"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={m.transition.fast}
                onClick={() => provider.setOpenMobile(false)}
                className="absolute inset-0 z-50 bg-scrim surface-scrim"
              />
              <motion.aside
                key="mobile-sheet-drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Mobile navigation"
                data-sidebar="sidebar"
                data-slot="sidebar"
                data-mobile="true"
                data-design={design}
                initial={m.reduced ? { opacity: 0 } : { x: isRightSide ? "100%" : "-100%" }}
                animate={{ x: 0, opacity: 1 }}
                exit={m.reduced ? { opacity: 0 } : { x: isRightSide ? "100%" : "-100%" }}
                transition={m.reduced ? { duration: 0.12 } : m.spring.snappy}
                drag="x"
                dragConstraints={isRightSide ? { left: 0, right: 260 } : { left: -260, right: 0 }}
                dragElastic={0.08}
                dragMomentum={false}
                onDragEnd={(_, info) => {
                  const dismissed = isRightSide
                    ? info.offset.x > 64 || info.velocity.x > 220
                    : info.offset.x < -64 || info.velocity.x < -220;
                  if (dismissed) provider.setOpenMobile(false);
                }}
                style={design === "organic" ? ORGANIC_SURFACE_STYLE : undefined}
                className={cn(
                  "absolute inset-y-0 z-50 flex w-[min(82%,18rem)] flex-col bg-sidebar text-sidebar-foreground shadow-overlay",
                  isRightSide ? "right-0 border-l border-sidebar-border" : "left-0 border-r border-sidebar-border",
                  design === "organic" && "bg-(--sb-organic-bg) text-foreground",
                )}
              >
                <div className="relative isolate flex h-full w-full flex-col">
                  {children}
                  <button
                    type="button"
                    onClick={() => provider.setOpenMobile(false)}
                    aria-label="Close navigation"
                    className={cn(
                      "absolute inset-y-0 flex w-5 items-center justify-center",
                      isRightSide ? "left-0" : "right-0",
                    )}
                  >
                    <span
                      aria-hidden
                      className="h-16 w-1 rounded-full bg-current/25 transition-colors active:bg-current/50"
                    />
                  </button>
                </div>
              </motion.aside>
            </>
          ) : null}
        </AnimatePresence>
      </>
    ) : (
      <Sheet open={provider.openMobile} onOpenChange={provider.setOpenMobile}>
        <SheetContent
          data-sidebar="sidebar"
          data-slot="sidebar"
          data-mobile="true"
          data-design={design}
          // Focus the panel, not its first field: a search input would pop the phone's keyboard.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.target as HTMLElement | null)?.focus?.({ preventScroll: true });
          }}
          className={cn(
            "w-(--sidebar-width) border-0 bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden",
            design === "organic" && "bg-(--sb-organic-bg) text-foreground",
          )}
          style={
            {
              ...(design === "organic" ? ORGANIC_SURFACE_STYLE : {}),
              "--sidebar-width": SIDEBAR_WIDTH_MOBILE,
            } as React.CSSProperties
          }
          side={side}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Sidebar</SheetTitle>
            <SheetDescription>Displays the mobile navigation.</SheetDescription>
          </SheetHeader>
          <div className="relative isolate flex h-full w-full flex-col">
            {children}
            <button
              type="button"
              onClick={() => provider.setOpenMobile(false)}
              aria-label="Close navigation"
              className={cn(
                "absolute inset-y-0 flex w-5 items-center justify-center",
                isRightSide ? "left-0" : "right-0",
              )}
            >
              <span
                aria-hidden
                className="h-16 w-1 rounded-full bg-current/20 transition-colors active:bg-current/40"
              />
            </button>
          </div>
        </SheetContent>
      </Sheet>
    );

    if (!useDock || !dockVariant) {
      return <SidebarInstanceContext.Provider value={instanceCtx}>{sheetContent}</SidebarInstanceContext.Provider>;
    }

    const items = mobileItems ?? autoMobileItems;
    const overflow = mobileOverflowItems ?? [];
    const hasAction = (mobileActions?.length ?? 0) > 0;
    const visibleCount = hasAction ? 4 : (mobileTabCount ?? (items.length === 5 ? 5 : 4));
    const primarySlice = items.slice(0, visibleCount);
    const leftTabs = hasAction ? primarySlice.slice(0, 2) : primarySlice;
    const rightTabs = hasAction ? primarySlice.slice(2, 4) : [];
    const extraOverflow = items.length > visibleCount ? [...items.slice(visibleCount), ...overflow] : overflow;

    return (
      <SidebarInstanceContext.Provider value={instanceCtx}>
        {sheetContent}
        <MobileDock variant={dockVariant} contained={contained} aria-label="Mobile sidebar navigation">
          <MobileDockBar>
            {leftTabs.map((item) => (
              <MobileDockItem
                key={item.id}
                icon={item.icon}
                label={item.label}
                active={item.active}
                badge={item.badge}
                onClick={item.onSelect}
              />
            ))}
            {hasAction ? <MobileDockAction actions={mobileActions} /> : null}
            {rightTabs.map((item) => (
              <MobileDockItem
                key={item.id}
                icon={item.icon}
                label={item.label}
                active={item.active}
                badge={item.badge}
                onClick={item.onSelect}
              />
            ))}
          </MobileDockBar>
          <MobileDockDrawer heading="More">
            {extraOverflow.map((item) => (
              <MobileDockItem
                key={item.id}
                icon={item.icon}
                label={item.label}
                active={item.active}
                badge={item.badge}
                captioned
                onClick={item.onSelect}
              />
            ))}
            <MobileDockItem
              icon={<MenuIcon />}
              label="Full menu"
              captioned
              onClick={() => provider.setOpenMobile(true)}
            />
          </MobileDockDrawer>
        </MobileDock>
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
          : "transition-[left,right,width,transform,opacity] duration-base ease-emphasized",
        isInFlow ? "absolute inset-y-0 h-full" : "fixed inset-y-0 h-svh",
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
          isInFlow && "h-full",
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
            isResizing ? "transition-none" : "transition-[width] duration-base ease-emphasized",
            side === "right" && "rotate-180",
            sidebarGapWidth,
          )}
        />

        {containerElement}

        {/* Subtle spring scrim when offcanvas hover-peek is open */}
        <AnimatePresence>
          {isHoverOverlay && collapsible === "offcanvas" ? (
            <motion.div
              key="peek-scrim"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={m.transition.fast}
              className={cn(
                "pointer-events-none z-10 bg-scrim/40 surface-scrim",
                isInFlow ? cn("absolute inset-y-0 w-screen", side === "left" ? "left-0" : "right-0") : "fixed inset-0",
              )}
            />
          ) : null}
        </AnimatePresence>
      </div>
    </SidebarInstanceContext.Provider>
  );
}

/* ── Trigger, Rail (click to toggle + drag to resize), Inset, Input… ────── */

export interface SidebarTriggerProps extends React.ComponentProps<typeof Button> {
  /** Which sidebar slot to toggle (defaults to the enclosing `SidebarTriggerGroup`, sidebar, or `"primary"`). */
  slot?: string;
  /** Keep visible even when the target sidebar is pinned (`collapsible="none"`) or `design="flyout"`. */
  alwaysShow?: boolean;
}

interface SidebarTriggerGroupContextValue {
  readonly slot: string | undefined;
  readonly alwaysShow: boolean;
}

const SidebarTriggerGroupContext = React.createContext<SidebarTriggerGroupContextValue | null>(null);

function SidebarTrigger({
  slot: slotProp,
  alwaysShow: alwaysShowProp,
  className,
  onClick,
  children,
  ...props
}: SidebarTriggerProps) {
  const group = React.useContext(SidebarTriggerGroupContext);
  const slot = slotProp ?? group?.slot;
  const alwaysShow = alwaysShowProp ?? group?.alwaysShow ?? false;
  const { toggleSidebar } = useSidebar(slot);
  const layout = useSidebarLayout(slot);
  const isRight = layout.side === "right" || layout.slot === "inspector";

  if (!alwaysShow && !layout.showTrigger) {
    return null;
  }

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon"
      className={cn("size-7", className)}
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
      {...props}
    >
      {children ?? (isRight ? <PanelRightIcon /> : <PanelLeftIcon />)}
      <span className="sr-only">Toggle Sidebar</span>
    </Button>
  );
}

export interface SidebarTriggerGroupProps extends React.ComponentProps<"div"> {
  /** Slot whose trigger the group holds; a `SidebarTrigger` inside inherits it. */
  slot?: string;
  /** Keep the group (and its trigger) when the sidebar cannot fold. */
  alwaysShow?: boolean;
  asChild?: boolean;
}

/**
 * The trigger and what belongs to it (a separator, a label) in a header: the whole group
 * disappears when the trigger would (flyout design, `collapsible="none"`, a non-primary slot on
 * mobile), so nothing is left orphaned. Without children it renders a trigger and a vertical separator.
 */
function SidebarTriggerGroup({
  slot,
  alwaysShow = false,
  asChild = false,
  className,
  children,
  ...props
}: SidebarTriggerGroupProps) {
  const { showTrigger } = useSidebarLayout(slot);
  const context = React.useMemo(() => ({ slot, alwaysShow }), [slot, alwaysShow]);
  if (!alwaysShow && !showTrigger) return null;

  const Comp = asChild ? Slot : "div";
  return (
    <SidebarTriggerGroupContext.Provider value={context}>
      <Comp
        data-sidebar="trigger-group"
        data-slot="sidebar-trigger-group"
        className={cn("flex shrink-0 items-center gap-2", className)}
        {...props}
      >
        {children ?? (
          <>
            <SidebarTrigger />
            <Separator orientation="vertical" className="data-[orientation=vertical]:h-4" />
          </>
        )}
      </Comp>
    </SidebarTriggerGroupContext.Provider>
  );
}

function SidebarRail({ className, onPointerDown, onClick, onDoubleClick, ...props }: React.ComponentProps<"button">) {
  const { toggleSidebar } = useSidebar();
  const { canCollapse } = useSidebarLayout();
  const instance = React.useContext(SidebarInstanceContext);
  const draggedRef = React.useRef(false);

  const canResize = instance?.resizable ?? false;
  const isResizing = instance?.isResizing ?? false;

  if (!canResize && !canCollapse) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (e.defaultPrevented || !canResize || !instance || e.button !== 0) return;

    draggedRef.current = false;
    const startX = e.clientX;
    const startWidth = instance.measureCurrentWidth();
    const doc = e.currentTarget.ownerDocument;
    const prevSelect = doc.body.style.userSelect;
    const prevCursor = doc.body.style.cursor;

    const onMove = (ev: PointerEvent) => {
      if (!draggedRef.current && Math.abs(ev.clientX - startX) < 4) return;
      if (!draggedRef.current) {
        draggedRef.current = true;
        instance.setResizing(true);
        doc.body.style.userSelect = "none";
        doc.body.style.cursor = "col-resize";
      }
      instance.resizeBy(ev.clientX, startX, startWidth);
    };

    const onUp = () => {
      doc.removeEventListener("pointermove", onMove);
      doc.removeEventListener("pointerup", onUp);
      doc.removeEventListener("pointercancel", onUp);
      if (draggedRef.current) {
        instance.setResizing(false);
        doc.body.style.userSelect = prevSelect;
        doc.body.style.cursor = prevCursor;
      }
    };

    doc.addEventListener("pointermove", onMove);
    doc.addEventListener("pointerup", onUp);
    doc.addEventListener("pointercancel", onUp);
  };

  return (
    <button
      type="button"
      data-sidebar="rail"
      data-slot="sidebar-rail"
      data-resizing={isResizing ? "true" : undefined}
      aria-label={canResize ? "Resize or toggle sidebar" : "Toggle Sidebar"}
      tabIndex={-1}
      onPointerDown={handlePointerDown}
      onClick={(e) => {
        onClick?.(e);
        if (draggedRef.current) {
          draggedRef.current = false;
          return;
        }
        if (canCollapse) toggleSidebar();
      }}
      onDoubleClick={(e) => {
        onDoubleClick?.(e);
        if (canResize) instance?.resetWidth();
      }}
      title={canResize ? "Drag to resize · Double-click to reset · Click to toggle" : "Toggle Sidebar"}
      className={cn(
        "absolute inset-y-0 z-20 hidden w-4 -translate-x-1/2 transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:left-1/2 after:w-[2px] after:transition-colors hover:after:bg-sidebar-border sm:flex",
        canResize
          ? "cursor-col-resize"
          : "in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize [[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize",
        isResizing && "after:w-[3px] after:bg-primary/70",
        "group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar",
        "[[data-side=left][data-collapsible=offcanvas]_&]:-right-2",
        "[[data-side=right][data-collapsible=offcanvas]_&]:-left-2",
        "group-data-[design=flyout]:hidden group-data-[design=organic]:group-data-[collapsible=icon]:hidden",
        className,
      )}
      {...props}
    />
  );
}

function SidebarInset({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main
      data-slot="sidebar-inset"
      className={cn(
        "relative flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-background surface-page transition-[margin,border-radius,box-shadow] duration-base ease-emphasized",
        "group-has-data-[slot=mobile-dock]/sidebar-wrapper:pb-20",
        "md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-(--card-radius) md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:border-line/70 md:peer-data-[variant=inset]:shadow-(--card-shadow) md:peer-data-[variant=inset]:peer-data-[collapsible=offcanvas]:ml-2",
        "md:peer-data-[side=right]:peer-data-[variant=inset]:mr-0 md:peer-data-[side=right]:peer-data-[variant=inset]:ml-2 md:peer-data-[side=right]:peer-data-[variant=inset]:peer-data-[collapsible=offcanvas]:mr-2",
        className,
      )}
      {...props}
    />
  );
}

function SidebarInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="sidebar-input"
      data-sidebar="input"
      className={cn(
        "h-8 w-full bg-background shadow-(--field-shadow) group-data-[collapsible=icon]:hidden",
        "group-data-[design=organic]:border-line/70 group-data-[design=organic]:bg-background/70 group-data-[design=organic]:text-foreground group-data-[design=organic]:placeholder:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn(
        "relative z-10 flex flex-col gap-2 p-2",
        "group-data-[design=organic]:group-data-[collapsible=icon]:items-center group-data-[design=organic]:group-data-[collapsible=icon]:px-1.5",
        "group-data-[design=flyout]:items-center group-data-[design=flyout]:px-1.5",
        className,
      )}
      {...props}
    />
  );
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn(
        "relative z-10 flex flex-col gap-2 p-2",
        "group-data-[design=organic]:group-data-[collapsible=icon]:items-center group-data-[design=organic]:group-data-[collapsible=icon]:px-1.5",
        "group-data-[design=flyout]:items-center group-data-[design=flyout]:px-1.5",
        className,
      )}
      {...props}
    />
  );
}

function SidebarSeparator({ className, ...props }: React.ComponentProps<typeof Separator>) {
  const instance = React.useContext(SidebarInstanceContext);
  if (instance?.variant === "merged") {
    return (
      <span
        aria-hidden
        data-slot="sidebar-separator"
        data-sidebar="separator"
        className={cn("sidebar-divider mx-2 my-1 h-px shrink-0", className)}
      />
    );
  }
  return (
    <Separator
      data-slot="sidebar-separator"
      data-sidebar="separator"
      className={cn(
        "mx-2 bg-sidebar-border data-[orientation=horizontal]:w-auto",
        "group-data-[design=organic]:bg-line/70",
        className,
      )}
      {...props}
    />
  );
}

function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn(
        "relative z-10 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden",
        "group-data-[design=organic]:group-data-[collapsible=icon]:items-center group-data-[design=organic]:group-data-[collapsible=icon]:overflow-visible",
        "group-data-[design=flyout]:items-center",
        className,
      )}
      {...props}
    />
  );
}

function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn(
        "relative flex w-full min-w-0 flex-col p-2",
        "group-data-[design=bento]:mx-2 group-data-[design=bento]:my-1 group-data-[design=bento]:w-auto group-data-[design=bento]:rounded-(--card-radius) group-data-[design=bento]:border group-data-[design=bento]:border-line/70 group-data-[design=bento]:bg-surface-raised/85 group-data-[design=bento]:p-1.5 group-data-[design=bento]:shadow-2xs group-data-[design=bento]:group-data-[collapsible=icon]:mx-1 group-data-[design=bento]:group-data-[collapsible=icon]:items-center group-data-[design=bento]:group-data-[collapsible=icon]:p-1",
        "group-data-[design=organic]:group-data-[collapsible=icon]:items-center group-data-[design=organic]:group-data-[collapsible=icon]:px-1",
        "group-data-[design=flyout]:items-center group-data-[design=flyout]:px-1",
        className,
      )}
      {...props}
    />
  );
}

function SidebarGroupLabel({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";

  return (
    <Comp
      data-slot="sidebar-group-label"
      data-sidebar="group-label"
      className={cn(
        "flex h-8 shrink-0 items-center rounded-(--nav-radius) px-2 text-xs font-medium text-sidebar-foreground/65 ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-base ease-linear focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
        "group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0",
        "group-data-[design=organic]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function SidebarGroupAction({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="sidebar-group-action"
      data-sidebar="group-action"
      className={cn(
        "absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-(--nav-radius) p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
        "after:absolute after:-inset-2 md:after:hidden",
        "group-data-[collapsible=icon]:hidden",
        "group-data-[design=organic]:text-foreground/70 group-data-[design=organic]:hover:bg-foreground/10 group-data-[design=organic]:hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

function SidebarGroupContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      className={cn("w-full text-sm", className)}
      {...props}
    />
  );
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn(
        "flex w-full min-w-0 flex-col gap-1",
        "group-data-[design=organic]:group-data-[collapsible=icon]:items-center group-data-[design=organic]:group-data-[collapsible=icon]:gap-2",
        "group-data-[design=flyout]:items-center group-data-[design=flyout]:gap-1.5",
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn("group/menu-item relative", className)}
      {...props}
    />
  );
}

const sidebarMenuButtonVariants = cva(
  "peer/menu-button relative flex w-full items-center gap-2.5 overflow-hidden rounded-(--nav-radius) p-2 text-left text-sm shadow-(--nav-shadow) ring-sidebar-ring outline-hidden transition-[width,height,padding,color,background-color,transform] duration-fast ease-standard data-[active=true]:shadow-(--nav-shadow-active) group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:size-9! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground data-[state=open]:hover:bg-sidebar-accent data-[state=open]:hover:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "",
        outline:
          "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]",
      },
      size: {
        default: "h-8.5 text-sm",
        sm: "h-7 text-xs",
        lg: "h-12 text-sm group-data-[collapsible=icon]:p-0!",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function SidebarMenuButton({
  asChild = false,
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  children,
  ref,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  isActive?: boolean;
  tooltip?: string | React.ComponentProps<typeof TooltipContent>;
} & VariantProps<typeof sidebarMenuButtonVariants>) {
  const Comp = asChild ? Slot : "button";
  const { isMobile } = useSidebar();
  const instance = React.useContext(SidebarInstanceContext);
  const m = useMotionPreset();
  const itemId = React.useId();
  const btnRef = React.useRef<HTMLElement | null>(null);

  const setButtonRef = React.useCallback(
    (node: HTMLElement | null) => {
      btnRef.current = node;
      assignRef(ref, node as HTMLButtonElement | null);
    },
    [ref],
  );

  const design = instance?.design ?? "classic";
  const effectiveState = instance?.effectiveState ?? "expanded";
  const side = instance?.side ?? "left";
  const isCollapsedIcon = effectiveState === "collapsed" && instance?.collapsible === "icon" && !isMobile;
  const isOrganic = design === "organic";
  const isOrganicRail = isOrganic && isCollapsedIcon;
  const isBento = design === "bento";
  const isFlyout = design === "flyout";

  React.useLayoutEffect(() => {
    if (!instance || design !== "organic") return;
    instance.registerActiveItem(itemId, btnRef.current, isActive);
    return () => instance.registerActiveItem(itemId, null, false);
  }, [instance, design, itemId, isActive]);

  const designClasses = cn(
    !isOrganic && !isBento && !isFlyout && "px-2.5",
    // Fallback active surfaces when `asChild` prevents injecting the motion indicator
    isActive && asChild && !isOrganic && !isFlyout && !isBento && "bg-selected text-selected-foreground",
    // Organic sculpted capsule styling (calm tonal capsule + crisp elevated disc)
    isOrganic &&
      cn(
        "rounded-full px-3 text-foreground/70 hover:bg-foreground/8 hover:text-foreground",
        "[&>svg]:transition-transform [&>svg]:duration-base [&>svg]:ease-spring",
        isActive &&
          cn(
            "text-foreground hover:text-foreground [&>svg]:scale-110 [&>svg]:text-primary",
            asChild
              ? "bg-background shadow-sm ring-1 ring-line/80 hover:bg-background"
              : "bg-transparent hover:bg-transparent",
          ),
        isOrganicRail &&
          "size-9! overflow-visible px-0 transition-[transform,color,background-color] duration-base ease-spring",
        isOrganicRail && isActive && (side === "left" ? "translate-x-2.5" : "-translate-x-2.5"),
      ),
    // Flyout rail styling
    isFlyout &&
      cn(
        "rounded-full hover:bg-accent [&>svg]:transition-transform [&>svg]:duration-fast [&>svg]:ease-spring hover:[&>svg]:scale-105",
        isActive &&
          (asChild
            ? "bg-selected text-selected-foreground ring-1 ring-line"
            : "bg-transparent text-selected-foreground"),
      ),
    // Bento modular card styling (crisp tactile rows inside bento cards)
    isBento &&
      cn(
        "rounded-(--nav-radius) px-2 text-sidebar-foreground/80 hover:bg-accent/65 hover:text-foreground",
        "[&>svg]:transition-transform [&>svg]:duration-fast [&>svg]:ease-spring hover:[&>svg]:scale-108 active:[&>svg]:scale-95",
        isActive &&
          cn(
            "text-foreground [&>svg]:text-primary",
            asChild ? "bg-background shadow-sm ring-1 ring-line/80" : "bg-transparent",
          ),
      ),
  );

  // Active shared-layout spring pill (only injected for non-asChild buttons to preserve Slot single-child contract)
  const activeIndicator =
    !asChild && isActive && instance ? (
      isOrganic ? (
        <motion.span
          aria-hidden
          data-slot="sidebar-active-indicator"
          layoutId={`sidebar-pill-${instance.instanceId}`}
          initial={m.reduced ? false : { scale: 0.84 }}
          animate={{ scale: 1 }}
          className={cn(
            "pointer-events-none absolute inset-0 z-0 rounded-full bg-background ring-1 ring-line/80",
            isOrganicRail ? "shadow-sm" : "shadow-xs",
          )}
          transition={m.reduced ? { duration: 0 } : m.spring.snappy}
        />
      ) : isBento ? (
        <motion.span
          aria-hidden
          data-slot="sidebar-active-indicator"
          layoutId={`sidebar-pill-${instance.instanceId}`}
          className="pointer-events-none absolute inset-0 z-0 rounded-(--nav-radius) bg-background shadow-sm ring-1 ring-line/80"
          transition={m.reduced ? { duration: 0 } : m.spring.snappy}
        />
      ) : isFlyout ? (
        <motion.span
          aria-hidden
          data-slot="sidebar-active-indicator"
          layoutId={`sidebar-pill-${instance.instanceId}`}
          className="pointer-events-none absolute inset-0 z-0 rounded-full bg-selected shadow-xs ring-1 ring-line"
          transition={m.reduced ? { duration: 0 } : m.spring.snappy}
        />
      ) : (
        <>
          <motion.span
            aria-hidden
            data-slot="sidebar-active-indicator"
            layoutId={`sidebar-pill-${instance.instanceId}`}
            className="pointer-events-none absolute inset-0 z-0 rounded-(--nav-radius) bg-selected shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_5%,transparent)]"
            transition={m.reduced ? { duration: 0 } : m.spring.snappy}
          />
          <motion.span
            aria-hidden
            data-slot="sidebar-active-indicator"
            layoutId={`sidebar-bar-${instance.instanceId}`}
            className="pointer-events-none absolute top-1/2 left-0 z-0 h-4.5 w-[2.5px] -translate-y-1/2 rounded-full bg-primary group-data-[collapsible=icon]:hidden"
            transition={m.reduced ? { duration: 0 } : m.spring.snappy}
          />
        </>
      )
    ) : null;

  const button = (
    <Comp
      ref={setButtonRef as React.Ref<HTMLButtonElement>}
      type={asChild ? undefined : "button"}
      data-slot="sidebar-menu-button"
      data-sidebar="menu-button"
      data-size={size}
      data-active={isActive}
      className={cn(
        sidebarMenuButtonVariants({ variant, size }),
        designClasses,
        !asChild &&
          "[&>*:not([data-slot=sidebar-active-indicator])]:relative [&>*:not([data-slot=sidebar-active-indicator])]:z-10",
        isCollapsedIcon && "[&>*:not(:first-child):not([data-slot=sidebar-active-indicator])]:hidden",
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {children}
          {activeIndicator}
        </>
      )}
    </Comp>
  );

  if (!tooltip || !isCollapsedIcon || isMobile) {
    return button;
  }

  const tooltipProps = typeof tooltip === "string" ? { children: tooltip } : tooltip;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent
        side={side === "left" ? "right" : "left"}
        align="center"
        hidden={!isCollapsedIcon || isMobile}
        {...tooltipProps}
      />
    </Tooltip>
  );
}

function SidebarMenuAction({
  className,
  asChild = false,
  showOnHover = false,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  showOnHover?: boolean;
}) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="sidebar-menu-action"
      data-sidebar="menu-action"
      className={cn(
        "absolute top-1.5 right-1 z-10 flex aspect-square w-5 items-center justify-center rounded-(--nav-radius) p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform peer-hover/menu-button:text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
        "after:absolute after:-inset-2 md:after:hidden",
        "peer-data-[size=sm]/menu-button:top-1",
        "peer-data-[size=default]/menu-button:top-1.5",
        "peer-data-[size=lg]/menu-button:top-2.5",
        "group-data-[collapsible=icon]:hidden",
        showOnHover &&
          "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-[active=true]/menu-button:text-sidebar-accent-foreground data-[state=open]:opacity-100 md:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuBadge({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      data-sidebar="menu-badge"
      className={cn(
        "pointer-events-none absolute right-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-(--badge-radius) px-1.5 text-[11px] font-medium text-sidebar-foreground/70 tabular-nums select-none transition-colors duration-fast",
        "peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[active=true]/menu-button:text-sidebar-accent-foreground",
        "peer-data-[size=sm]/menu-button:top-1",
        "peer-data-[size=default]/menu-button:top-1.75",
        "peer-data-[size=lg]/menu-button:top-3.5",
        "group-data-[design=organic]:text-muted-foreground peer-data-[active=true]/menu-button:group-data-[design=organic]:text-foreground",
        // In flyout / icon mode show compact corner pill badge
        "group-data-[collapsible=icon]:-top-1! group-data-[collapsible=icon]:-right-1! group-data-[collapsible=icon]:h-4 group-data-[collapsible=icon]:min-w-4 group-data-[collapsible=icon]:rounded-full group-data-[collapsible=icon]:bg-primary group-data-[collapsible=icon]:px-1 group-data-[collapsible=icon]:text-[10px] group-data-[collapsible=icon]:font-semibold group-data-[collapsible=icon]:text-primary-foreground",
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean;
}) {
  const width = React.useMemo(() => `${Math.floor(Math.random() * 40) + 50}%`, []);

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={cn("flex h-8 items-center gap-2 rounded-(--nav-radius) px-2", className)}
      {...props}
    >
      {showIcon && <Skeleton className="size-4 rounded-md" data-sidebar="menu-skeleton-icon" />}
      <Skeleton
        className="h-4 max-w-(--skeleton-width) flex-1"
        data-sidebar="menu-skeleton-text"
        style={{ "--skeleton-width": width } as React.CSSProperties}
      />
    </div>
  );
}

/* ── Branched sub-menu system (animated SVG trunk + curved elbows) ───────── */

const SB_TRUNK_X = 10;
const SB_BRANCH_END_X = 22;
const SB_ELBOW_R = 7;

function buildBranchElbow(y: number, fromTop: boolean): string {
  const r = Math.min(SB_ELBOW_R, Math.max(0, y));
  const cornerY = Math.max(0, y - r);
  const startY = fromTop ? 0 : cornerY;
  return `M ${SB_TRUNK_X} ${startY} L ${SB_TRUNK_X} ${cornerY} Q ${SB_TRUNK_X} ${y} ${SB_TRUNK_X + r} ${y} L ${SB_BRANCH_END_X} ${y}`;
}

interface SidebarBranchGroupCtx {
  readonly open: boolean;
  readonly setOpen: (open: boolean) => void;
  readonly branchId: string;
  readonly triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const SidebarBranchGroupContext = React.createContext<SidebarBranchGroupCtx | null>(null);

interface SidebarBranchListCtx {
  readonly registerItem: (id: string, el: HTMLElement | null, active: boolean) => void;
  readonly setHighlightedId: (id: string | null) => void;
}

const SidebarBranchListContext = React.createContext<SidebarBranchListCtx | null>(null);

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
      className={cn("font-medium", className)}
      {...props}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {badge !== undefined ? (
        <span className="ml-auto shrink-0 rounded-(--badge-radius) bg-muted/80 px-1.5 py-0.5 text-[11px] leading-none font-medium text-muted-foreground tabular-nums group-data-[collapsible=icon]:hidden">
          {badge}
        </span>
      ) : null}
      <ChevronRightIcon
        aria-hidden
        className={cn(
          "ml-auto size-3.5 shrink-0 text-current/60 transition-transform duration-base ease-enter group-data-[collapsible=icon]:hidden",
          ctx.open && "rotate-90 text-current",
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
  const m = useMotionPreset();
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
  const elbowTransition = m.reduced ? { duration: 0 } : m.spring.snappy;

  return (
    <ul
      ref={setUlRef}
      data-slot="sidebar-branch-list"
      onMouseLeave={onMouseLeave}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative ml-2.5 flex min-w-0 flex-col gap-0.5 py-1 pl-6 group-data-[collapsible=icon]:hidden",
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
              d={buildBranchElbow(y, false)}
              stroke="currentColor"
              strokeWidth={1.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-sidebar-border group-data-[design=organic]:text-line-strong/60"
            />
          ))}
          {focusY !== null ? (
            <>
              <motion.path
                d={buildBranchElbow(focusY, true)}
                initial={m.reduced ? false : { pathLength: 0, opacity: 0 }}
                animate={{ d: buildBranchElbow(focusY, true), pathLength: 1, opacity: 1 }}
                transition={{
                  d: elbowTransition,
                  pathLength: m.reduced ? { duration: 0 } : m.transition.base,
                  opacity: m.transition.fast,
                }}
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-primary"
              />
              <motion.circle
                cx={SB_BRANCH_END_X}
                initial={false}
                animate={{ cy: focusY, opacity: 1 }}
                transition={elbowTransition}
                r={5}
                fill="currentColor"
                className="text-primary/25 blur-[1px]"
              />
              <motion.circle
                cx={SB_BRANCH_END_X}
                initial={false}
                animate={{ cy: focusY }}
                transition={elbowTransition}
                r={2.4}
                fill="currentColor"
                className="text-primary"
              />
            </>
          ) : null}
        </svg>
      ) : (
        <span aria-hidden className="pointer-events-none absolute top-0 bottom-3 left-2.5 w-px bg-sidebar-border" />
      )}
      {children}
    </ul>
  );
}

function SidebarBranchContent({ className, children, ...props }: React.ComponentProps<"ul">) {
  const ctx = React.useContext(SidebarBranchGroupContext);
  if (!ctx) throw new Error("SidebarBranchContent must be used inside <SidebarBranch>.");
  const m = useMotionPreset();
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
    <AnimatePresence initial={false}>
      {ctx.open ? (
        <motion.div
          key="sidebar-branch-panel"
          id={ctx.branchId}
          data-slot="sidebar-branch-content"
          initial={m.reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={m.reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
          transition={m.transition.base}
          className="overflow-hidden group-data-[collapsible=icon]:hidden"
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
        </motion.div>
      ) : null}
    </AnimatePresence>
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
          "relative flex h-7.5 w-full items-center gap-2 rounded-(--nav-radius) px-2 text-left text-sm text-sidebar-foreground/75 outline-none transition-colors duration-fast ease-standard",
          "hover:bg-accent/70 hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          "data-[active]:bg-selected data-[active]:font-medium data-[active]:text-selected-foreground data-[active]:shadow-(--nav-shadow-active)",
          "group-data-[design=organic]:text-foreground/70 group-data-[design=organic]:hover:bg-foreground/8 group-data-[design=organic]:hover:text-foreground group-data-[design=organic]:data-[active]:bg-background group-data-[design=organic]:data-[active]:text-foreground",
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
              <span className="ml-auto shrink-0 rounded-(--badge-radius) bg-muted/80 px-1.5 py-0.5 text-[10px] leading-none font-medium text-muted-foreground tabular-nums">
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
        "flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-(--nav-radius) px-2 text-sidebar-foreground ring-sidebar-ring outline-hidden data-[active=true]:shadow-(--nav-shadow-active) hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 active:bg-accent active:text-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground",
        "data-[active=true]:bg-selected data-[active=true]:font-medium data-[active=true]:text-selected-foreground",
        "group-data-[design=organic]:text-foreground/70 group-data-[design=organic]:hover:bg-foreground/8 group-data-[design=organic]:hover:text-foreground group-data-[design=organic]:data-[active=true]:bg-background group-data-[design=organic]:data-[active=true]:text-foreground",
        size === "sm" && "text-xs",
        size === "md" && "text-sm",
        "group-data-[collapsible=icon]:hidden",
        className,
      )}
      {...props}
    />
  );
}

/* ── Floating Flyout Panel ───────────────────────────────────────────────── */

export interface SidebarFlyoutProps extends React.ComponentProps<"aside"> {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: SidebarSide;
  /** Optional key identifying the active section so content smoothly fade-slides on section switches. */
  contentKey?: string | number;
  /** Optional handler invoked when the user presses keys 1–9 (0-based index) outside form fields. */
  onJump?: (index: number) => void;
  /** Enable keyboard 1–9 quick jump when the flyout is open (default `true`). */
  enableNumberJump?: boolean;
}

function SidebarFlyout({
  open,
  onOpenChange,
  side: sideProp,
  contentKey,
  onJump,
  enableNumberJump = true,
  className,
  onKeyDown,
  children,
  ...props
}: SidebarFlyoutProps) {
  const provider = React.useContext(SidebarProviderContext);
  const instance = React.useContext(SidebarInstanceContext);
  const m = useMotionPreset();
  const flyoutRef = React.useRef<HTMLElement | null>(null);
  const side = sideProp ?? instance?.side ?? "left";
  const offsetX = side === "left" ? -12 : 12;

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && onOpenChange) {
        onOpenChange(false);
        return;
      }
      if (
        enableNumberJump &&
        e.key >= "1" &&
        e.key <= "9" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isEditableTarget(e.target)
      ) {
        const index = Number(e.key) - 1;
        if (onJump) {
          e.preventDefault();
          onJump(index);
          return;
        }
        const flyoutEl = flyoutRef.current;
        if (!flyoutEl) return;
        const wrapper = flyoutEl.closest('[data-slot="sidebar-wrapper"]');
        const focusInside =
          typeof document !== "undefined" &&
          document.activeElement instanceof Node &&
          (flyoutEl.contains(document.activeElement) || Boolean(wrapper?.contains(document.activeElement)));
        if (!focusInside && provider?.contained) return;

        const items = flyoutEl.querySelectorAll<HTMLButtonElement>('[data-slot="sidebar-flyout-item"]:not(:disabled)');
        const target = items[index];
        if (target) {
          e.preventDefault();
          target.focus();
          target.click();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange, enableNumberJump, onJump, provider?.contained]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const flyoutEl = flyoutRef.current;
    if (!flyoutEl) return;
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;

    const items = Array.from(
      flyoutEl.querySelectorAll<HTMLButtonElement>('[data-slot="sidebar-flyout-item"]:not(:disabled)'),
    );
    if (items.length === 0) return;

    const idx = document.activeElement instanceof HTMLButtonElement ? items.indexOf(document.activeElement) : -1;
    e.preventDefault();
    if (e.key === "ArrowDown") {
      items[(idx + 1 + items.length) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      items[0]?.focus();
    } else if (e.key === "End") {
      items[items.length - 1]?.focus();
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.aside
          ref={flyoutRef}
          key="sidebar-flyout"
          data-slot="sidebar-flyout"
          data-side={side}
          initial={m.reduced ? { opacity: 0 } : { opacity: 0, x: offsetX, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={m.reduced ? { opacity: 0 } : { opacity: 0, x: offsetX * 0.6, scale: 0.98 }}
          transition={m.reduced ? { duration: 0 } : m.spring.snappy}
          onKeyDown={handleKeyDown}
          className={cn(
            "absolute top-2 bottom-2 z-30 flex w-68 flex-col overflow-hidden rounded-(--overlay-radius) border border-line bg-surface-overlay text-foreground shadow-overlay surface-overlay",
            side === "left" ? "left-[calc(100%+0.5rem)] origin-left" : "right-[calc(100%+0.5rem)] origin-right",
            className,
          )}
          {...(props as React.ComponentProps<typeof motion.aside>)}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={contentKey ?? "flyout-body"}
              data-slot="sidebar-flyout-body"
              initial={m.reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={m.reduced ? { opacity: 0 } : { opacity: 0, y: -3 }}
              transition={m.transition.fast}
              className="flex min-h-0 flex-1 flex-col"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}

function SidebarFlyoutHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-flyout-header"
      className={cn("flex flex-col gap-1.5 border-b border-line/70 p-4", className)}
      {...props}
    />
  );
}

function SidebarFlyoutSection({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { label?: string }) {
  return (
    <div data-slot="sidebar-flyout-section" className={cn("flex flex-col gap-1 px-2.5 py-2", className)} {...props}>
      {label ? <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">{label}</p> : null}
      {children}
    </div>
  );
}

export interface SidebarFlyoutItemProps extends React.ComponentProps<"button"> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  active?: boolean;
  badge?: React.ReactNode;
}

function SidebarFlyoutItem({
  icon,
  title,
  description,
  active = false,
  badge,
  className,
  ...props
}: SidebarFlyoutItemProps) {
  return (
    <button
      type="button"
      data-slot="sidebar-flyout-item"
      data-active={active || undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group/flyout-item flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left outline-none transition-colors duration-fast ease-standard",
        "hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring",
        active && "bg-accent font-medium text-accent-foreground",
        className,
      )}
      {...props}
    >
      {icon ? (
        <span
          aria-hidden
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg border border-line/70 bg-background text-muted-foreground transition-colors [&_svg]:size-4",
            active ? "border-primary/25 bg-primary/10 text-primary" : "group-hover/flyout-item:text-foreground",
          )}
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm leading-tight font-medium text-foreground">{title}</span>
        {description ? (
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{description}</span>
        ) : null}
      </span>
      {badge !== undefined ? (
        <span className="shrink-0 rounded-(--badge-radius) bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
          {badge}
        </span>
      ) : null}
    </button>
  );
}

function SidebarFlyoutFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-flyout-footer"
      className={cn(
        "mt-auto flex items-center justify-between gap-2 border-t border-line/70 px-4 py-2.5 text-xs text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/* ── Embeddable Appearance & Composer Panel (`SidebarCustomizer`) ────────── */

export interface SidebarComposerSection {
  readonly id: string;
  readonly label: string;
  readonly enabled: boolean;
}

export interface SidebarCustomizerProps extends React.ComponentProps<"div"> {
  /** Controlled appearance (if omitted, reads & updates enclosing `SidebarProvider`). */
  value?: SidebarAppearance;
  onValueChange?: (next: SidebarAppearance) => void;
  /** Optional list of modular sidebar sections the user can toggle on/off. */
  sections?: readonly SidebarComposerSection[];
  onToggleSection?: (id: string) => void;
  /** Optional reorder callback for modular sidebar sections (renders compact up/down controls). */
  onReorderSection?: (id: string, direction: "up" | "down") => void;
}

const SIDEBAR_PRESETS: readonly {
  readonly id: string;
  readonly label: string;
  readonly appearance: Omit<SidebarAppearance, "side">;
}[] = [
  {
    id: "saas",
    label: "SaaS",
    appearance: { design: "classic", variant: "inset", collapsible: "icon", hoverMode: "none", mobileMode: "dock" },
  },
  {
    id: "organic",
    label: "Organic",
    appearance: {
      design: "organic",
      variant: "floating",
      collapsible: "icon",
      hoverMode: "none",
      mobileMode: "floating-dock",
    },
  },
  {
    id: "flyout",
    label: "Flyout",
    appearance: {
      design: "flyout",
      variant: "floating",
      collapsible: "icon",
      hoverMode: "flyout",
      mobileMode: "dock",
    },
  },
  {
    id: "branched",
    label: "Branched",
    appearance: {
      design: "branched",
      variant: "sidebar",
      collapsible: "icon",
      hoverMode: "none",
      mobileMode: "dock",
    },
  },
  {
    id: "bento",
    label: "Bento",
    appearance: {
      design: "bento",
      variant: "floating",
      collapsible: "icon",
      hoverMode: "expand",
      mobileMode: "floating-dock",
    },
  },
];

const DESIGN_OPTIONS: readonly { id: SidebarDesign; label: string }[] = [
  { id: "classic", label: "Classic" },
  { id: "organic", label: "Organic" },
  { id: "flyout", label: "Flyout" },
  { id: "branched", label: "Branched" },
  { id: "bento", label: "Bento" },
];

const VARIANT_OPTIONS: readonly { id: SidebarVariant; label: string }[] = [
  { id: "sidebar", label: "Docked" },
  { id: "floating", label: "Floating" },
  { id: "inset", label: "Inset" },
  { id: "merged", label: "Merged" },
];

const COLLAPSE_OPTIONS: readonly { id: SidebarCollapsible; label: string }[] = [
  { id: "icon", label: "Icon rail" },
  { id: "offcanvas", label: "Off-canvas" },
  { id: "none", label: "Pinned" },
];

const HOVER_OPTIONS: readonly { id: SidebarHoverMode; label: string }[] = [
  { id: "none", label: "Click only" },
  { id: "expand", label: "Hover expand" },
  { id: "flyout", label: "Hover flyout" },
];

const MOBILE_OPTIONS: readonly { id: SidebarMobileMode; label: string }[] = [
  { id: "dock", label: "Dock" },
  { id: "floating-dock", label: "Floating" },
  { id: "pill-dock", label: "Pill" },
  { id: "tab-bar", label: "Tab bar" },
  { id: "glass-island", label: "Island" },
  { id: "sheet", label: "Sheet" },
];

function ChoiceRow<T extends string>({
  label,
  value,
  options,
  onSelect,
  disabled = false,
  note,
}: {
  label: string;
  value: T;
  options: readonly { id: T; label: string }[];
  onSelect: (next: T) => void;
  disabled?: boolean;
  note?: string;
}) {
  const labelId = React.useId();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span id={labelId} className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </span>
        {note ? <span className="text-[10px] text-muted-foreground/80">{note}</span> : null}
      </div>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1">
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(opt.id)}
              aria-pressed={active}
              className={cn(
                "rounded-(--button-radius) border px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-line bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SidebarCustomizer({
  value: valueProp,
  onValueChange,
  sections,
  onToggleSection,
  onReorderSection,
  className,
  ...props
}: SidebarCustomizerProps) {
  const provider = React.useContext(SidebarProviderContext);
  const current = valueProp ?? provider?.appearance ?? DEFAULT_SIDEBAR_APPEARANCE;
  const [copied, setCopied] = React.useState(false);
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const update = (patch: Partial<SidebarAppearance>) => {
    const next: SidebarAppearance = { ...current, ...patch };
    if (patch.hoverMode === "expand") {
      provider?.setSlotOpen("primary", false);
    }
    if (onValueChange) onValueChange(next);
    else provider?.setAppearance(patch);
  };

  const handleCopyConfig = () => {
    const serialized = JSON.stringify(current, null, 2);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(serialized).catch(() => {
        // Clipboard access unavailable
      });
    }
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      data-slot="sidebar-customizer"
      className={cn(
        "flex flex-col gap-3.5 rounded-(--card-radius) border border-line bg-surface-raised surface-raised p-4 text-sm",
        className,
      )}
      {...props}
    >
      <div className="flex flex-col gap-1.5 border-b border-line pb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Presets</span>
          <button
            type="button"
            data-slot="sidebar-customizer-copy"
            onClick={handleCopyConfig}
            className="inline-flex items-center gap-1 rounded-(--button-radius) border border-line bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? <CheckIcon className="size-3 text-primary" /> : <CopyIcon className="size-3" />}
            <span>{copied ? "Copied" : "Copy config"}</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {SIDEBAR_PRESETS.map((preset) => {
            const p = preset.appearance;
            const active =
              current.design === p.design &&
              current.variant === p.variant &&
              current.collapsible === p.collapsible &&
              current.hoverMode === p.hoverMode &&
              current.mobileMode === p.mobileMode;
            return (
              <button
                key={preset.id}
                type="button"
                data-slot="sidebar-customizer-preset"
                aria-label={`Apply ${preset.label} preset`}
                aria-pressed={active}
                onClick={() => update(preset.appearance)}
                className={cn(
                  "rounded-(--button-radius) border px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary/50 bg-primary/12 text-primary"
                    : "border-line bg-background text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <ChoiceRow
        label="Design style"
        value={current.design}
        options={DESIGN_OPTIONS}
        onSelect={(design) => update({ design })}
      />
      <ChoiceRow
        label="Shell framing"
        value={current.variant}
        options={VARIANT_OPTIONS}
        onSelect={(variant) => update({ variant })}
      />
      <ChoiceRow
        label="Collapse mode"
        value={current.design === "flyout" ? "icon" : current.collapsible}
        options={COLLAPSE_OPTIONS}
        disabled={current.design === "flyout"}
        note={current.design === "flyout" ? "Locked to icon rail" : undefined}
        onSelect={(collapsible) => update({ collapsible })}
      />
      <ChoiceRow
        label="Hover behavior"
        value={current.design === "flyout" ? "flyout" : current.hoverMode}
        options={HOVER_OPTIONS}
        disabled={current.design === "flyout"}
        note={current.design === "flyout" ? "Managed by flyout" : undefined}
        onSelect={(hoverMode) => update({ hoverMode })}
      />
      <ChoiceRow
        label="Mobile navigation"
        value={current.mobileMode}
        options={MOBILE_OPTIONS}
        onSelect={(mobileMode) => update({ mobileMode })}
      />
      <ChoiceRow
        label="Position"
        value={current.side}
        options={[
          { id: "left", label: "Left" },
          { id: "right", label: "Right" },
        ]}
        onSelect={(side) => update({ side })}
      />
      {sections && sections.length > 0 && onToggleSection ? (
        <div className="flex flex-col gap-1.5 border-t border-line pt-3">
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Compose sections
          </span>
          <div className="flex flex-wrap gap-1.5">
            {sections.map((section, index) =>
              onReorderSection ? (
                <div
                  key={section.id}
                  data-slot="sidebar-customizer-section"
                  className={cn(
                    "inline-flex items-center overflow-hidden rounded-(--badge-radius) border transition-colors",
                    section.enabled ? "border-primary/40 bg-primary/10" : "border-line bg-background opacity-75",
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={section.enabled}
                    onClick={() => onToggleSection(section.id)}
                    className={cn(
                      "px-2 py-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                      section.enabled ? "text-primary" : "text-muted-foreground line-through",
                    )}
                  >
                    {section.label}
                  </button>
                  <span aria-hidden className="h-3.5 w-px bg-line/80" />
                  <button
                    type="button"
                    disabled={index === 0}
                    aria-label={`Move ${section.label} up`}
                    onClick={() => onReorderSection(section.id, "up")}
                    className="grid size-6 place-items-center text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ChevronUpIcon className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={index === sections.length - 1}
                    aria-label={`Move ${section.label} down`}
                    onClick={() => onReorderSection(section.id, "down")}
                    className="grid size-6 place-items-center text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ChevronDownIcon className="size-3" />
                  </button>
                </div>
              ) : (
                <button
                  key={section.id}
                  type="button"
                  aria-pressed={section.enabled}
                  onClick={() => onToggleSection(section.id)}
                  className={cn(
                    "rounded-(--badge-radius) border px-2 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    section.enabled
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-line bg-background text-muted-foreground line-through opacity-70 hover:opacity-100",
                  )}
                >
                  {section.label}
                </button>
              ),
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export {
  Sidebar,
  SidebarBranch,
  SidebarBranchContent,
  SidebarBranchItem,
  SidebarBranchTrigger,
  SidebarContent,
  SidebarCustomizer,
  SidebarFlyout,
  SidebarFlyoutFooter,
  SidebarFlyoutHeader,
  SidebarFlyoutItem,
  SidebarFlyoutSection,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  SidebarTriggerGroup,
  useSidebar,
  useSidebarAppearance,
  useSidebarLayout,
};
