/**
 * Flow nodes — ready-made custom node types on `FlowNode` and `FlowHandle`:
 *  - `FlowPlaceholderNode`: an "+ Add step" slot, as a card, a pill or a round
 *    button, in the three node sizes; its props and ref go to the button, so it
 *    can be a menu's trigger (`<DropdownMenuTrigger asChild>`);
 *  - `FlowAnnotationNode`: an editorial callout, or a sticky note (`variant="note"`);
 *  - `FlowGroupNode`: a resizable zone with a header (icon, label, badge,
 *    actions) that takes the run state of what it holds (`status`);
 *  - `FlowDataNode`: a typed schema / I/O node; each field may carry a port
 *    tone and shape, the node any `FlowNode` variant, size and status.
 */
"use client";

import { NodeResizer, type NodeResizerProps, Position } from "@xyflow/react";
import type * as React from "react";

import { Plus } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import {
  FlowHandle,
  type FlowHandleShape,
  type FlowHandleTone,
  FlowLabeledHandle,
} from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeBadge,
  FlowNodeContent,
  FlowNodeDescription,
  FlowNodeFooter,
  FlowNodeHeader,
  FlowNodeIcon,
  type FlowNodeProps,
  type FlowNodeSize,
  type FlowNodeStatus,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";

/* ── FlowPlaceholderNode ─────────────────────────────────────────────────── */

const PLACEHOLDER_SIZE: Record<FlowNodeSize, { box: string; round: string; icon: string }> = {
  sm: { box: "min-h-10 min-w-32 gap-1.5 px-3 py-2 text-xs", round: "size-9", icon: "size-5 [&_svg]:size-3" },
  md: { box: "min-h-14 min-w-44 gap-2 px-4 py-3 text-sm", round: "size-11", icon: "size-6 [&_svg]:size-3.5" },
  lg: { box: "min-h-16 min-w-56 gap-2.5 px-5 py-4 text-base", round: "size-14", icon: "size-7 [&_svg]:size-4" },
};

export interface FlowPlaceholderNodeProps extends Omit<React.ComponentProps<"button">, "children"> {
  label?: string;
  /** `"card"` (default), `"pill"`, or `"circle"`: a round "+" with the label for screen readers only. */
  variant?: "card" | "pill" | "circle";
  /** Default `"md"`. */
  size?: FlowNodeSize;
  /** Renders target handle on the left (or specified position). Default `Position.Left`. */
  targetPosition?: Position | false;
  /** Renders source handle on the right (or specified position). Default `false`. */
  sourcePosition?: Position | false;
  index?: number;
}

/** A dashed sunken slot that invites the user to append a new step. */
function FlowPlaceholderNode({
  label = "Add step",
  variant = "card",
  size = "md",
  targetPosition = Position.Left,
  sourcePosition = false,
  index = 0,
  className,
  ...props
}: FlowPlaceholderNodeProps) {
  const dims = PLACEHOLDER_SIZE[size];
  const round = variant === "circle";
  return (
    <div
      data-slot="flow-placeholder-node"
      data-variant={variant}
      data-size={size}
      style={{ "--stagger": index } as React.CSSProperties}
      className="relative animate-enter"
    >
      {targetPosition ? <FlowHandle type="target" position={targetPosition} size="sm" /> : null}
      <button
        type="button"
        aria-label={round ? label : undefined}
        className={cn(
          "nodrag group flex cursor-pointer items-center justify-center border border-dashed border-line-strong bg-surface-base/70 surface-base font-medium text-muted-foreground press",
          "transition-[border-color,background-color,color,box-shadow] duration-base ease-standard",
          "hover:border-primary hover:bg-surface-raised hover:surface-raised hover:text-foreground hover:shadow-(--card-shadow)",
          "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "disabled:pointer-events-none disabled:opacity-50",
          round ? cn("rounded-full", dims.round) : dims.box,
          variant === "card" && "rounded-(--card-radius)",
          variant === "pill" && "rounded-pill",
          className,
        )}
        {...props}
      >
        <span
          className={cn(
            "grid place-items-center rounded-full bg-muted text-muted-foreground transition-colors duration-fast group-hover:bg-primary/15 group-hover:text-primary",
            dims.icon,
          )}
        >
          <Plus aria-hidden />
        </span>
        {round ? null : <span>{label}</span>}
      </button>
      {sourcePosition ? <FlowHandle type="source" position={sourcePosition} size="sm" /> : null}
    </div>
  );
}

/* ── FlowAnnotationNode ──────────────────────────────────────────────────── */

export interface FlowAnnotationNodeProps extends React.ComponentProps<"div"> {
  /** Small step number or kicker shown above the note. */
  kicker?: React.ReactNode;
  /** `"callout"` (default): a dashed floating bubble; `"note"`: the node's sticky-note surface. */
  variant?: "callout" | "note";
  /** Default `"md"` (the width and type follow it). */
  size?: FlowNodeSize;
  index?: number;
}

const ANNOTATION_WIDTH: Record<FlowNodeSize, string> = { sm: "max-w-48", md: "max-w-60", lg: "max-w-80" };

/** An editorial callout placed directly on the canvas — no handles, no heavy chrome. */
function FlowAnnotationNode({
  kicker,
  variant = "callout",
  size = "md",
  index = 0,
  className,
  style,
  children,
  ...props
}: FlowAnnotationNodeProps) {
  const head = kicker ? (
    <div className="mb-1 flex items-center gap-1.5 font-mono text-[0.6875rem] font-medium tracking-wide text-primary uppercase">
      <span aria-hidden className="size-1.5 rounded-full bg-primary" />
      {kicker}
    </div>
  ) : null;
  if (variant === "note") {
    return (
      <FlowNode
        data-slot="flow-annotation-node"
        variant="note"
        size={size}
        index={index}
        style={style}
        className={cn(ANNOTATION_WIDTH[size], className)}
        {...props}
      >
        <FlowNodeContent className="gap-0 leading-relaxed select-none">
          {head}
          {children}
        </FlowNodeContent>
      </FlowNode>
    );
  }
  return (
    <div
      data-slot="flow-annotation-node"
      style={{ ...style, "--stagger": index } as React.CSSProperties}
      className={cn(
        "text-xs leading-relaxed text-muted-foreground select-none animate-enter",
        ANNOTATION_WIDTH[size],
        className,
      )}
      {...props}
    >
      {head}
      <div className="rounded-(--card-radius) border border-dashed border-line bg-surface-floating/80 surface-floating px-3 py-2 text-foreground/90 backdrop-blur-xs">
        {children}
      </div>
    </div>
  );
}

/* ── FlowGroupNode ───────────────────────────────────────────────────────── */

export interface FlowGroupNodeProps extends React.ComponentProps<"div"> {
  label: React.ReactNode;
  /** An icon before the label. */
  icon?: React.ReactNode;
  /** Optional counter or pill on the right of the header. */
  badge?: React.ReactNode;
  /** Buttons at the end of the header (they get `nodrag`). */
  actions?: React.ReactNode;
  /** The run state of the zone: tints its frame like a node's. Default `"idle"`. */
  status?: FlowNodeStatus;
  /** Whether the node is selected (shows resize handles when `resizable` is true). */
  selected?: boolean;
  resizable?: boolean;
  minWidth?: number;
  minHeight?: number;
  resizerProps?: Omit<NodeResizerProps, "isVisible" | "minWidth" | "minHeight">;
}

/** A translucent zone grouping child nodes, with themed resize handles. */
function FlowGroupNode({
  label,
  icon,
  badge,
  actions,
  status = "idle",
  selected = false,
  resizable = true,
  minWidth = 240,
  minHeight = 140,
  resizerProps,
  className,
  children,
  ...props
}: FlowGroupNodeProps) {
  return (
    <div
      data-slot="flow-group-node"
      data-status={status}
      className={cn(
        "relative flex h-full w-full flex-col rounded-(--card-radius) border border-dashed border-line-strong/80 bg-surface-base/45 surface-base",
        "transition-[border-color,background-color,opacity] duration-base ease-standard",
        "in-[.selected]:border-primary/70 in-[.selected]:bg-primary/[0.03]",
        "data-[status=running]:border-primary/60 data-[status=running]:bg-primary/[0.04]",
        "data-[status=success]:border-solid data-[status=success]:border-success/60",
        "data-[status=warning]:border-warning/70 data-[status=warning]:bg-warning/[0.04]",
        "data-[status=error]:border-destructive/60 data-[status=error]:bg-destructive/[0.04]",
        "data-[status=disabled]:opacity-55",
        className,
      )}
      {...props}
    >
      {resizable ? (
        <NodeResizer
          isVisible={selected}
          minWidth={minWidth}
          minHeight={minHeight}
          lineClassName="flow-resizer-line"
          handleClassName="flow-resizer-handle"
          {...resizerProps}
        />
      ) : null}
      <div
        data-slot="flow-group-node-header"
        className="flex items-center gap-2 border-b border-dashed border-line/70 px-3 py-1.5"
      >
        {icon ? (
          <span aria-hidden className="text-muted-foreground [&_svg]:size-3.5">
            {icon}
          </span>
        ) : null}
        <span className="flex-1 truncate text-[0.6875rem] font-medium tracking-wide text-muted-foreground uppercase select-none type-display">
          {label}
        </span>
        {badge !== undefined ? (
          <span className="rounded-pill bg-muted px-1.5 py-0.5 font-mono text-[0.625rem] text-muted-foreground">
            {badge}
          </span>
        ) : null}
        {actions ? <div className="nodrag flex items-center gap-0.5">{actions}</div> : null}
      </div>
      {children ? <div className="flex-1 p-3">{children}</div> : null}
    </div>
  );
}

/* ── FlowDataNode ────────────────────────────────────────────────────────── */

export interface FlowDataField {
  id: string;
  label: string;
  type?: string;
  /** Which side carries a handle. `"both"` renders target on left and source on right. */
  direction?: "in" | "out" | "both" | "none";
  /** The port's colour (a typed port). Default `"default"`. */
  tone?: FlowHandleTone;
  /** The port's shape. Default `"dot"`. */
  shape?: FlowHandleShape;
}

export interface FlowDataNodeProps extends Omit<FlowNodeProps, "children" | "title"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: React.ComponentProps<typeof FlowNodeIcon>["tone"];
  /** A tag at the end of the header (a row count, a kind). */
  badge?: React.ReactNode;
  status?: FlowNodeStatus;
  fields: readonly FlowDataField[];
  footer?: React.ReactNode;
}

const ROW = "px-(--flow-node-px) py-1.5";

/** A schema / I/O node listing typed fields with aligned left/right handles. */
function FlowDataNode({
  title,
  description,
  icon,
  tone = "primary",
  badge,
  status = "idle",
  fields,
  footer,
  className,
  ...props
}: FlowDataNodeProps) {
  return (
    <FlowNode status={status} className={cn("min-w-56", className)} {...props}>
      <FlowNodeHeader>
        {icon ? <FlowNodeIcon tone={tone}>{icon}</FlowNodeIcon> : null}
        <div className="min-w-0 flex-1">
          <FlowNodeTitle>{title}</FlowNodeTitle>
          {description ? <FlowNodeDescription>{description}</FlowNodeDescription> : null}
        </div>
        {badge !== undefined ? <FlowNodeBadge>{badge}</FlowNodeBadge> : null}
      </FlowNodeHeader>
      <FlowNodeContent className="gap-0 divide-y divide-line-subtle px-0 py-1">
        {fields.map((field) => {
          const dir = field.direction ?? "both";
          const port = { tone: field.tone, shape: field.shape };
          if (dir === "in" || dir === "out") {
            return (
              <FlowLabeledHandle
                key={field.id}
                id={field.id}
                type={dir === "in" ? "target" : "source"}
                position={dir === "in" ? Position.Left : Position.Right}
                title={field.label}
                hint={field.type}
                className={cn("justify-between", ROW)}
                {...port}
              />
            );
          }
          return (
            <div key={field.id} className={cn("relative flex items-center justify-between gap-4 text-xs", ROW)}>
              {dir === "both" ? (
                <FlowHandle id={`${field.id}-in`} type="target" position={Position.Left} {...port} />
              ) : null}
              <span className="truncate font-medium text-foreground select-none">{field.label}</span>
              {field.type ? (
                <span className="font-mono text-[0.6875rem] text-muted-foreground">{field.type}</span>
              ) : null}
              {dir === "both" ? (
                <FlowHandle id={`${field.id}-out`} type="source" position={Position.Right} {...port} />
              ) : null}
            </div>
          );
        })}
      </FlowNodeContent>
      {footer ? <FlowNodeFooter>{footer}</FlowNodeFooter> : null}
    </FlowNode>
  );
}

export { FlowAnnotationNode, FlowDataNode, FlowGroupNode, FlowPlaceholderNode };
