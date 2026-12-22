"use client";

/**
 * ToggleGroup — a set of toggles, single or multiple choice.
 * Props: `type`, `variant`, `size`, `spacing`. Parts: ToggleGroup, ToggleGroupItem.
 *
 * UI SDK twin of `toggle-group.tsx` (docs/primitives.md): same parts, props and classes. Radix's
 * `type="single"` (a string value, `""` for none) or `"multiple"` (a string array) and the items'
 * `data-state="on" | "off"` are kept. UI SDK's group has no `rovingFocus` toggle (focus always roves); `dir` is read from the page.
 */
import { Toggle, ToggleGroup as ToggleGroupPrimitive } from "@ui-sdk/react/toggle";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { toggleVariants } from "@/registry/base/ui/toggle";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & {
    spacing?: number;
    effect?: EffectProp;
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
  return (
    <ToggleGroupPrimitive
      render={renderPart("div", {}, () => ({ "data-slot": slot }))}
      data-variant={variant}
      data-size={size}
      data-spacing={spacing}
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
        "group/toggle-group flex w-fit items-center gap-[--spacing(var(--gap))] rounded-(--button-radius) data-[spacing=0]:[--motion-press-scale:1] data-[spacing=0]:data-[variant=outline]:shadow-(--button-shadow)",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      <ToggleGroupContext.Provider value={{ variant, size, spacing, effect }}>{children}</ToggleGroupContext.Provider>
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
          variant: context.variant || variant,
          size: context.size || size,
        }),
        "w-auto min-w-0 shrink-0 px-3 focus:z-10 focus-visible:z-10",
        "data-[spacing=0]:rounded-none data-[spacing=0]:shadow-none data-[spacing=0]:first:rounded-l-(--button-radius) data-[spacing=0]:last:rounded-r-(--button-radius) data-[spacing=0]:data-[variant=outline]:border-l-0 data-[spacing=0]:data-[variant=outline]:first:border-l",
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
