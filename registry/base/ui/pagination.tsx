/**
 * Pagination — page links with previous and next.
 * Parts: Pagination, PaginationContent, PaginationItem, PaginationLink (`isActive`), PaginationPrevious, PaginationNext, PaginationEllipsis.
 * The current page is one mark that travels from number to number, with the style's nerves.
 */
import type * as React from "react";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { type Button, buttonVariants } from "@/registry/base/ui/button";
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Pagination({
  className,
  effect,
  children,
  ...props
}: React.ComponentProps<"nav"> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <nav
      aria-label="pagination"
      data-slot="pagination"
      {...effectProps(effect)}
      className={cn("group/pagination relative mx-auto flex w-full justify-center", effectClass(effect), className)}
      {...props}
    >
      <SelectionMark
        data-slot="pagination-indicator"
        active='[data-slot="pagination-link"][data-active="true"]'
        follow={false}
        className="rounded-(--button-radius) border border-input bg-control-outline shadow-(--button-shadow)"
      />
      {children}
    </nav>
  );
}

function PaginationContent({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="pagination-content" className={cn("flex flex-row items-center gap-1", className)} {...props} />;
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

type PaginationLinkProps = {
  isActive?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
} & Pick<React.ComponentProps<typeof Button>, "size"> &
  React.ComponentProps<"a">;

function PaginationLink({ className, isActive, size = "icon", effect, ...props }: PaginationLinkProps) {
  return (
    <a
      aria-current={isActive ? "page" : undefined}
      data-slot="pagination-link"
      data-active={isActive}
      {...effectProps(effect)}
      className={cn(
        buttonVariants({
          variant: isActive ? "outline" : "ghost",
          size,
        }),
        "relative tabular-nums aria-disabled:pointer-events-none aria-disabled:opacity-50",
        isActive
          ? // The mark carries the look once it is placed.
            "group-data-indicator/pagination:border-transparent group-data-indicator/pagination:bg-transparent! group-data-indicator/pagination:shadow-none"
          : "text-muted-foreground",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

function PaginationPrevious({ className, ...props }: React.ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink
      aria-label="Go to previous page"
      size="default"
      className={cn("gap-1 px-2.5 has-[>svg]:pr-3 has-[>svg]:pl-2 max-sm:has-[>svg]:px-2.5", className)}
      {...props}
    >
      <ChevronLeftIcon data-nudge="left" />
      <span className="hidden sm:block">Previous</span>
    </PaginationLink>
  );
}

function PaginationNext({ className, ...props }: React.ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink
      aria-label="Go to next page"
      size="default"
      className={cn("gap-1 px-2.5 has-[>svg]:pr-2 has-[>svg]:pl-3 max-sm:has-[>svg]:px-2.5", className)}
      {...props}
    >
      <span className="hidden sm:block">Next</span>
      <ChevronRightIcon data-nudge="right" />
    </PaginationLink>
  );
}

function PaginationEllipsis({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn("flex size-9 items-center justify-center text-subtle-foreground", className)}
      {...props}
    >
      <MoreHorizontalIcon className="size-4" />
      <span className="sr-only">More pages</span>
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
};
