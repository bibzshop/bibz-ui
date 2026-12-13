"use client";

/**
 * DescriptionList — term/value pairs (`<dl>`): details of a record, settings, metadata.
 * Props on DescriptionList: `layout` (horizontal: term beside value | vertical: term above value |
 * grid: pairs in columns, `columns` 2–4), `divided` (lines between pairs), `size` (default | sm).
 * Parts: DescriptionList, DescriptionItem, DescriptionTerm, DescriptionDetails (`copyable`, `copyValue`).
 */
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@/registry/core/lib/slot";
import * as React from "react";

import { CopyButton } from "@/registry/base/ui/copy-button";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const listVariants = cva("group/dl grid text-sm", {
  variants: {
    layout: {
      horizontal: "grid-cols-1",
      vertical: "grid-cols-1",
      grid: "grid-cols-1 gap-x-6 sm:grid-cols-(--dl-columns)",
    },
    divided: {
      true: "divide-y divide-line",
      false: "gap-y-3",
    },
    size: {
      default: "",
      sm: "text-xs",
    },
  },
  compoundVariants: [
    // A grid cannot divide rows with `divide-y`: each pair carries its own top line instead.
    { layout: "grid", divided: true, className: "divide-y-0 gap-y-0 *:border-t *:border-line" },
    { layout: "grid", divided: false, className: "gap-y-4" },
  ],
  defaultVariants: { layout: "horizontal", divided: false, size: "default" },
});

function DescriptionList({
  className,
  layout = "horizontal",
  divided = false,
  size = "default",
  columns = 2,
  effect,
  style,
  ...props
}: React.ComponentProps<"dl"> &
  VariantProps<typeof listVariants> & {
    /** Columns of the `grid` layout, from the `sm` breakpoint. */
    columns?: 2 | 3 | 4;
    /** Material surface effect modifier. */
    effect?: EffectProp;
  }) {
  return (
    <dl
      data-slot="description-list"
      data-layout={layout}
      data-divided={divided || undefined}
      data-size={size}
      {...effectProps(effect)}
      className={cn(listVariants({ layout, divided, size }), effectClass(effect), className)}
      style={{ "--dl-columns": `repeat(${columns}, minmax(0, 1fr))`, ...style } as React.CSSProperties}
      {...props}
    />
  );
}

/** One term and its value(s). A `<div>` inside a `<dl>`, as HTML allows. */
function DescriptionItem({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="description-item"
      className={cn(
        "grid min-w-0 gap-1",
        "group-data-[layout=horizontal]/dl:sm:grid-cols-[minmax(8rem,1fr)_2fr] group-data-[layout=horizontal]/dl:sm:gap-4",
        "group-data-divided/dl:py-3",
        className,
      )}
      {...props}
    />
  );
}

function DescriptionTerm({ className, ...props }: React.ComponentProps<"dt">) {
  return <dt data-slot="description-term" className={cn("text-muted-foreground", className)} {...props} />;
}

function DescriptionDetails({
  className,
  copyable = false,
  copyValue,
  copyLabel = "Copy value",
  children,
  ...props
}: React.ComponentProps<"dd"> & {
  /** Add a copy button after the value. */
  copyable?: boolean;
  /** What the button copies; defaults to the value's text. */
  copyValue?: string;
  copyLabel?: string;
}) {
  const text = React.useRef<HTMLSpanElement>(null);
  return (
    <dd
      data-slot="description-details"
      className={cn(
        "min-w-0 font-medium break-words text-foreground",
        copyable && "flex items-center gap-1",
        className,
      )}
      {...props}
    >
      {copyable ? (
        <span ref={text} className="min-w-0 truncate">
          {children}
        </span>
      ) : (
        children
      )}
      {copyable ? (
        <CopyButton
          size="xs"
          label={copyLabel}
          className="-my-1 text-muted-foreground"
          value={() => copyValue ?? text.current?.textContent ?? ""}
        />
      ) : null}
    </dd>
  );
}

export { DescriptionList, DescriptionItem, DescriptionTerm, DescriptionDetails };
