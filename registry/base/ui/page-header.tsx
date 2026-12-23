/**
 * PageHeader — a complete, structured page top header with breadcrumb, eyebrow,
 * display title, description, right-aligned actions, metadata strip, and bottom
 * tab bar framed by a crisp hairline divider.
 *
 * Parts: PageHeader (`bordered`, `padded`, `sticky`), PageHeaderBreadcrumb,
 * PageHeaderHeading, PageHeaderEyebrow (`asChild`), PageHeaderTitle (`asChild`),
 * PageHeaderDescription, PageHeaderActions, PageHeaderMeta, PageHeaderTabs.
 */

import type * as React from "react";
import { Slot } from "@/registry/core/lib/slot";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface PageHeaderProps extends React.ComponentProps<"header"> {
  /** Crisp hairline bottom divider. */
  bordered?: boolean;
  /** Standard page-header inner padding. */
  padded?: boolean;
  /** Pin the header to the top of its scroll container. */
  sticky?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function PageHeader({ bordered = true, padded = true, sticky = false, effect, className, ...props }: PageHeaderProps) {
  return (
    <header
      data-slot="page-header"
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "animate-enter flex w-full flex-col gap-3 bg-surface-raised/60 surface-raised",
        bordered && "border-b border-line",
        padded && "px-4 pt-5 pb-4 sm:px-6 has-[[data-slot=page-header-tabs]]:pb-0",
        sticky && "sticky top-0 z-30",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

function PageHeaderBreadcrumb({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-header-breadcrumb"
      className={cn("flex items-center text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

/** Responsive main row: title/copy on the left, actions stacked below on mobile and right-aligned on sm+. */
function PageHeaderHeading({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-header-heading"
      className={cn("flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6", className)}
      {...props}
    />
  );
}

function PageHeaderEyebrow({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<"p"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "p";
  return (
    <Comp
      data-slot="page-header-eyebrow"
      className={cn("text-xs font-medium text-muted-foreground", className)}
      {...props}
    />
  );
}

function PageHeaderTitle({ asChild = false, className, ...props }: React.ComponentProps<"h1"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "h1";
  return (
    <Comp
      data-slot="page-header-title"
      className={cn(
        "type-display m-0 text-xl leading-tight font-heading text-balance text-foreground sm:text-2xl",
        className,
      )}
      {...props}
    />
  );
}

function PageHeaderDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="page-header-description"
      className={cn("m-0 max-w-2xl text-sm text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

function PageHeaderActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-header-actions"
      className={cn("flex shrink-0 flex-wrap items-center gap-2 sm:pt-0.5", className)}
      {...props}
    />
  );
}

function PageHeaderMeta({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-header-meta"
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground [&_svg]:size-3.5",
        className,
      )}
      {...props}
    />
  );
}

function PageHeaderTabs({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-header-tabs"
      className={cn(
        // Pulled out by the pad of a tab (the words line up with the title) and down onto the hairline.
        "-mx-3 -mb-px flex items-center",
        className,
      )}
      {...props}
    />
  );
}

export {
  PageHeader,
  PageHeaderActions,
  PageHeaderBreadcrumb,
  PageHeaderDescription,
  PageHeaderEyebrow,
  PageHeaderHeading,
  PageHeaderMeta,
  PageHeaderTabs,
  PageHeaderTitle,
};
