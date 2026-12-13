"use client";

/**
 * Tabs — switch between panels with visual variants, sizes, and material effects.
 * Parts: Tabs, TabsList (`variant` default | line | underline | pills | ghost, `size` sm | md | lg, `effect`),
 * TabsTrigger (`effect`), TabsContent.
 *
 * UI SDK twin of `tabs.tsx` (docs/primitives.md): same parts, props, slots and classes.
 * Radix's `data-state="active" | "inactive"`, `activationMode` and the list's `loop` are kept.
 */
import { TabsList as TabsListPrimitive, TabsPanel, Tabs as TabsPrimitive, TabsTab } from "@ui-sdk/react/tabs";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** UI SDK reads `loop` on the root; Radix takes it on the list, which hands it up. */
const LoopContext = React.createContext<(loop: boolean) => void>(() => {});

function Tabs({
  className,
  orientation = "horizontal",
  activationMode = "automatic",
  asChild,
  children,
  value,
  defaultValue,
  onValueChange,
  "data-slot": slot = "tabs",
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue"> & {
  "data-slot"?: string;
  asChild?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: "horizontal" | "vertical";
  activationMode?: "automatic" | "manual";
}) {
  const [loop, setLoop] = React.useState(true);
  return (
    <LoopContext.Provider value={setLoop}>
      <TabsPrimitive
        data-orientation={orientation}
        orientation={orientation}
        activation={activationMode}
        loop={loop}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => {
          if (next !== null) onValueChange?.(next);
        }}
        className={cn("group/tabs flex gap-2 data-[orientation=horizontal]:flex-col", className)}
        render={renderPart("div", { asChild, children }, () => ({ "data-slot": slot }))}
        {...props}
      >
        {asChild ? undefined : children}
      </TabsPrimitive>
    </LoopContext.Provider>
  );
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground transition-[background-color,border-color,box-shadow] duration-base ease-standard group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none data-[variant=underline]:rounded-none",
  {
    variants: {
      variant: {
        default: "bg-muted",
        line: "gap-1 bg-transparent",
        underline: "gap-1 border-b border-line bg-transparent p-0",
        pills: "gap-1 bg-transparent p-0",
        ghost: "gap-1 bg-transparent p-0",
      },
      size: {
        sm: "group-data-[orientation=horizontal]/tabs:h-8",
        md: "group-data-[orientation=horizontal]/tabs:h-9",
        lg: "group-data-[orientation=horizontal]/tabs:h-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  },
);

export interface TabsListProps extends React.ComponentProps<"div">, VariantProps<typeof tabsListVariants> {
  "data-slot"?: string;
  asChild?: boolean;
  /** Arrow keys wrap from the last tab to the first. */
  loop?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function TabsList({
  className,
  variant = "default",
  size = "md",
  effect,
  asChild,
  children,
  loop = true,
  "data-slot": slot = "tabs-list",
  ...props
}: TabsListProps) {
  const setLoop = React.useContext(LoopContext);
  React.useLayoutEffect(() => setLoop(loop), [setLoop, loop]);
  return (
    <TabsListPrimitive
      data-variant={variant}
      data-size={size}
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(tabsListVariants({ variant, size }), effectClass(effect), className)}
      render={renderPart("div", { asChild, children }, () => ({ "data-slot": slot }))}
      {...props}
    >
      {asChild ? undefined : children}
    </TabsListPrimitive>
  );
}

export interface TabsTriggerProps extends React.ComponentProps<"button"> {
  "data-slot"?: string;
  value: string;
  asChild?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function TabsTrigger({
  className,
  effect,
  asChild,
  children,
  "data-slot": slot = "tabs-trigger",
  ...props
}: TabsTriggerProps) {
  return (
    <TabsTab
      {...effectProps(effect)}
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-transparent px-2.5 py-1 text-sm font-medium whitespace-nowrap text-foreground/60 transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        // Size propagation from TabsList
        "group-data-[size=sm]/tabs-list:px-2 group-data-[size=sm]/tabs-list:py-0.5 group-data-[size=sm]/tabs-list:text-xs group-data-[size=sm]/tabs-list:[&_svg:not([class*='size-'])]:size-3.5",
        "group-data-[size=lg]/tabs-list:px-3.5 group-data-[size=lg]/tabs-list:py-1.5 group-data-[size=lg]/tabs-list:text-sm",
        // Default variant active thumb
        "group-data-[variant=default]/tabs-list:data-[state=active]:bg-thumb group-data-[variant=default]/tabs-list:data-[state=active]:text-foreground group-data-[variant=default]/tabs-list:data-[state=active]:shadow-selected dark:group-data-[variant=default]/tabs-list:data-[state=active]:border-input",
        // Line & underline variants
        "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:text-foreground group-data-[variant=line]/tabs-list:data-[state=active]:shadow-none",
        "group-data-[variant=underline]/tabs-list:rounded-none group-data-[variant=underline]/tabs-list:border-0 group-data-[variant=underline]/tabs-list:bg-transparent group-data-[variant=underline]/tabs-list:px-3 group-data-[variant=underline]/tabs-list:data-[state=active]:bg-transparent group-data-[variant=underline]/tabs-list:data-[state=active]:text-foreground group-data-[variant=underline]/tabs-list:data-[state=active]:shadow-none",
        "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity after:duration-fast after:ease-standard group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100",
        "group-data-[variant=underline]/tabs-list:after:bottom-[-1px] group-data-[variant=underline]/tabs-list:after:bg-primary group-data-[variant=underline]/tabs-list:data-[state=active]:after:opacity-100",
        // Pills variant
        "group-data-[variant=pills]/tabs-list:rounded-pill group-data-[variant=pills]/tabs-list:px-3 group-data-[variant=pills]/tabs-list:hover:bg-muted group-data-[variant=pills]/tabs-list:data-[state=active]:bg-primary group-data-[variant=pills]/tabs-list:data-[state=active]:text-primary-foreground group-data-[variant=pills]/tabs-list:data-[state=active]:shadow-(--button-shadow)",
        // Ghost variant
        "group-data-[variant=ghost]/tabs-list:hover:bg-accent/70 group-data-[variant=ghost]/tabs-list:data-[state=active]:bg-accent group-data-[variant=ghost]/tabs-list:data-[state=active]:text-accent-foreground group-data-[variant=ghost]/tabs-list:data-[state=active]:shadow-none",
        // A disabled tab stays focusable here (no native `disabled`): the same look from `data-disabled`.
        "data-disabled:pointer-events-none data-disabled:opacity-50",
        effectClass(effect),
        className,
      )}
      render={renderPart("button", { asChild, children }, (state: { selected: boolean }) => ({
        "data-state": state.selected ? "active" : "inactive",
        "data-slot": slot,
      }))}
      {...props}
    >
      {asChild ? undefined : children}
    </TabsTab>
  );
}

function TabsContent({
  className,
  asChild,
  children,
  forceMount,
  "data-slot": slot = "tabs-content",
  ...props
}: React.ComponentProps<"div"> & { value: string; asChild?: boolean; forceMount?: true; "data-slot"?: string }) {
  return (
    <TabsPanel
      keepMounted={forceMount}
      className={cn("flex-1 outline-none", className)}
      render={renderPart("div", { asChild, children }, (state: { selected: boolean }) => ({
        "data-state": state.selected ? "active" : "inactive",
        "data-slot": slot,
      }))}
      {...props}
    >
      {asChild ? undefined : children}
    </TabsPanel>
  );
}

export { Tabs, TabsContent, TabsList, TabsTrigger, tabsListVariants };
