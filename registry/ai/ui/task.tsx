"use client";

/**
 * Task — a delegated task (a sub-agent, a job) as one row of the run: icon, title, state, then
 * what it did on click. Parts: `Task` (`variant="card"` to box one that stands alone),
 * `TaskTrigger` (`icon`, `title`, `subtitle`, `status`, `meta`, `actions`), `TaskContent`, `TaskItem`.
 * Same row as `Reasoning`, `Tool` and `Plan` (`run.tsx`).
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */
import type { ComponentProps, ReactNode } from "react";

import { RunContent, RunRow, type RunStatus, RunStep } from "@/registry/ai/ui/run";
import { cn } from "@/registry/core/lib/utils";

export function Task(props: ComponentProps<typeof RunStep>) {
  return <RunStep data-slot="task" {...props} />;
}

export function TaskTrigger(props: {
  icon: ReactNode;
  title: string;
  subtitle?: string | undefined;
  /** Where the task stands: its mark, on the right. */
  status?: RunStatus | undefined;
  /** Right of the title: a duration, a badge. */
  meta?: ReactNode;
  /** Buttons on the right, outside the trigger (no button inside a button). */
  actions?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <RunRow
      data-slot="task-trigger"
      icon={props.icon}
      label={<span className="font-medium">{props.title}</span>}
      detail={props.subtitle}
      status={props.status}
      meta={props.meta}
      actions={props.actions}
      disabled={props.disabled}
      className={props.className}
    />
  );
}

export function TaskContent({ className, ...props }: ComponentProps<typeof RunContent>) {
  return <RunContent data-slot="task-content" className={cn("flex flex-col gap-1", className)} {...props} />;
}

export function TaskItem({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="task-item"
      className={cn(
        "relative min-w-0 break-words pl-3 leading-5 before:absolute before:top-2 before:left-0 before:size-1 before:rounded-full before:bg-line-strong",
        className,
      )}
      {...props}
    />
  );
}
