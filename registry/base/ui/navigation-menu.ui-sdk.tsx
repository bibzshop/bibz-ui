"use client";

/**
 * NavigationMenu — site navigation with dropdown panels. One mark shows the open menu, or the current
 * page when all are closed, and travels between them.
 * Props: `viewport`. Parts: NavigationMenu, List, Item, Trigger, Content, Link, Indicator, Viewport.
 *
 * UI SDK twin of `navigation-menu.tsx` (docs/primitives.md): same parts, props, slots and classes.
 * Radix's `data-state`, `data-motion`, `--radix-navigation-menu-viewport-width/height` and string
 * values (`""` when closed) are kept. The viewport opens under the menu's start, as Radix's does;
 * the indicator measures the open trigger itself, in Radix's track around the list.
 */
import {
  NavigationMenuContent as NavigationMenuContentPrimitive,
  NavigationMenuItem as NavigationMenuItemPrimitive,
  NavigationMenuLink as NavigationMenuLinkPrimitive,
  NavigationMenuList as NavigationMenuListPrimitive,
  NavigationMenu as NavigationMenuPrimitive,
  NavigationMenuTrigger as NavigationMenuTriggerPrimitive,
  NavigationMenuViewport as NavigationMenuViewportPrimitive,
} from "@ui-sdk/react/navigation-menu";
import { cva } from "class-variance-authority";
import * as React from "react";
import { createPortal } from "react-dom";

import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { ChevronDownIcon } from "@/registry/core/lib/icons";
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/**
 * The open item as React renders it. UI SDK starts exit animations as soon as its state
 * changes, so `data-state="closed"` (which the viewport's `animate-out` reads) must already
 * be in the DOM: the root holds the value and the parts read it from here.
 */
const NavigationMenuContext = React.createContext<{
  value: string;
  close: () => void;
  orientation: "horizontal" | "vertical";
  track: HTMLDivElement | null;
  setTrack: (track: HTMLDivElement | null) => void;
}>({ value: "", close: () => {}, orientation: "horizontal", track: null, setTrack: () => {} });

const ItemContext = React.createContext(false);

/** The open trigger; failing that, the link of the page one is on (`active`). */
const CURRENT =
  '[data-slot="navigation-menu-trigger"][data-state="open"], [data-slot="navigation-menu-list"]:not(:has([data-slot="navigation-menu-trigger"][data-state="open"])) > [data-slot="navigation-menu-item"] > [data-slot="navigation-menu-link"][data-active]';

function NavigationMenu({
  className,
  children,
  viewport = true,
  effect,
  value,
  defaultValue = "",
  onValueChange,
  delayDuration = 200,
  skipDelayDuration: _skipDelayDuration,
  orientation = "horizontal",
  ...props
}: Omit<React.ComponentProps<"nav">, "defaultValue" | "onChange" | "onSelect"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  delayDuration?: number;
  skipDelayDuration?: number;
  orientation?: "horizontal" | "vertical";
  viewport?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const [current, setCurrent] = React.useState(defaultValue);
  const [track, setTrack] = React.useState<HTMLDivElement | null>(null);
  const open = value ?? current;
  const change = React.useCallback(
    (next: string) => {
      setCurrent(next);
      onValueChange?.(next);
    },
    [onValueChange],
  );
  const context = React.useMemo(
    () => ({ value: open, close: () => change(""), orientation, track, setTrack }),
    [open, change, orientation, track],
  );
  return (
    <NavigationMenuContext.Provider value={context}>
      <NavigationMenuPrimitive
        data-viewport={viewport}
        data-orientation={orientation}
        aria-label="Main"
        value={open || null}
        onValueChange={(next) => change(next ?? "")}
        delay={delayDuration}
        closeOnSelect
        orientation={orientation}
        {...effectProps(effect)}
        className={cn(
          "group/navigation-menu relative flex max-w-max flex-1 items-center justify-center",
          effectClass(effect),
          className,
        )}
        {...props}
      >
        <SelectionMark
          data-slot="navigation-menu-mark"
          active={CURRENT}
          follow={false}
          className="rounded-(--nav-radius) bg-accent shadow-(--nav-shadow-active)"
        />
        {children}
        {viewport && <NavigationMenuViewport effect={effect} />}
      </NavigationMenuPrimitive>
    </NavigationMenuContext.Provider>
  );
}

function NavigationMenuList({
  className,
  asChild,
  children,
  ...props
}: React.ComponentProps<"ul"> & { asChild?: boolean }) {
  const { setTrack } = React.useContext(NavigationMenuContext);
  // Radix wraps the list in a positioned track, where the indicator renders.
  return (
    <div ref={setTrack} style={{ position: "relative" }}>
      <NavigationMenuListPrimitive
        className={cn("group flex flex-1 list-none items-center justify-center gap-1", className)}
        render={renderPart("ul", { asChild, children })}
        {...props}
      >
        {asChild ? undefined : children}
      </NavigationMenuListPrimitive>
    </div>
  );
}

function NavigationMenuItem({
  className,
  asChild,
  children,
  value,
  ...props
}: Omit<React.ComponentProps<"li">, "value" | "onChange" | "onSelect" | "defaultValue"> & {
  value?: string;
  asChild?: boolean;
}) {
  const generated = React.useId();
  const id = value ?? generated;
  const open = React.useContext(NavigationMenuContext).value === id;
  return (
    <ItemContext.Provider value={open}>
      <NavigationMenuItemPrimitive
        value={id}
        className={cn("relative", className)}
        render={renderPart("li", { asChild, children })}
        {...props}
      >
        {asChild ? undefined : children}
      </NavigationMenuItemPrimitive>
    </ItemContext.Provider>
  );
}

const navigationMenuTriggerStyle = cva(
  "group inline-flex h-9 w-max items-center justify-center relative rounded-(--nav-radius) px-3 py-2 text-sm font-medium text-muted-foreground transition-[color,background-color,box-shadow] duration-fast outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-active:bg-accent data-active:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground group-data-indicator/navigation-menu:data-active:bg-transparent group-data-indicator/navigation-menu:data-[state=open]:bg-transparent",
);

function NavigationMenuTrigger({
  className,
  children,
  asChild,
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & { asChild?: boolean }) {
  const open = React.useContext(ItemContext);
  return (
    <NavigationMenuTriggerPrimitive
      className={cn(navigationMenuTriggerStyle(), "group", className)}
      render={renderPart("button", { asChild, children }, () => openState({ open }))}
      {...props}
    >
      {asChild ? undefined : (
        <>
          {children}{" "}
          <ChevronDownIcon
            className="-mr-0.5 ml-1 size-3.5 opacity-70 transition-transform duration-base ease-standard group-data-[state=open]:rotate-180 motion-reduced:transition-none"
            aria-hidden="true"
          />
        </>
      )}
    </NavigationMenuTriggerPrimitive>
  );
}

function NavigationMenuContent({
  className,
  asChild,
  children,
  forceMount,
  ...props
}: Omit<React.ComponentProps<"div">, "onChange" | "onSelect" | "defaultValue"> & {
  asChild?: boolean;
  forceMount?: true;
}) {
  const open = React.useContext(ItemContext);
  return (
    <NavigationMenuContentPrimitive
      keepMounted={forceMount}
      side="bottom"
      align="start"
      // Without a viewport the content is its own popup: this lands it where Radix's `mt-1.5`
      // puts it under the trigger (measured; UI SDK's inline `margin: 0` drops the class's margin).
      sideOffset={12}
      className={cn(
        "top-0 left-0 w-full p-1 [animation-duration:var(--nerve-trail)] ease-enter data-[motion=from-end]:slide-in-from-right-12 data-[motion=from-start]:slide-in-from-left-12 data-[motion=to-end]:slide-out-to-right-12 data-[motion=to-start]:slide-out-to-left-12 data-[motion^=from-]:animate-in data-[motion^=from-]:fade-in data-[motion^=to-]:animate-out data-[motion^=to-]:fade-out md:absolute md:w-auto motion-reduced:animate-none!",
        "group-data-[viewport=false]/navigation-menu:top-full group-data-[viewport=false]/navigation-menu:mt-(--navigation-menu-gap,0.375rem) group-data-[viewport=false]/navigation-menu:overflow-hidden group-data-[viewport=false]/navigation-menu:rounded-(--overlay-radius) group-data-[viewport=false]/navigation-menu:border group-data-[viewport=false]/navigation-menu:bg-popover group-data-[viewport=false]/navigation-menu:text-popover-foreground group-data-[viewport=false]/navigation-menu:shadow-(--overlay-shadow) group-data-[viewport=false]/navigation-menu:surface-overlay group-data-[viewport=false]/navigation-menu:duration-200 group-data-[viewport=false]/navigation-menu:data-[state=closed]:animate-out group-data-[viewport=false]/navigation-menu:data-[state=closed]:fade-out-0 group-data-[viewport=false]/navigation-menu:data-[state=closed]:zoom-out-97 group-data-[viewport=false]/navigation-menu:data-[state=open]:animate-in group-data-[viewport=false]/navigation-menu:data-[state=open]:fade-in-0 group-data-[viewport=false]/navigation-menu:data-[state=open]:zoom-in-97",
        className,
      )}
      render={renderPart("div", { asChild, children }, () => openState({ open }))}
      {...props}
    >
      {asChild ? undefined : children}
    </NavigationMenuContentPrimitive>
  );
}

/**
 * The open content's size, as Radix gives its viewport (UI SDK's `--viewport-width/height`
 * add the viewport's border, which Radix's do not).
 */
function useOpenContentSize(popup: HTMLElement | null) {
  const [size, setSize] = React.useState<{ width: number; height: number } | null>(null);
  React.useLayoutEffect(() => {
    if (!popup) return;
    let observed: HTMLElement | null = null;
    const resize = new ResizeObserver(() => {
      if (observed) setSize({ width: observed.offsetWidth, height: observed.offsetHeight });
    });
    const track = () => {
      const open = popup.querySelector<HTMLElement>('[data-slot="navigation-menu-content"][data-state="open"]');
      if (!open || open === observed) return;
      if (observed) resize.unobserve(observed);
      observed = open;
      resize.observe(open);
      setSize({ width: open.offsetWidth, height: open.offsetHeight });
    };
    track();
    const mutations = new MutationObserver(track);
    mutations.observe(popup, { childList: true, subtree: true, attributeFilter: ["data-state"] });
    return () => {
      mutations.disconnect();
      resize.disconnect();
    };
  }, [popup]);
  return size;
}

function NavigationMenuViewport({
  className,
  effect,
  style,
  ...props
}: Omit<React.ComponentProps<"div">, "onChange" | "onSelect" | "defaultValue"> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const { value } = React.useContext(NavigationMenuContext);
  const wrapper = React.useRef<HTMLDivElement>(null);
  const anchor = React.useMemo(
    () => ({ getBoundingClientRect: () => wrapper.current?.getBoundingClientRect() ?? new DOMRect() }),
    [],
  );
  const [popup, setPopup] = React.useState<HTMLDivElement | null>(null);
  const size = useOpenContentSize(popup);
  return (
    <div ref={wrapper} className={cn("absolute top-full left-0 isolate z-50 flex justify-center")}>
      <NavigationMenuViewportPrimitive
        ref={setPopup}
        side="bottom"
        align="start"
        // UI SDK places the popup with an inline `margin: 0`: the class's `mt-1.5` becomes the offset.
        sideOffset={6}
        anchor={anchor}
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          "relative mt-(--navigation-menu-gap,0.375rem) max-w-[calc(100vw-1rem)] origin-top h-[var(--radix-navigation-menu-viewport-height)] w-full overflow-hidden rounded-(--overlay-radius) border bg-popover text-popover-foreground shadow-(--overlay-shadow) surface-overlay transition-[width,height] duration-base ease-enter data-[state=closed]:animate-out data-[state=closed]:duration-instant data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-97 data-[state=open]:animate-in data-[state=open]:duration-fast data-[state=open]:fade-in-0 data-[state=open]:zoom-in-97 motion-reduced:animate-none! motion-reduced:transition-none md:w-[var(--radix-navigation-menu-viewport-width)]",
          effectClass(effect),
          className,
        )}
        style={
          {
            "--radix-navigation-menu-viewport-width": size && `${size.width}px`,
            "--radix-navigation-menu-viewport-height": size && `${size.height}px`,
            ...style,
          } as React.CSSProperties
        }
        render={renderPart("div", {}, () => openState({ open: Boolean(value) }))}
        {...props}
      />
    </div>
  );
}

function NavigationMenuLink({
  className,
  active,
  onSelect,
  onClick,
  asChild,
  children,
  ...props
}: Omit<React.ComponentProps<"a">, "onSelect"> & {
  active?: boolean;
  /** Runs when the link is chosen; `event.preventDefault()` keeps the menu open. */
  onSelect?: (event: Event) => void;
  asChild?: boolean;
}) {
  const { close } = React.useContext(NavigationMenuContext);
  return (
    <NavigationMenuLinkPrimitive
      current={active}
      closeOnSelect={!onSelect}
      className={cn(
        "flex flex-col gap-0.5 rounded-[max(0px,calc(var(--overlay-radius)-4px))] px-2.5 py-2 text-sm transition-colors duration-fast outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground data-active:bg-accent data-active:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (!onSelect) return;
        const select = new CustomEvent("navigationMenu.linkSelect", { bubbles: true, cancelable: true });
        onSelect(select);
        if (!select.defaultPrevented) close();
      }}
      render={renderPart("a", { asChild, children }, () => ({ "data-active": active ? "" : undefined }))}
      {...props}
    >
      {asChild ? undefined : children}
    </NavigationMenuLinkPrimitive>
  );
}

function NavigationMenuIndicator({
  className,
  style,
  forceMount,
  ...props
}: React.ComponentProps<"div"> & { forceMount?: true }) {
  const { value, orientation, track } = React.useContext(NavigationMenuContext);
  const visible = Boolean(value);
  const [box, setBox] = React.useState<{ offset: number; size: number } | null>(null);
  const [present, setPresent] = React.useState(visible);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (!track || !visible) return;
    setPresent(true);
    const measure = () => {
      const trigger = track.querySelector<HTMLElement>('[data-slot="navigation-menu-trigger"][data-state="open"]');
      if (!trigger) return;
      const horizontal = orientation === "horizontal";
      setBox({
        offset: horizontal ? trigger.offsetLeft : trigger.offsetTop,
        size: horizontal ? trigger.offsetWidth : trigger.offsetHeight,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [track, visible, orientation]);
  React.useEffect(() => {
    // Hidden: stays until its exit animation ends, as Radix's Presence does.
    if (!visible && !ref.current?.getAnimations().length) setPresent(false);
  }, [visible]);
  if (!track || !box || !(present || visible || forceMount)) return null;
  const horizontal = orientation === "horizontal";
  return createPortal(
    <div
      ref={ref}
      aria-hidden
      data-slot="navigation-menu-indicator"
      data-state={visible ? "visible" : "hidden"}
      data-orientation={orientation}
      className={cn(
        "top-full z-[1] flex h-1.5 items-end justify-center overflow-hidden data-[state=hidden]:animate-out data-[state=hidden]:fade-out data-[state=visible]:animate-in data-[state=visible]:fade-in",
        className,
      )}
      style={{
        position: "absolute",
        ...(horizontal
          ? { left: 0, width: `${box.size}px`, transform: `translateX(${box.offset}px)` }
          : { top: 0, height: `${box.size}px`, transform: `translateY(${box.offset}px)` }),
        ...style,
      }}
      onAnimationEnd={() => {
        if (!visible) setPresent(false);
      }}
      {...props}
    >
      <div className="relative top-[60%] h-2 w-2 rotate-45 rounded-tl-xs bg-border" />
    </div>,
    track,
  );
}

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
  navigationMenuTriggerStyle,
};
