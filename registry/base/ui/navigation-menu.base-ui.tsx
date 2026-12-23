"use client";

/**
 * NavigationMenu — site navigation with dropdown panels. One mark shows the open menu, or the current
 * page when all are closed, and travels between them.
 * Props: `viewport`. Parts: NavigationMenu, List, Item, Trigger, Content, Link, Indicator, Viewport.
 *
 * Base UI twin of `navigation-menu.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state` and `data-motion` (computed from Base UI's activation direction),
 * `--radix-navigation-menu-viewport-width/height` and string values (`""` when closed) are kept.
 * The viewport is Base UI's Positioner > Popup > Viewport, portalled into Radix's wrapper under
 * the menu. Base UI has no Indicator: the twin measures the open trigger itself.
 */
import { NavigationMenu as NavigationMenuPrimitive } from "@base-ui/react/navigation-menu";
import { cva } from "class-variance-authority";
import * as React from "react";
import { createPortal } from "react-dom";

import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { ChevronDownIcon } from "@/registry/core/lib/icons";
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const NavigationMenuContext = React.createContext<{
  value: string;
  orientation: "horizontal" | "vertical";
  track: HTMLDivElement | null;
  setTrack: (track: HTMLDivElement | null) => void;
}>({ value: "", orientation: "horizontal", track: null, setTrack: () => {} });

/** The open trigger; failing that, the link of the page one is on (`active`). */
const CURRENT =
  '[data-slot="navigation-menu-trigger"][data-state="open"], [data-slot="navigation-menu-list"]:not(:has([data-slot="navigation-menu-trigger"][data-state="open"])) > [data-slot="navigation-menu-item"] > [data-slot="navigation-menu-link"][data-active]';

function NavigationMenu({
  className,
  children,
  viewport = true,
  effect,
  value,
  defaultValue,
  onValueChange,
  delayDuration = 200,
  skipDelayDuration: _skipDelayDuration,
  orientation = "horizontal",
  ...props
}: Omit<React.ComponentProps<"nav">, "defaultValue"> & {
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
  const [current, setCurrent] = React.useState(defaultValue ?? "");
  const [track, setTrack] = React.useState<HTMLDivElement | null>(null);
  const open = value ?? current;
  const context = React.useMemo(() => ({ value: open, orientation, track, setTrack }), [open, orientation, track]);
  return (
    <NavigationMenuContext.Provider value={context}>
      <NavigationMenuPrimitive.Root
        data-slot="navigation-menu"
        data-viewport={viewport}
        data-orientation={orientation}
        aria-label="Main"
        value={value === undefined ? undefined : value || null}
        defaultValue={defaultValue || null}
        onValueChange={(next) => {
          setCurrent(next ?? "");
          onValueChange?.(next ?? "");
        }}
        delay={delayDuration}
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
        {viewport ? <NavigationMenuViewport effect={effect} /> : <InlinePopup />}
      </NavigationMenuPrimitive.Root>
    </NavigationMenuContext.Provider>
  );
}

/** Without a viewport, each content still goes through Base UI's popup, unstyled, under its trigger. */
function InlinePopup() {
  const [container, setContainer] = React.useState<HTMLDivElement | null>(null);
  return (
    <div ref={setContainer}>
      <NavigationMenuPrimitive.Portal container={container}>
        <NavigationMenuPrimitive.Positioner
          className="z-50"
          side="bottom"
          align="start"
          collisionAvoidance={{ side: "none", align: "none" }}
        >
          <NavigationMenuPrimitive.Popup>
            <NavigationMenuPrimitive.Viewport className="relative" />
          </NavigationMenuPrimitive.Popup>
        </NavigationMenuPrimitive.Positioner>
      </NavigationMenuPrimitive.Portal>
    </div>
  );
}

function NavigationMenuList({
  className,
  asChild,
  children,
  ...props
}: React.ComponentProps<"ul"> & { asChild?: boolean }) {
  const { setTrack, orientation } = React.useContext(NavigationMenuContext);
  // Radix wraps the list in a positioned track, where the indicator renders.
  return (
    <div ref={setTrack} style={{ position: "relative" }}>
      <NavigationMenuPrimitive.List
        data-slot="navigation-menu-list"
        data-orientation={orientation}
        className={cn("group flex flex-1 list-none items-center justify-center gap-1", className)}
        render={renderPart("ul", { asChild, children })}
        {...props}
      >
        {asChild ? undefined : children}
      </NavigationMenuPrimitive.List>
    </div>
  );
}

function NavigationMenuItem({
  className,
  asChild,
  children,
  ...props
}: Omit<React.ComponentProps<"li">, "value"> & { value?: string; asChild?: boolean }) {
  return (
    <NavigationMenuPrimitive.Item
      data-slot="navigation-menu-item"
      className={cn("relative", className)}
      render={renderPart("li", { asChild, children })}
      {...props}
    >
      {asChild ? undefined : children}
    </NavigationMenuPrimitive.Item>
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
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      nativeButton={
        !asChild || !React.isValidElement(children) || typeof children.type !== "string" || children.type === "button"
      }
      className={cn(navigationMenuTriggerStyle(), "group", className)}
      render={renderPart("button", { asChild, children }, openState)}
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
    </NavigationMenuPrimitive.Trigger>
  );
}

type Direction = "left" | "right" | "up" | "down" | null;

/** Radix's `data-motion`: where the content comes from when it opens, or goes when another item takes over. */
function motion(open: boolean, direction: Direction) {
  if (!direction) return undefined;
  const forward = direction === "right" || direction === "down";
  if (open) return forward ? "from-end" : "from-start";
  return forward ? "to-start" : "to-end";
}

function NavigationMenuContent({
  className,
  asChild,
  children,
  forceMount,
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean; forceMount?: true }) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      keepMounted={forceMount}
      className={cn(
        "top-0 left-0 w-full p-1 [animation-duration:var(--nerve-trail)] ease-enter data-[motion=from-end]:slide-in-from-right-12 data-[motion=from-start]:slide-in-from-left-12 data-[motion=to-end]:slide-out-to-right-12 data-[motion=to-start]:slide-out-to-left-12 data-[motion^=from-]:animate-in data-[motion^=from-]:fade-in data-[motion^=to-]:animate-out data-[motion^=to-]:fade-out md:absolute md:w-auto motion-reduced:animate-none!",
        "group-data-[viewport=false]/navigation-menu:top-full group-data-[viewport=false]/navigation-menu:mt-(--navigation-menu-gap,0.375rem) group-data-[viewport=false]/navigation-menu:overflow-hidden group-data-[viewport=false]/navigation-menu:rounded-(--overlay-radius) group-data-[viewport=false]/navigation-menu:border group-data-[viewport=false]/navigation-menu:bg-popover group-data-[viewport=false]/navigation-menu:text-popover-foreground group-data-[viewport=false]/navigation-menu:shadow-(--overlay-shadow) group-data-[viewport=false]/navigation-menu:surface-overlay group-data-[viewport=false]/navigation-menu:duration-200 group-data-[viewport=false]/navigation-menu:data-[state=closed]:animate-out group-data-[viewport=false]/navigation-menu:data-[state=closed]:fade-out-0 group-data-[viewport=false]/navigation-menu:data-[state=closed]:zoom-out-97 group-data-[viewport=false]/navigation-menu:data-[state=open]:animate-in group-data-[viewport=false]/navigation-menu:data-[state=open]:fade-in-0 group-data-[viewport=false]/navigation-menu:data-[state=open]:zoom-in-97",
        className,
      )}
      render={renderPart("div", { asChild, children }, (state: { open: boolean; activationDirection: Direction }) => ({
        ...openState(state),
        "data-motion": motion(state.open, state.activationDirection),
      }))}
      {...props}
    >
      {asChild ? undefined : children}
    </NavigationMenuPrimitive.Content>
  );
}

/**
 * The open content's size, as Radix gives its viewport: the content is positioned
 * absolutely, so Base UI's own `--popup-width/height` (the popup's natural size) stay empty.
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
}: React.ComponentProps<"div"> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const [container, setContainer] = React.useState<HTMLDivElement | null>(null);
  const [popup, setPopup] = React.useState<HTMLElement | null>(null);
  const size = useOpenContentSize(popup);
  return (
    <div ref={setContainer} className={cn("absolute top-full left-0 isolate z-50 flex justify-center")}>
      <NavigationMenuPrimitive.Portal container={container}>
        <NavigationMenuPrimitive.Positioner
          side="bottom"
          align="start"
          anchor={container}
          collisionAvoidance={{ side: "none", align: "none" }}
        >
          <NavigationMenuPrimitive.Popup
            ref={setPopup}
            data-slot="navigation-menu-viewport"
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
            render={renderPart("div", {}, openState)}
            {...(props as React.ComponentProps<"nav">)}
          >
            <NavigationMenuPrimitive.Viewport className="relative size-full" />
          </NavigationMenuPrimitive.Popup>
        </NavigationMenuPrimitive.Positioner>
      </NavigationMenuPrimitive.Portal>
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
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      active={active}
      closeOnClick
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-col gap-0.5 rounded-[max(0px,calc(var(--overlay-radius)-4px))] px-2.5 py-2 text-sm transition-colors duration-fast outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground data-active:bg-accent data-active:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      onClick={(event: React.MouseEvent<HTMLAnchorElement> & { preventBaseUIHandler?: () => void }) => {
        onClick?.(event);
        if (!onSelect) return;
        const select = new CustomEvent("navigationMenu.linkSelect", { bubbles: true, cancelable: true });
        onSelect(select);
        if (select.defaultPrevented) event.preventBaseUIHandler?.();
      }}
      render={renderPart("a", { asChild, children })}
      {...props}
    >
      {asChild ? undefined : children}
    </NavigationMenuPrimitive.Link>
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
