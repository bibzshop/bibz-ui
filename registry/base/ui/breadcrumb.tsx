/**
 * Breadcrumb — the path to the current page.
 * Parts: Breadcrumb, List, Item, Link (`asChild`), Page, Separator, Ellipsis.
 */
import type * as React from "react";
import { ChevronRight, MoreHorizontal } from "@/registry/core/lib/icons";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Breadcrumb({
  className,
  effect,
  ...props
}: React.ComponentProps<"nav"> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <nav
      aria-label="breadcrumb"
      data-slot="breadcrumb"
      {...effectProps(effect)}
      className={cn(effectClass(effect), className)}
      {...props}
    />
  );
}

function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        "flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm break-words text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li data-slot="breadcrumb-item" className={cn("inline-flex min-w-0 items-center gap-1.5", className)} {...props} />
  );
}

function BreadcrumbLink({
  asChild,
  className,
  ...props
}: React.ComponentProps<"a"> & {
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot : "a";

  return (
    <Comp
      data-slot="breadcrumb-link"
      className={cn(
        // The pad is taken back by the margin: a target and a hover plate without spreading the path.
        "-mx-1 inline-flex min-w-0 items-center gap-1.5 rounded-sm px-1 py-0.5 transition-colors duration-fast outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 [&>svg]:size-4 [&>svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: the current page is a disabled link, as in upstream shadcn
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn(
        "min-w-0 truncate font-medium text-foreground [&>svg]:mr-1.5 [&>svg]:inline-block [&>svg]:size-4 [&>svg]:align-[-0.1875em]",
        className,
      )}
      {...props}
    />
  );
}

function BreadcrumbSeparator({ children, className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn("text-subtle-foreground select-none [&>svg]:size-3.5", className)}
      {...props}
    >
      {children ?? <ChevronRight />}
    </li>
  );
}

function BreadcrumbEllipsis({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={cn("flex size-6 items-center justify-center", className)}
      {...props}
    >
      <MoreHorizontal className="size-4" />
      <span className="sr-only">More</span>
    </span>
  );
}

export {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
};
