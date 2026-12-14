/**
 * NativeSelect — the browser's own select, styled like a field.
 * Props: `size` (default | sm). Parts: NativeSelect, NativeSelectOption, NativeSelectOptGroup.
 */
import type * as React from "react";

import { ChevronDownIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function NativeSelect({
  className,
  size = "default",
  effect,
  ...props
}: Omit<React.ComponentProps<"select">, "size"> & {
  size?: "sm" | "default";
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <div
      className="group/native-select relative w-fit has-[select.w-full]:w-full has-[select:disabled]:opacity-50"
      data-slot="native-select-wrapper"
    >
      <select
        data-slot="native-select"
        data-size={size}
        {...effectProps(effect)}
        className={cn(
          "h-9 w-full min-w-0 cursor-pointer appearance-none rounded-(--field-radius) border border-input bg-field px-3 py-2 pr-9 text-sm shadow-(--field-shadow) transition-[border-color,color,box-shadow,background-color] duration-fast ease-standard outline-none hover:border-line-strong selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed data-[size=sm]:h-8 data-[size=sm]:py-1",
          "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
          effectClass(effect),
          className,
        )}
        {...props}
      />
      <ChevronDownIcon
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground opacity-50 select-none"
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  );
}

function NativeSelectOption({ className, ...props }: React.ComponentProps<"option">) {
  return (
    <option data-slot="native-select-option" className={cn("bg-[Canvas] text-[CanvasText]", className)} {...props} />
  );
}

function NativeSelectOptGroup({ className, ...props }: React.ComponentProps<"optgroup">) {
  return (
    <optgroup
      data-slot="native-select-optgroup"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  );
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption };
