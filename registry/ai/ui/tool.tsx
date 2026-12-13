"use client";

/**
 * Tool — a tool call as a collapsible card: name and state badge in the header,
 * then the input and the output (JSON highlighted) or the error.
 * Parts: `Tool`, `ToolHeader` (`type`, `state`, `title`, `labels`), `ToolContent`,
 * `ToolInput` (`input`), `ToolOutput` (`output`, `errorText`).
 * `Tool` takes `effect` (inherits the global effect); the state badge is tinted by state.
 */
import type { ComponentProps, ReactNode } from "react";
import { isValidElement } from "react";

import type { ToolPartLike, ToolState } from "@/registry/ai/lib/ai-types";
import { CodeBlock } from "@/registry/ai/ui/code-block";
import { Badge } from "@/registry/base/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import {
  CheckCircleIcon,
  ChevronDownIcon,
  CircleIcon,
  ClockIcon,
  WrenchIcon,
  XCircleIcon,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export type ToolProps = ComponentProps<typeof Collapsible> & {
  /** Surface material; inherits the global effect. */
  effect?: EffectProp;
};

export const Tool = ({ className, effect, ...props }: ToolProps) => {
  const fx = useActiveEffect(effect);
  return (
    <Collapsible
      data-slot="tool"
      {...effectProps(effect)}
      className={cn(
        "group not-prose @container/tool mb-4 w-full min-w-0 rounded-(--card-radius) border border-transparent bg-surface-raised surface-raised shadow-[0_0_0_1px_var(--color-line)] transition-shadow duration-fast hover:shadow-[0_0_0_1px_var(--color-line-strong)]",
        effectClass(fx),
        className,
      )}
      {...props}
    />
  );
};

export type ToolPart = ToolPartLike;

export type ToolHeaderProps = {
  title?: string;
  className?: string;
  type: string;
  state: ToolState;
  toolName?: string;
  /** The badge text of each state; English by default. */
  labels?: Partial<Record<ToolState, string>>;
};

export const toolStateLabels: Record<ToolState, string> = {
  "approval-requested": "Awaiting approval",
  "approval-responded": "Responded",
  "input-available": "Running",
  "input-streaming": "Pending",
  "output-available": "Completed",
  "output-denied": "Denied",
  "output-error": "Error",
};

const statusIcons: Record<ToolPart["state"], ReactNode> = {
  "approval-requested": <ClockIcon className="size-3.5" />,
  "approval-responded": <CheckCircleIcon className="size-3.5" />,
  "input-available": <ClockIcon className="size-3.5 animate-pulse motion-reduce:animate-none" />,
  "input-streaming": <CircleIcon className="size-3.5" />,
  "output-available": <CheckCircleIcon className="size-3.5" />,
  "output-denied": <XCircleIcon className="size-3.5" />,
  "output-error": <XCircleIcon className="size-3.5" />,
};

/** The badge tint of each state: tokens only. */
const statusTone: Record<ToolPart["state"], string> = {
  "approval-requested": "bg-warning/18 text-warning-ink",
  "approval-responded": "bg-info/12 text-info",
  "input-available": "bg-chart-2/12 text-chart-2",
  "input-streaming": "bg-muted text-muted-foreground",
  "output-available": "bg-success/12 text-success",
  "output-denied": "bg-warning/18 text-warning-ink",
  "output-error": "bg-destructive/12 text-destructive",
};

const getStatusBadge = (status: ToolPart["state"], labels: ToolHeaderProps["labels"]) => (
  <Badge
    data-state={status}
    className={cn("shrink-0 gap-1 rounded-full border-transparent text-xs", statusTone[status])}
    variant="secondary"
  >
    {statusIcons[status]}
    {labels?.[status] ?? toolStateLabels[status]}
  </Badge>
);

export const ToolHeader = ({ className, title, type, state, toolName, labels, ...props }: ToolHeaderProps) => {
  const derivedName = type === "dynamic-tool" ? toolName : type.split("-").slice(1).join("-");

  return (
    <CollapsibleTrigger
      className={cn(
        "flex w-full min-w-0 items-center justify-between gap-3 rounded-(--card-radius) p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11",
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span
          aria-hidden
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-md",
            state === "output-error" ? "bg-destructive/12 text-destructive" : "bg-chart-2/12 text-chart-2",
          )}
        >
          <WrenchIcon className="size-3.5" />
        </span>
        <span className="min-w-0 break-all font-medium font-mono text-sm">{title ?? derivedName}</span>
        {getStatusBadge(state, labels)}
      </div>
      <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform duration-base ease-standard group-data-[state=open]:rotate-180" />
    </CollapsibleTrigger>
  );
};

export type ToolContentProps = ComponentProps<typeof CollapsibleContent>;

export const ToolContent = ({ className, ...props }: ToolContentProps) => (
  <CollapsibleContent
    className={cn(
      "data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2 min-w-0 space-y-4 border-line border-t p-3 text-popover-foreground @md/tool:p-4 outline-none data-[state=closed]:animate-out data-[state=open]:animate-in",
      className,
    )}
    {...props}
  />
);

export type ToolInputProps = ComponentProps<"div"> & {
  input: unknown;
  label?: string;
};

export const ToolInput = ({ className, input, label = "Parameters", ...props }: ToolInputProps) => (
  <div className={cn("space-y-2 overflow-hidden", className)} {...props}>
    <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">{label}</h4>
    <div className="rounded-md bg-muted/50">
      <CodeBlock code={JSON.stringify(input, null, 2)} language="json" effect="none" />
    </div>
  </div>
);

export type ToolOutputProps = ComponentProps<"div"> & {
  output: unknown;
  errorText: string | undefined;
  label?: string;
  errorLabel?: string;
};

export const ToolOutput = ({
  className,
  output,
  errorText,
  label = "Result",
  errorLabel = "Error",
  ...props
}: ToolOutputProps) => {
  if (!(output || errorText)) {
    return null;
  }

  let Output = <div>{output as ReactNode}</div>;

  if (typeof output === "object" && !isValidElement(output)) {
    Output = <CodeBlock code={JSON.stringify(output, null, 2)} language="json" effect="none" />;
  } else if (typeof output === "string") {
    Output = <CodeBlock code={output} language="json" effect="none" />;
  }

  return (
    <div className={cn("min-w-0 space-y-2", className)} {...props}>
      <h4
        className={cn(
          "font-medium text-xs uppercase tracking-wide",
          errorText ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {errorText ? errorLabel : label}
      </h4>
      <div
        className={cn(
          "overflow-x-auto rounded-md text-xs [&_table]:w-full",
          errorText ? "bg-destructive/10 text-destructive" : "bg-muted/50 text-foreground",
        )}
      >
        {errorText && <div className="break-words px-3 py-2">{errorText}</div>}
        {Output}
      </div>
    </div>
  );
};
