"use client";

/**
 * What the sidebar files share: the option types, the provider and instance contexts, and the hooks
 * that read them. No component and no motion here, so `useSidebar` costs nothing on its own.
 * Import from `ui/sidebar`, which re-exports everything public.
 */
import * as React from "react";
import type { MobileDockVariant } from "@/registry/base/ui/mobile-dock";

export const SIDEBAR_COOKIE_NAME = "sidebar_state";
export const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
export const SIDEBAR_WIDTH = "16rem";
export const SIDEBAR_WIDTH_MOBILE = "19.5rem";
export const SIDEBAR_WIDTH_ICON = "3.25rem";
export const SIDEBAR_KEYBOARD_SHORTCUT = "b";

/* ── Public types ────────────────────────────────────────────────────────── */

export type SidebarSide = "left" | "right";
export type SidebarVariant = "sidebar" | "floating" | "inset" | "merged";
export type SidebarCollapsible = "offcanvas" | "icon" | "none";
export type SidebarHoverMode = "none" | "expand" | "flyout";
export type SidebarDesign = "classic" | "organic" | "flyout" | "branched" | "bento";
export type SidebarMobileMode = "sheet" | "dock" | "floating-dock" | "pill-dock" | "tab-bar" | "glass-island";

export function resolveMobileDockVariant(mode: SidebarMobileMode): MobileDockVariant | null {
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

export const LAYOUT_KEYS = [
  "side",
  "variant",
  "design",
  "collapsible",
  "hoverMode",
  "mobileMode",
  "canCollapse",
] as const;

export function sameLayout(a: SidebarLayout, b: SidebarLayout): boolean {
  return LAYOUT_KEYS.every((key) => a[key] === b[key]);
}

/** The one place that turns props + appearance into effective settings. */
export function resolveSidebarLayout(
  own: Partial<SidebarAppearance>,
  inherited: SidebarAppearance | null,
): SidebarLayout {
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

export const DEFAULT_SIDEBAR_LAYOUT = /* @__PURE__ */ resolveSidebarLayout({}, null);

/** Pinned state: a flyout rail is always collapsed, a non-collapsible sidebar always expanded. */
export function resolveSidebarState(layout: SidebarLayout, open: boolean): SidebarState {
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

export interface SidebarProviderContextValue {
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

export const SidebarProviderContext = /* @__PURE__ */ React.createContext<SidebarProviderContextValue | null>(null);

export interface SidebarInstanceContextValue {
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
  /** Where each gliding highlight of this sidebar was last seen, by name (see `SidebarActiveIndicator`). */
  readonly indicatorRects: React.RefObject<Map<string, DOMRect>>;
}

export const SidebarInstanceContext = /* @__PURE__ */ React.createContext<SidebarInstanceContextValue | null>(null);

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

export function useSidebar(slotOverride?: string): UseSidebarReturn {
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

export function readLayout(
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
export function useSidebarLayout(slotOverride?: string): UseSidebarLayoutReturn {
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

export function useSidebarAppearance() {
  const provider = React.useContext(SidebarProviderContext);
  if (!provider) {
    throw new Error("useSidebarAppearance must be used within a SidebarProvider.");
  }
  return {
    appearance: provider.appearance,
    setAppearance: provider.setAppearance,
  };
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (!ref) return;
  if (typeof ref === "function") ref(value);
  else (ref as React.MutableRefObject<T | null>).current = value;
}

/** The tinted surface of the `organic` design, set on whichever element draws the sidebar. */
export const ORGANIC_SURFACE_STYLE = {
  "--sb-organic-bg": "color-mix(in oklab, var(--surface-raised) 84%, var(--foreground) 10%)",
} as React.CSSProperties;
