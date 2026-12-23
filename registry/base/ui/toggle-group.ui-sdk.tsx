"use client";

/**
 * ToggleGroup — a set of toggles, single or multiple choice. Joined, a single choice is a tray
 * whose mark travels to the chosen item; a multiple choice is a row of keys.
 * Props: `type`, `variant`, `size`, `spacing`. Parts: ToggleGroup, ToggleGroupItem.
 *
 * UI SDK twin of `toggle-group.tsx` (docs/primitives.md): same parts, props and classes. Radix's
 * `type="single"` (a string value, `""` for none) or `"multiple"` (a string array) and the items'
 * `data-state="on" | "off"` are kept. UI SDK's group has no `rovingFocus` toggle (focus always roves); `dir` is read from the page.
 */
import { Toggle, ToggleGroup as ToggleGroupPrimitive } from "@ui-sdk/react/toggle";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { toggleVariants } from "@/registry/base/ui/toggle";
import { renderPart } from "@/registry/core/lib/render-part";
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

type ToggleGroupValue =
  | { type: "single"; value?: string; defaultValue?: string; onValueChange?(value: string): void }
  | { type: "multiple"; value?: string[]; defaultValue?: string[]; onValueChange?(value: string[]): void };

const asArray = (value: string | string[] | undefined) =>
  value === undefined ? undefined : Array.isArray(value) ? value : value === "" ? [] : [value];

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
  value,
  defaultValue,
  onValueChange,
  rovingFocus: _rovingFocus,
  dir: _dir,
  "data-slot": slot = "toggle-group",
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue" | "dir"> &
  ToggleGroupValue &
  VariantProps<typeof toggleVariants> & {
    disabled?: boolean;
    rovingFocus?: boolean;
    loop?: boolean;
    orientation?: "horizontal" | "vertical";
    dir?: "ltr" | "rtl";
    spacing?: number;
    effect?: EffectProp;
    "data-slot"?: string;
  }) {
  const tray = type === "single" && spacing === 0;
  return (
    <ToggleGroupPrimitive
      render={renderPart("div", {}, () => ({ "data-slot": slot }))}
      data-variant={variant}
      data-size={size}
      data-spacing={spacing}
      data-tray={tray || undefined}
      style={{ "--gap": spacing } as React.CSSProperties}
      multiple={type === "multiple"}
      value={asArray(value)}
      defaultValue={asArray(defaultValue)}
      onValueChange={(next: string[]) => {
        if (type === "multiple") (onValueChange as ((value: string[]) => void) | undefined)?.(next);
        else (onValueChange as ((value: string) => void) | undefined)?.(next[0] ?? "");
      }}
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
      {...props}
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
    </ToggleGroupPrimitive>
  );
}

function ToggleGroupItem({
  className,
  children,
  variant,
  size,
  effect: effectProp,
  asChild,
  "data-slot": slot = "toggle-group-item",
  ...props
}: Omit<React.ComponentProps<"button">, "value"> &
  VariantProps<typeof toggleVariants> & {
    value: string;
    asChild?: boolean;
    effect?: EffectProp;
    "data-slot"?: string;
  }) {
  const context = React.useContext(ToggleGroupContext);
  const effect = effectProp ?? context.effect;

  return (
    <Toggle
      data-variant={context.variant || variant}
      data-size={context.size || size}
      data-spacing={context.spacing}
      render={renderPart("button", { asChild, children }, (state: { pressed: boolean }) => ({
        "data-state": state.pressed ? "on" : "off",
        "data-slot": slot,
      }))}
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
      {asChild ? undefined : children}
    </Toggle>
  );
}

export { ToggleGroup, ToggleGroupItem };
