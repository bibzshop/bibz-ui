"use client";

import type { ComponentProps, ReactNode } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
/**
 * Task — a delegated task (a sub-agent, a job) as a collapsible card: icon, title,
 * state, then what it did. Parts: `Task`, `TaskTrigger` (`icon`, `title`,
 * `subtitle`, `meta`, `actions`), `TaskContent`, `TaskItem`. `Task` takes `effect` (inherits the
 * global effect); the icon sits in a tinted chip (`chart-5`, a delegated run).
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */
import { ChevronRight } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export function Task({
  className,
  effect,
  ...props
}: ComponentProps<typeof Collapsible> & {
  /** Surface material; inherits the global effect. */
  effect?: EffectProp;
}) {
  const fx = useActiveEffect(effect);
  return (
    <Collapsible
      data-slot="task"
      {...effectProps(effect)}
      className={cn(
        "flex min-w-0 flex-col rounded-(--card-radius) border border-transparent bg-surface-raised surface-raised shadow-[0_0_0_1px_var(--color-line)] transition-shadow duration-fast ease-standard hover:shadow-[0_0_0_1px_var(--color-line-strong)]",
        effectClass(fx),
        className,
      )}
      {...props}
    />
  );
}

export function TaskTrigger(props: {
  icon: ReactNode;
  title: string;
  subtitle?: string | undefined;
  /** Right of the title, inside the trigger: the state. */
  meta?: ReactNode;
  /** Buttons on the right, outside the trigger (no button inside a button). */
  actions?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 pr-2.5">
      <CollapsibleTrigger
        disabled={props.disabled === true}
        data-slot="task-trigger"
        className={cn(
          "group/task flex min-h-8 min-w-0 flex-1 pointer-coarse:min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm text-muted-foreground outline-none",
          "transition-colors duration-fast ease-standard enabled:hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          props.className,
        )}
      >
        <span
          aria-hidden
          className="flex size-7 shrink-0 items-center justify-center rounded-md bg-chart-5/14 text-chart-5 [&_svg]:size-4"
        >
          {props.icon}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium text-foreground">{props.title}</span>
          {props.subtitle !== undefined && (
            <span className="line-clamp-2 break-words text-[11px] text-muted-foreground">{props.subtitle}</span>
          )}
        </span>
        {props.meta}
        {props.disabled !== true && (
          <ChevronRight
            aria-hidden
            className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-fast ease-standard group-data-[state=open]/task:rotate-90"
          />
        )}
      </CollapsibleTrigger>
      {props.actions}
    </div>
  );
}

export function TaskContent({ className, children, ...props }: ComponentProps<typeof CollapsibleContent>) {
  return (
    <CollapsibleContent
      data-slot="task-content"
      className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down"
      {...props}
    >
      <div
        className={cn(
          "flex flex-col gap-1.5 border-t border-line px-2.5 py-2 [&_[data-slot=task-item]]:animate-enter [&_[data-slot=task-item]:nth-child(2)]:[--stagger:1] [&_[data-slot=task-item]:nth-child(3)]:[--stagger:2] [&_[data-slot=task-item]:nth-child(4)]:[--stagger:3] [&_[data-slot=task-item]:nth-child(n+5)]:[--stagger:4]",
          className,
        )}
      >
        {children}
      </div>
    </CollapsibleContent>
  );
}

export function TaskItem({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="task-item"
      className={cn(
        "relative min-w-0 break-words pl-3 text-xs text-muted-foreground before:absolute before:top-[0.45rem] before:left-0 before:size-1 before:rounded-full before:bg-chart-5/70",
        className,
      )}
      {...props}
    />
  );
}
