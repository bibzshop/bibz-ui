/**
 * NavigationMenu — site navigation with dropdown panels. One mark shows the open menu, or the current
 * page when all are closed, and travels between them.
 * Props: `viewport`. Parts: NavigationMenu, List, Item, Trigger, Content, Link, Indicator, Viewport.
 */

import { cva } from "class-variance-authority";
import { NavigationMenu as NavigationMenuPrimitive } from "radix-ui";
import type * as React from "react";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { ChevronDownIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** The open trigger; failing that, the link of the page one is on (`active`). */
const CURRENT =
  '[data-slot="navigation-menu-trigger"][data-state="open"], [data-slot="navigation-menu-list"]:not(:has([data-slot="navigation-menu-trigger"][data-state="open"])) > [data-slot="navigation-menu-item"] > [data-slot="navigation-menu-link"][data-active]';

function NavigationMenu({
  className,
  children,
  viewport = true,
  effect,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.Root> & {
  viewport?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <NavigationMenuPrimitive.Root
      data-slot="navigation-menu"
      data-viewport={viewport}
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
    </NavigationMenuPrimitive.Root>
  );
}

function NavigationMenuList({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.List>) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      className={cn("group flex flex-1 list-none items-center justify-center gap-1", className)}
      {...props}
    />
  );
}

function NavigationMenuItem({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Item>) {
  return (
    <NavigationMenuPrimitive.Item data-slot="navigation-menu-item" className={cn("relative", className)} {...props} />
  );
}

const navigationMenuTriggerStyle = cva(
  "group inline-flex h-9 w-max items-center justify-center relative rounded-(--nav-radius) px-3 py-2 text-sm font-medium text-muted-foreground transition-[color,background-color,box-shadow] duration-fast outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-active:bg-accent data-active:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground group-data-indicator/navigation-menu:data-active:bg-transparent group-data-indicator/navigation-menu:data-[state=open]:bg-transparent",
);

function NavigationMenuTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.Trigger>) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      className={cn(navigationMenuTriggerStyle(), "group", className)}
      {...props}
    >
      {children}{" "}
      <ChevronDownIcon
        className="-mr-0.5 ml-1 size-3.5 opacity-70 transition-transform duration-base ease-standard group-data-[state=open]:rotate-180 motion-reduced:transition-none"
        aria-hidden="true"
      />
    </NavigationMenuPrimitive.Trigger>
  );
}

function NavigationMenuContent({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Content>) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      className={cn(
        "top-0 left-0 w-full p-1 [animation-duration:var(--nerve-trail)] ease-enter data-[motion=from-end]:slide-in-from-right-12 data-[motion=from-start]:slide-in-from-left-12 data-[motion=to-end]:slide-out-to-right-12 data-[motion=to-start]:slide-out-to-left-12 data-[motion^=from-]:animate-in data-[motion^=from-]:fade-in data-[motion^=to-]:animate-out data-[motion^=to-]:fade-out md:absolute md:w-auto motion-reduced:animate-none!",
        "group-data-[viewport=false]/navigation-menu:top-full group-data-[viewport=false]/navigation-menu:mt-(--navigation-menu-gap,0.375rem) group-data-[viewport=false]/navigation-menu:overflow-hidden group-data-[viewport=false]/navigation-menu:rounded-(--overlay-radius) group-data-[viewport=false]/navigation-menu:border group-data-[viewport=false]/navigation-menu:bg-popover group-data-[viewport=false]/navigation-menu:text-popover-foreground group-data-[viewport=false]/navigation-menu:shadow-(--overlay-shadow) group-data-[viewport=false]/navigation-menu:surface-overlay group-data-[viewport=false]/navigation-menu:duration-200 group-data-[viewport=false]/navigation-menu:data-[state=closed]:animate-out group-data-[viewport=false]/navigation-menu:data-[state=closed]:fade-out-0 group-data-[viewport=false]/navigation-menu:data-[state=closed]:zoom-out-97 group-data-[viewport=false]/navigation-menu:data-[state=open]:animate-in group-data-[viewport=false]/navigation-menu:data-[state=open]:fade-in-0 group-data-[viewport=false]/navigation-menu:data-[state=open]:zoom-in-97",
        className,
      )}
      {...props}
    />
  );
}

function NavigationMenuViewport({
  className,
  effect,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.Viewport> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <div className={cn("absolute top-full left-0 isolate z-50 flex justify-center")}>
      <NavigationMenuPrimitive.Viewport
        data-slot="navigation-menu-viewport"
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          "relative mt-(--navigation-menu-gap,0.375rem) max-w-[calc(100vw-1rem)] origin-top h-[var(--radix-navigation-menu-viewport-height)] w-full overflow-hidden rounded-(--overlay-radius) border bg-popover text-popover-foreground shadow-(--overlay-shadow) surface-overlay transition-[width,height] duration-base ease-enter data-[state=closed]:animate-out data-[state=closed]:duration-instant data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-97 data-[state=open]:animate-in data-[state=open]:duration-fast data-[state=open]:fade-in-0 data-[state=open]:zoom-in-97 motion-reduced:animate-none! motion-reduced:transition-none md:w-[var(--radix-navigation-menu-viewport-width)]",
          effectClass(effect),
          className,
        )}
        {...props}
      />
    </div>
  );
}

function NavigationMenuLink({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Link>) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={cn(
        "flex flex-col gap-0.5 rounded-[max(0px,calc(var(--overlay-radius)-4px))] px-2.5 py-2 text-sm transition-colors duration-fast outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground data-active:bg-accent data-active:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function NavigationMenuIndicator({
  className,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.Indicator>) {
  return (
    <NavigationMenuPrimitive.Indicator
      data-slot="navigation-menu-indicator"
      className={cn(
        "top-full z-[1] flex h-1.5 items-end justify-center overflow-hidden data-[state=hidden]:animate-out data-[state=hidden]:fade-out data-[state=visible]:animate-in data-[state=visible]:fade-in",
        className,
      )}
      {...props}
    >
      <div className="relative top-[60%] h-2 w-2 rotate-45 rounded-tl-xs bg-border" />
    </NavigationMenuPrimitive.Indicator>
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
