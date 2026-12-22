/**
 * NativeSelect — the browser's own select, styled like a field.
 * Props: `size` (sm | default | lg). Parts: NativeSelect, NativeSelectOption, NativeSelectOptGroup.
 */
import type * as React from "react";

import { type FieldSize, fieldControl, fieldHeight } from "@/registry/base/lib/field-styles";
import { ChevronDownIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function NativeSelect({
  className,
  size = "default",
  effect,
  ...props
}: Omit<React.ComponentProps<"select">, "size"> & {
  size?: FieldSize;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <div
      className="group/native-select relative w-fit max-w-full min-w-0 has-[select.w-full]:w-full"
      data-slot="native-select-wrapper"
    >
      <select
        data-slot="native-select"
        data-size={size}
        data-field=""
        {...effectProps(effect)}
        className={cn(
          "peer max-w-full min-w-full cursor-pointer appearance-none truncate py-0 pr-9 pl-3",
          fieldControl,
          fieldHeight[size],
          effectClass(effect),
          className,
        )}
        {...props}
      />
      <ChevronDownIcon
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground select-none peer-disabled:opacity-50"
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
