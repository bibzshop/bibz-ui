"use client";

/**
 * Plan — a proposed plan: icon, title, description, an action slot (status badge, "Approve"), then
 * its steps. Boxed by default, since a plan is read on its own; `variant="row"` puts it in a run.
 * Parts: `Plan`, `PlanHeader` (`icon`, `title`, `description`, `status`, `action`, `toggleLabel`; the
 * whole row toggles), `PlanContent`, `PlanSteps` and `PlanStep` (`status`: the plan checks itself off
 * as the agent works; without one, steps are numbered).
 * Same row as `Reasoning`, `Tool` and `Task` (`run.tsx`).
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */
import type { ComponentProps, ReactNode } from "react";

import { RunContent, RunRow, type RunStatus, RunStatusMark, RunStep } from "@/registry/ai/ui/run";
import { cn } from "@/registry/core/lib/utils";

export function Plan({ variant = "card", ...props }: ComponentProps<typeof RunStep>) {
  return <RunStep data-slot="plan" variant={variant} {...props} />;
}

export function PlanHeader(props: {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  status?: RunStatus | undefined;
  /** On the right: a status badge, a button. */
  action?: ReactNode;
  /** With an `action`, the toggle's name; the title by default. */
  toggleLabel?: string;
  className?: string;
}) {
  return (
    <RunRow
      data-slot="plan-header"
      aria-label={props.action ? props.toggleLabel : undefined}
      icon={props.icon}
      label={<span className="font-medium">{props.title}</span>}
      detail={props.description}
      status={props.status}
      actions={props.action}
      className={props.className}
    />
  );
}

export function PlanContent({ className, ...props }: ComponentProps<typeof RunContent>) {
  return (
    <RunContent
      data-slot="plan-content"
      className={cn("break-words text-foreground [&_li]:marker:text-subtle-foreground", className)}
      {...props}
    />
  );
}

/** The steps, numbered. */
export function PlanSteps({ className, ...props }: ComponentProps<"ol">) {
  return (
    <ol
      data-slot="plan-steps"
      className={cn("flex list-none flex-col gap-0.5 p-0 [counter-reset:step]", className)}
      {...props}
    />
  );
}

/** One step: its number, or its mark once it has a `status`. */
export function PlanStep({
  status,
  className,
  children,
  ...props
}: ComponentProps<"li"> & { status?: RunStatus | undefined }) {
  return (
    <li
      data-slot="plan-step"
      data-status={status}
      className={cn(
        "flex min-w-0 gap-2 py-0.5 leading-5 [counter-increment:step]",
        status === "done" && "text-muted-foreground",
        className,
      )}
      {...props}
    >
      <span className="flex h-5 w-4 shrink-0 items-center justify-center text-subtle-foreground text-xs tabular-nums">
        {status && status !== "queued" ? (
          <RunStatusMark status={status} />
        ) : (
          <span aria-hidden className="before:content-[counter(step)]" />
        )}
      </span>
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}
