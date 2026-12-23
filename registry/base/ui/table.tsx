"use client";

/**
 * Table — a styled HTML table.
 * Props on Table: `density` (compact | default | comfortable), `containerClassName`; on TableHeader: `sticky`;
 * on TableHead and TableCell: `numeric`. The container takes the focus only while it scrolls.
 * Parts: Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption.
 */
import type * as React from "react";

import { useScrollFocus } from "@/registry/base/lib/scroll-focus";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Table({
  className,
  containerClassName,
  density = "default",
  effect,
  ...props
}: React.ComponentProps<"table"> & {
  /** Material surface effect modifier applied to the table container. */
  effect?: EffectProp;
  /** Classes for the scroll container (set a `max-h-*` to make a sticky header scroll). */
  containerClassName?: string;
  /** Row height: 32, 40 or 52 px for a one-line row. */
  density?: "compact" | "default" | "comfortable";
}) {
  const container = useScrollFocus<HTMLDivElement>();
  return (
    <div
      ref={container}
      data-slot="table-container"
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "relative w-full overflow-auto rounded-[inherit] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
        effectClass(effect),
        containerClassName,
      )}
    >
      <table
        data-slot="table"
        data-density={density}
        className={cn("group/table w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  );
}

function TableHeader({
  className,
  sticky = false,
  ...props
}: React.ComponentProps<"thead"> & {
  /** Pins the header to the top of the scroll container. */
  sticky?: boolean;
}) {
  return (
    <thead
      data-slot="table-header"
      className={cn(
        sticky
          ? // Collapsed borders scroll away with the rows, so the line is a shadow.
            "sticky top-0 z-10 bg-background shadow-[inset_0_-1px_0_var(--color-line)] in-data-[slot=card]:bg-card [&_tr]:border-b-0"
          : "[&_tr]:border-b [&_tr]:border-line",
        className,
      )}
      {...props}
    />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn("[&_tr:last-child]:border-b-0", className)} {...props} />;
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t border-line bg-surface-sunken surface-sunken font-medium [&>tr]:last:border-b-0",
        className,
      )}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b border-line-subtle transition-colors duration-fast hover:bg-accent/60 has-aria-expanded:bg-accent/60 data-[state=selected]:bg-selected data-[state=selected]:text-selected-foreground",
        className,
      )}
      {...props}
    />
  );
}

function TableHead({
  className,
  numeric = false,
  ...props
}: React.ComponentProps<"th"> & {
  /** Right-aligns the column and sets tabular figures. */
  numeric?: boolean;
}) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-3 text-left align-middle text-xs font-medium whitespace-nowrap first:pl-4 last:pr-4 group-data-[density=compact]/table:h-8 text-muted-foreground [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        numeric && "text-right tabular-nums",
        className,
      )}
      {...props}
    />
  );
}

function TableCell({
  className,
  numeric = false,
  ...props
}: React.ComponentProps<"td"> & {
  /** Right-aligns the column and sets tabular figures. */
  numeric?: boolean;
}) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "px-3 py-2.5 align-middle whitespace-nowrap first:pl-4 last:pr-4 group-data-[density=compact]/table:py-1.5 group-data-[density=comfortable]/table:py-4 [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        numeric && "text-right tabular-nums",
        className,
      )}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return (
    <caption data-slot="table-caption" className={cn("mt-4 text-sm text-muted-foreground", className)} {...props} />
  );
}

export { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow };
