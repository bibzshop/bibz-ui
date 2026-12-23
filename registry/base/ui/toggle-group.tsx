"use client";

import type { VariantProps } from "class-variance-authority";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
/**
 * ToggleGroup — a set of toggles, single or multiple choice. Joined, a single choice is a tray
 * whose mark travels to the chosen item; a multiple choice is a row of keys.
 * Props: `type`, `variant`, `size`, `spacing`. Parts: ToggleGroup, ToggleGroupItem.
 */
import * as React from "react";

import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { toggleVariants } from "@/registry/base/ui/toggle";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & {
    spacing?: number;
    effect?: EffectProp;
    /** Joined and single: the items sit in a tray, under one mark. */
    tray?: boolean;
  }
>({
  size: "default",
  variant: "default",
  spacing: 0,
});

/** The same heights as a field or a button: the tray holds its items inside. */
const TRAY_HEIGHT = { sm: "h-8", default: "h-9", lg: "h-10" } as const;

function ToggleGroup({
  className,
  variant,
  size,
  spacing = 0,
  effect,
  children,
  type,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root> &
  VariantProps<typeof toggleVariants> & {
    spacing?: number;
    effect?: EffectProp;
  }) {
  const tray = type === "single" && spacing === 0;
  return (
    <ToggleGroupPrimitive.Root
      // Radix types the value from `type`: the pair stays together.
      {...({ ...props, type } as React.ComponentProps<typeof ToggleGroupPrimitive.Root>)}
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      data-spacing={spacing}
      data-tray={tray || undefined}
      style={{ "--gap": spacing } as React.CSSProperties}
      {...effectProps(effect)}
      className={cn(
        "group/toggle-group relative flex w-fit data-[spacing=0]:[--motion-press-scale:1]",
        tray
          ? [
              "items-stretch border",
              // Outline is the frame of a button; the default is the tray of the style.
              variant === "outline"
                ? "gap-0.5 rounded-(--button-radius) border-input bg-control-outline p-0.5 shadow-(--button-shadow)"
                : "gap-(--tray-gap) rounded-(--tray-radius) border-(--tray-line) bg-(--tray-fill) p-[max(0px,calc(var(--tray-pad)-1px))] shadow-(--tray-shadow)",
              TRAY_HEIGHT[size ?? "default"],
            ]
          : "items-center gap-[--spacing(var(--gap))] rounded-(--button-radius) data-[spacing=0]:data-[variant=outline]:shadow-(--button-shadow)",
        effectClass(effect),
        className,
      )}
    >
      {tray ? (
        <SelectionMark
          data-slot="toggle-group-indicator"
          active='[data-state="on"]'
          // The neighbour of a pressed item gives way in some styles: the mark is not a neighbour.
          className={cn(
            "transform-none!",
            variant === "outline"
              ? "rounded-[max(0px,calc(var(--button-radius)-3px))] bg-selected"
              : "rounded-(--mark-radius) border border-(--mark-line) bg-(--mark-fill) bg-[image:var(--mark-sheen)] shadow-(--mark-shadow)",
          )}
        />
      ) : null}
      <ToggleGroupContext.Provider value={{ variant, size, spacing, effect, tray }}>
        {children}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  );
}

function ToggleGroupItem({
  className,
  children,
  variant,
  size,
  effect: effectProp,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item> &
  VariantProps<typeof toggleVariants> & {
    effect?: EffectProp;
  }) {
  const context = React.useContext(ToggleGroupContext);
  const effect = effectProp ?? context.effect;

  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      data-variant={context.variant || variant}
      data-size={context.size || size}
      data-spacing={context.spacing}
      {...effectProps(effect)}
      className={cn(
        toggleVariants({
          variant: context.tray ? "default" : context.variant || variant,
          size: context.size || size,
        }),
        "w-auto min-w-0 shrink-0 px-3 focus:z-10 focus-visible:z-10",
        context.tray
          ? [
              "z-10 h-auto leading-none hover:bg-transparent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-[state=on]:bg-transparent!",
              // Until the mark is placed (server render), the chosen item wears its look.
              (context.variant || variant) === "outline"
                ? "rounded-[max(0px,calc(var(--button-radius)-3px))] data-[state=on]:text-selected-foreground! not-group-data-indicator/toggle-group:data-[state=on]:bg-selected!"
                : "rounded-(--mark-radius) data-[state=on]:text-(--mark-text)! not-group-data-indicator/toggle-group:data-[state=on]:bg-(--mark-fill)! not-group-data-indicator/toggle-group:data-[state=on]:shadow-(--mark-shadow)",
            ]
          : "data-[spacing=0]:rounded-none data-[spacing=0]:shadow-none data-[spacing=0]:first:rounded-l-(--button-radius) data-[spacing=0]:last:rounded-r-(--button-radius) data-[spacing=0]:data-[variant=outline]:border-l-0 data-[spacing=0]:data-[variant=outline]:first:border-l",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  );
}

export { ToggleGroup, ToggleGroupItem };
