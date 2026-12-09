"use client";

/**
 * Plan — a proposed plan as a collapsible card: icon, title, description, an action
 * slot (status badge, "view" button), then the content. Parts: `Plan`, `PlanHeader`
 * (`icon`, `title`, `description`, `action`, `toggleLabel`), `PlanContent`.
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */
import { ChevronsUpDown } from "@/registry/core/lib/icons";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/registry/core/lib/utils";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";

export function Plan({ className, ...props }: ComponentProps<typeof Collapsible>) {
  return (
    <Collapsible
      data-slot="plan"
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-(--card-radius) bg-surface-raised shadow-[0_0_0_1px_var(--color-line)]",
        className,
      )}
      {...props}
    />
  );
}

export function PlanHeader(props: {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  /** On the right: a status badge, a "view" button. */
  action?: ReactNode;
  toggleLabel?: string;
  className?: string;
}) {
  return (
    <div data-slot="plan-header" className={cn("flex items-center gap-2 px-3 py-2", props.className)}>
      <span className="flex shrink-0 text-primary">{props.icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium text-foreground">{props.title}</span>
        {props.description !== undefined && (
          <span className="truncate text-[11px] text-muted-foreground">{props.description}</span>
        )}
      </span>
      {props.action}
      <CollapsibleTrigger
        aria-label={props.toggleLabel ?? "Toggle plan"}
        title={props.toggleLabel ?? "Toggle plan"}
        className="flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors duration-fast ease-standard hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ChevronsUpDown aria-hidden className="size-3.5" />
      </CollapsibleTrigger>
    </div>
  );
}

export function PlanContent({ className, children, ...props }: ComponentProps<typeof CollapsibleContent>) {
  return (
    <CollapsibleContent
      data-slot="plan-content"
      className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down"
      {...props}
    >
      <div
        className={cn(
          "border-t border-line px-3 py-2.5 [&_li]:animate-enter [&_li:nth-child(2)]:[--stagger:1] [&_li:nth-child(3)]:[--stagger:2] [&_li:nth-child(4)]:[--stagger:3] [&_li:nth-child(n+5)]:[--stagger:4]",
          className,
        )}
      >
        {children}
      </div>
    </CollapsibleContent>
  );
}
