"use client";

/**
 * The phone rendering of `Sidebar` (sheet, swipeable drawer, dock). `ui/sidebar` loads it lazily the
 * first time a sidebar renders on a small screen: a desktop visit never downloads it.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import {
  ORGANIC_SURFACE_STYLE,
  SIDEBAR_WIDTH_MOBILE,
  SidebarInstanceContext,
  type SidebarMobileNavItem,
  SidebarProviderContext,
} from "@/registry/base/lib/sidebar-context";
import {
  MobileDock,
  MobileDockAction,
  MobileDockBar,
  MobileDockDrawer,
  MobileDockItem,
  type MobileDockQuickAction,
  type MobileDockVariant,
} from "@/registry/base/ui/mobile-dock";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/registry/base/ui/sheet";
import { SidebarBranchContent, SidebarMenuSub } from "@/registry/base/ui/sidebar-branch";
import { SidebarFlyout } from "@/registry/base/ui/sidebar-flyout";
import {
  SidebarFooter,
  SidebarHeader,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/registry/base/ui/sidebar-parts";
import { MenuIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

/* ── Dock tabs read from the sidebar's own menu ──────────────────────────── */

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

/* ── Rendering ───────────────────────────────────────────────────────────── */

/** The handle just outside the panel's open edge, over the scrim: tap it, or drag the panel, to close. */
function CloseGrip({ isRightSide, onClose }: { isRightSide: boolean; onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close navigation"
      className={cn(
        "group/grip absolute inset-y-0 z-10 flex w-7 items-center justify-center outline-none",
        isRightSide ? "right-full" : "left-full",
      )}
    >
      <span
        aria-hidden
        className="h-14 w-1 rounded-full bg-white/60 shadow-sm transition-colors duration-fast group-hover/grip:bg-white group-focus-visible/grip:bg-white group-focus-visible/grip:ring-2 group-focus-visible/grip:ring-ring"
      />
    </button>
  );
}

/** The drawer of a `contained` sidebar: it stays inside its wrapper, where a portalled sheet would cover the page. */
function ContainedDrawer({ children, showEdge }: { children: React.ReactNode; showEdge: boolean }) {
  const provider = React.useContext(SidebarProviderContext);
  const instance = React.useContext(SidebarInstanceContext);
  const m = useMotionPreset();
  if (!provider || !instance) return null;
  const { openMobile, setOpenMobile } = provider;
  const isRightSide = instance.side === "right";
  const isOrganic = instance.design === "organic";
  const away = isRightSide ? "100%" : "-100%";

  return (
    <>
      {showEdge && !openMobile ? (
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
            if (pulled) setOpenMobile(true);
          }}
          onClick={() => setOpenMobile(true)}
          className={cn(
            "absolute inset-y-0 z-30 flex w-4 cursor-grab touch-pan-y items-center justify-center active:cursor-grabbing",
            isRightSide ? "right-0" : "left-0",
          )}
        >
          <span aria-hidden className="h-14 w-1 rounded-full bg-foreground/20" />
        </motion.div>
      ) : null}

      <AnimatePresence>
        {openMobile ? (
          <motion.div
            key="scrim"
            aria-hidden
            data-slot="sidebar-mobile-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={m.transition.fast}
            onClick={() => setOpenMobile(false)}
            className="absolute inset-0 z-60 bg-scrim surface-scrim"
          />
        ) : null}
        {openMobile ? (
          <motion.aside
            key="drawer"
            ref={focusOnMount}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            data-sidebar="sidebar"
            data-slot="sidebar"
            data-mobile="true"
            data-design={instance.design}
            initial={m.reduced ? { opacity: 0 } : { x: away }}
            animate={{ x: 0, opacity: 1 }}
            exit={m.reduced ? { opacity: 0 } : { x: away }}
            transition={m.reduced ? { duration: 0.12 } : m.transition.base}
            drag="x"
            dragConstraints={isRightSide ? { left: 0, right: 260 } : { left: -260, right: 0 }}
            dragElastic={0.08}
            dragMomentum={false}
            onDragEnd={(_, info) => {
              const dismissed = isRightSide
                ? info.offset.x > 64 || info.velocity.x > 220
                : info.offset.x < -64 || info.velocity.x < -220;
              if (dismissed) setOpenMobile(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpenMobile(false);
            }}
            style={isOrganic ? ORGANIC_SURFACE_STYLE : undefined}
            className={cn(
              "absolute inset-y-0 z-60 flex w-[min(82%,18rem)] touch-pan-y flex-col bg-sidebar text-sidebar-foreground shadow-overlay outline-none",
              isRightSide ? "right-0 border-l border-sidebar-border" : "left-0 border-r border-sidebar-border",
              isOrganic && "bg-(--sb-organic-bg) text-foreground",
            )}
          >
            <div className="relative isolate flex h-full w-full flex-col">
              {children}
              <CloseGrip isRightSide={isRightSide} onClose={() => setOpenMobile(false)} />
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </>
  );
}

/** Focus the panel itself (never its search field: that would pop the phone's keyboard), and give focus back after. */
function focusOnMount(node: HTMLElement | null) {
  if (!node) return;
  const previous = node.ownerDocument.activeElement as HTMLElement | null;
  node.focus({ preventScroll: true });
  return () => previous?.focus?.({ preventScroll: true });
}

function PortalledSheet({ children }: { children: React.ReactNode }) {
  const provider = React.useContext(SidebarProviderContext);
  const instance = React.useContext(SidebarInstanceContext);
  if (!provider || !instance) return null;
  const isOrganic = instance.design === "organic";

  return (
    <Sheet open={provider.openMobile} onOpenChange={provider.setOpenMobile}>
      <SheetContent
        data-sidebar="sidebar"
        data-slot="sidebar"
        data-mobile="true"
        data-design={instance.design}
        // Focus the panel, not its first field: a search input would pop the phone's keyboard.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.target as HTMLElement | null)?.focus?.({ preventScroll: true });
        }}
        className={cn(
          "w-(--sidebar-width) max-w-[calc(100vw-3rem)] overflow-visible border-0 bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden",
          isOrganic && "bg-(--sb-organic-bg) text-foreground",
        )}
        style={
          {
            ...(isOrganic ? ORGANIC_SURFACE_STYLE : {}),
            "--sidebar-width": SIDEBAR_WIDTH_MOBILE,
          } as React.CSSProperties
        }
        side={instance.side}
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Navigation</SheetTitle>
          <SheetDescription>The menu of this app.</SheetDescription>
        </SheetHeader>
        <div className="relative isolate flex h-full w-full flex-col">
          {children}
          <CloseGrip isRightSide={instance.side === "right"} onClose={() => provider.setOpenMobile(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

function DockTab({ item, captioned }: { item: SidebarMobileNavItem; captioned?: boolean }) {
  return (
    <MobileDockItem
      icon={item.icon}
      label={item.label}
      active={item.active}
      badge={item.badge}
      captioned={captioned}
      onClick={item.onSelect}
    />
  );
}

export interface SidebarMobileProps {
  contained: boolean;
  /** `null` for the sheet alone, without a dock. */
  dockVariant: MobileDockVariant | null;
  items?: readonly SidebarMobileNavItem[];
  overflowItems?: readonly SidebarMobileNavItem[];
  actions?: readonly MobileDockQuickAction[];
  tabCount?: 4 | 5;
  children: React.ReactNode;
}

function SidebarMobile({
  contained,
  dockVariant,
  items: itemsProp,
  overflowItems = [],
  actions,
  tabCount,
  children,
}: SidebarMobileProps) {
  const provider = React.useContext(SidebarProviderContext);
  const items = React.useMemo(
    () => itemsProp ?? (dockVariant ? extractMobileItemsFromChildren(children) : []),
    [itemsProp, dockVariant, children],
  );
  const hasAction = (actions?.length ?? 0) > 0;
  const panel = contained ? (
    <ContainedDrawer showEdge={dockVariant === null}>{children}</ContainedDrawer>
  ) : (
    <PortalledSheet>{children}</PortalledSheet>
  );
  if (!dockVariant) return panel;

  const visibleCount = hasAction ? 4 : (tabCount ?? (items.length === 5 ? 5 : 4));
  const tabs = items.slice(0, visibleCount);
  const overflow = [...items.slice(visibleCount), ...overflowItems];
  const fullMenu = (captioned?: boolean) => (
    <DockTab
      item={{ id: "full-menu", icon: <MenuIcon />, label: "Full menu", onSelect: () => provider?.setOpenMobile(true) }}
      captioned={captioned}
    />
  );
  // No tab to show (the menu lives in a component of its own, and no `mobileItems`): the bar itself opens the menu.
  const menuInBar = tabs.length === 0 && !hasAction;

  return (
    <>
      {panel}
      <MobileDock variant={dockVariant} contained={contained} aria-label="Mobile sidebar navigation">
        <MobileDockBar>
          {(hasAction ? tabs.slice(0, 2) : tabs).map((item) => (
            <DockTab key={item.id} item={item} />
          ))}
          {hasAction ? <MobileDockAction actions={actions} /> : null}
          {hasAction ? tabs.slice(2).map((item) => <DockTab key={item.id} item={item} />) : null}
          {menuInBar ? fullMenu() : null}
        </MobileDockBar>
        {menuInBar && overflow.length === 0 ? null : (
          <MobileDockDrawer heading="More">
            {overflow.map((item) => (
              <DockTab key={item.id} item={item} captioned />
            ))}
            {menuInBar ? null : fullMenu(true)}
          </MobileDockDrawer>
        )}
      </MobileDock>
    </>
  );
}

export default SidebarMobile;
