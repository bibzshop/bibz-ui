"use client";

/**
 * Tool — a tool call as a collapsible card: name and state badge in the header,
 * then the input and the output (JSON highlighted) or the error.
 * Parts: `Tool`, `ToolHeader` (`type`, `state`, `title`, `labels`), `ToolContent`,
 * `ToolInput` (`input`), `ToolOutput` (`output`, `errorText`).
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
import { cn } from "@/registry/core/lib/utils";

export type ToolProps = ComponentProps<typeof Collapsible>;

export const Tool = ({ className, ...props }: ToolProps) => (
  <Collapsible
    className={cn(
      "group not-prose mb-4 w-full rounded-(--card-radius) bg-surface-raised shadow-[0_0_0_1px_var(--color-line)] transition-shadow duration-fast hover:shadow-[0_0_0_1px_var(--color-line-strong)]",
      className,
    )}
    {...props}
  />
);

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
  "approval-requested": <ClockIcon className="size-4 text-warning-ink" />,
  "approval-responded": <CheckCircleIcon className="size-4 text-info" />,
  "input-available": <ClockIcon className="size-4 animate-pulse" />,
  "input-streaming": <CircleIcon className="size-4" />,
  "output-available": <CheckCircleIcon className="size-4 text-success" />,
  "output-denied": <XCircleIcon className="size-4 text-warning-ink" />,
  "output-error": <XCircleIcon className="size-4 text-destructive" />,
};

const getStatusBadge = (status: ToolPart["state"], labels: ToolHeaderProps["labels"]) => (
  <Badge className="gap-1.5 rounded-full text-xs" variant="secondary">
    {statusIcons[status]}
    {labels?.[status] ?? toolStateLabels[status]}
  </Badge>
);

export const ToolHeader = ({ className, title, type, state, toolName, labels, ...props }: ToolHeaderProps) => {
  const derivedName = type === "dynamic-tool" ? toolName : type.split("-").slice(1).join("-");

  return (
    <CollapsibleTrigger
      className={cn(
        "flex w-full items-center justify-between gap-4 rounded-(--card-radius) p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-2">
        <WrenchIcon className="size-4 text-muted-foreground" />
        <span className="font-medium text-sm">{title ?? derivedName}</span>
        {getStatusBadge(state, labels)}
      </div>
      <ChevronDownIcon className="size-4 text-muted-foreground transition-transform duration-base ease-standard group-data-[state=open]:rotate-180" />
    </CollapsibleTrigger>
  );
};

export type ToolContentProps = ComponentProps<typeof CollapsibleContent>;

export const ToolContent = ({ className, ...props }: ToolContentProps) => (
  <CollapsibleContent
    className={cn(
      "data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2 space-y-4 p-4 text-popover-foreground outline-none data-[state=closed]:animate-out data-[state=open]:animate-in",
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
      <CodeBlock code={JSON.stringify(input, null, 2)} language="json" />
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
    Output = <CodeBlock code={JSON.stringify(output, null, 2)} language="json" />;
  } else if (typeof output === "string") {
    Output = <CodeBlock code={output} language="json" />;
  }

  return (
    <div className={cn("space-y-2", className)} {...props}>
      <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
        {errorText ? errorLabel : label}
      </h4>
      <div
        className={cn(
          "overflow-x-auto rounded-md text-xs [&_table]:w-full",
          errorText ? "bg-destructive/10 text-destructive" : "bg-muted/50 text-foreground",
        )}
      >
        {errorText && <div>{errorText}</div>}
        {Output}
      </div>
    </div>
  );
};
