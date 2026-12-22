"use client";

/**
 * The plain parts of `Sidebar`: trigger, rail, inset, header, groups and menu rows. The gliding
 * highlight of the active row is a CSS transition, so none of them loads a motion library.
 * Import from `ui/sidebar`, which re-exports them.
 */
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { assignRef, SidebarInstanceContext, useSidebar, useSidebarLayout } from "@/registry/base/lib/sidebar-context";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Separator } from "@/registry/base/ui/separator";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { PanelLeftIcon, PanelRightIcon } from "@/registry/core/lib/icons";
import { Slot } from "@/registry/core/lib/slot";
import { cn } from "@/registry/core/lib/utils";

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

const SidebarTriggerGroupContext = /* @__PURE__ */ React.createContext<SidebarTriggerGroupContextValue | null>(null);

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
        "absolute inset-y-0 z-20 hidden w-4 -translate-x-1/2 transition-colors duration-fast group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:left-1/2 after:w-[2px] after:transition-colors hover:after:bg-sidebar-border sm:flex",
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
        "flex h-8 shrink-0 items-center rounded-(--nav-radius) px-2 text-xs font-medium text-muted-foreground ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-base ease-standard motion-reduced:transition-none focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
        "group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0",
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
        "absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-(--nav-radius) p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-colors duration-fast hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
        "after:absolute after:-inset-2 md:after:hidden",
        "group-data-[collapsible=icon]:hidden",
        "group-data-[design=organic]:text-muted-foreground group-data-[design=organic]:hover:bg-foreground/10 group-data-[design=organic]:hover:text-foreground",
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

const sidebarMenuButtonVariants = /* @__PURE__ */ cva(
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

/**
 * The highlight behind the active row. When another row becomes active, the new highlight starts where
 * the old one was seen and slides home: one CSS transition, no layout library, and it can be
 * interrupted half-way.
 */
function SidebarActiveIndicator({ name, className }: { name: string; className?: string }) {
  const rects = React.useContext(SidebarInstanceContext)?.indicatorRects;
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useLayoutEffect(() => {
    const el = ref.current;
    const seen = rects?.current;
    if (!el || !seen) return;
    const from = seen.get(name);
    seen.delete(name);
    if (from) {
      el.style.transition = "none";
      el.style.transform = "none";
      const to = el.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (to.height > 0 && from.height > 0 && (dx !== 0 || dy !== 0)) {
        el.style.transform = `translate(${dx}px, ${dy}px)`;
        // Commit the starting point before the transition is allowed again.
        el.getBoundingClientRect();
      }
      el.style.transition = "";
      el.style.transform = "";
    }
    return () => {
      // Runs while the row is still in the page. Only the next highlight of this same update may use it.
      const rect = el.getBoundingClientRect();
      seen.set(name, rect);
      queueMicrotask(() => {
        if (seen.get(name) === rect) seen.delete(name);
      });
    };
  }, [rects, name]);

  return (
    <span
      ref={ref}
      aria-hidden
      data-slot="sidebar-active-indicator"
      className={cn(
        "pointer-events-none absolute z-0 transition-transform duration-base ease-spring motion-reduced:transition-none",
        className,
      )}
    />
  );
}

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
    isActive &&
      !isOrganic &&
      !isFlyout &&
      !isBento &&
      cn(
        "hover:text-selected-foreground data-[active=true]:text-selected-foreground",
        // `asChild` has no room for the sliding highlight: the row paints itself.
        asChild && "bg-selected hover:bg-selected",
      ),
    // Organic sculpted capsule styling (calm tonal capsule + crisp elevated disc)
    isOrganic &&
      cn(
        "rounded-full px-3 text-muted-foreground hover:bg-foreground/8 hover:text-foreground",
        "[&>svg]:transition-transform [&>svg]:duration-base [&>svg]:ease-spring",
        isActive &&
          cn(
            "hover:text-foreground data-[active=true]:text-foreground [&>svg]:scale-110 [&>svg]:text-primary",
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
          cn(
            "hover:text-selected-foreground data-[active=true]:text-selected-foreground",
            asChild ? "bg-selected ring-1 ring-line hover:bg-selected" : "bg-transparent",
          ),
      ),
    // Bento modular card styling (crisp tactile rows inside bento cards)
    isBento &&
      cn(
        "rounded-(--nav-radius) px-2 text-muted-foreground hover:bg-accent/65 hover:text-foreground",
        "[&>svg]:transition-transform [&>svg]:duration-fast [&>svg]:ease-spring hover:[&>svg]:scale-108 active:[&>svg]:scale-95",
        isActive &&
          cn(
            "data-[active=true]:text-foreground [&>svg]:text-primary",
            asChild ? "bg-background shadow-sm ring-1 ring-line/80" : "bg-transparent",
          ),
      ),
  );

  // Not for `asChild`: the caller's element keeps its single child (it gets a static background instead).
  const activeIndicator =
    !asChild && isActive && instance ? (
      <>
        <SidebarActiveIndicator
          name="pill"
          className={cn(
            "inset-0",
            isOrganic
              ? cn("rounded-full bg-background ring-1 ring-line/80", isOrganicRail ? "shadow-sm" : "shadow-xs")
              : isBento
                ? "rounded-(--nav-radius) bg-background shadow-sm ring-1 ring-line/80"
                : isFlyout
                  ? "rounded-full bg-selected shadow-xs ring-1 ring-line"
                  : "rounded-(--nav-radius) bg-selected shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_5%,transparent)]",
          )}
        />
        {isOrganic || isBento || isFlyout ? null : (
          <SidebarActiveIndicator
            name="bar"
            className="top-1/2 left-0 h-4.5 w-[2.5px] -translate-y-1/2 rounded-full bg-primary group-data-[collapsible=icon]:hidden"
          />
        )}
      </>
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
        // The highlight travels outside the row, so only an `asChild` row may clip.
        !asChild &&
          "overflow-visible [&>*:not([data-slot=sidebar-active-indicator])]:relative [&>*:not([data-slot=sidebar-active-indicator])]:z-10",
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
        "absolute top-1.5 right-1 z-10 flex aspect-square w-5 items-center justify-center rounded-(--nav-radius) p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-[color,background-color,opacity] duration-fast peer-hover/menu-button:text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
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
        "pointer-events-none absolute right-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-(--badge-radius) px-1.5 text-2xs font-medium text-muted-foreground tabular-nums select-none transition-colors duration-fast",
        "peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[active=true]/menu-button:text-sidebar-accent-foreground",
        "peer-data-[size=sm]/menu-button:top-1",
        "peer-data-[size=default]/menu-button:top-1.75",
        "peer-data-[size=lg]/menu-button:top-3.5",
        "group-data-[design=organic]:text-muted-foreground peer-data-[active=true]/menu-button:group-data-[design=organic]:text-foreground",
        // In flyout / icon mode show compact corner pill badge
        "group-data-[collapsible=icon]:-top-1! group-data-[collapsible=icon]:-right-1! group-data-[collapsible=icon]:h-4 group-data-[collapsible=icon]:min-w-4 group-data-[collapsible=icon]:rounded-full group-data-[collapsible=icon]:bg-primary group-data-[collapsible=icon]:px-1 group-data-[collapsible=icon]:text-2xs group-data-[collapsible=icon]:font-semibold group-data-[collapsible=icon]:text-primary-foreground!",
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
  // Varied from row to row, but the same on the server and in the browser.
  const id = React.useId();
  const width = `${50 + (Array.from(id).reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7) % 40)}%`;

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

export {
  SidebarContent,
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
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  SidebarTriggerGroup,
};
