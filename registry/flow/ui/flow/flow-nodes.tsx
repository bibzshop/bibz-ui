/**
 * Flow nodes — ready-made custom node types on `FlowNode` and `FlowHandle`:
 *  - `FlowPlaceholderNode`: dashed sunken "+ Add step" slot;
 *  - `FlowAnnotationNode`: lightweight editorial callout note;
 *  - `FlowGroupNode`: resizable zone container with header and optional count;
 *  - `FlowDataNode`: typed schema / I/O node with labeled input & output ports.
 */
"use client";

import { NodeResizer, type NodeResizerProps, Position } from "@xyflow/react";
import type * as React from "react";

import { Plus } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { FlowHandle, FlowLabeledHandle } from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeContent,
  FlowNodeDescription,
  FlowNodeHeader,
  FlowNodeIcon,
  type FlowNodeProps,
  type FlowNodeStatus,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";

/* ── FlowPlaceholderNode ─────────────────────────────────────────────────── */

export interface FlowPlaceholderNodeProps extends Omit<React.ComponentProps<"button">, "children"> {
  label?: string;
  /** Renders target handle on the left (or specified position). Default `Position.Left`. */
  targetPosition?: Position | false;
  /** Renders source handle on the right (or specified position). Default `false`. */
  sourcePosition?: Position | false;
  index?: number;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

/** A dashed sunken slot that invites the user to append a new step. */
function FlowPlaceholderNode({
  label = "Add step",
  targetPosition = Position.Left,
  sourcePosition = false,
  index = 0,
  effect,
  className,
  onClick,
  ...props
}: FlowPlaceholderNodeProps) {
  return (
    <div
      data-slot="flow-placeholder-node"
      style={{ "--stagger": index } as React.CSSProperties}
      className="relative animate-enter"
    >
      {targetPosition ? <FlowHandle type="target" position={targetPosition} /> : null}
      <button
        type="button"
        onClick={onClick}
        {...effectProps(effect)}
        className={cn(
          "nodrag group flex min-h-14 min-w-44 cursor-pointer items-center justify-center gap-2 rounded-(--card-radius) border border-dashed border-line-strong bg-surface-base/70 px-4 py-3 text-sm font-medium text-muted-foreground press",
          "transition-[border-color,background-color,color,box-shadow] duration-base ease-standard",
          "hover:border-primary hover:bg-surface-raised hover:text-foreground hover:shadow-(--card-shadow)",
          "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          effectClass(effect),
          className,
        )}
        {...props}
      >
        <span className="grid size-6 place-items-center rounded-full bg-muted text-muted-foreground transition-colors duration-fast group-hover:bg-primary/15 group-hover:text-primary [&_svg]:size-3.5">
          <Plus aria-hidden />
        </span>
        <span>{label}</span>
      </button>
      {sourcePosition ? <FlowHandle type="source" position={sourcePosition} /> : null}
    </div>
  );
}

/* ── FlowAnnotationNode ──────────────────────────────────────────────────── */

export interface FlowAnnotationNodeProps extends React.ComponentProps<"div"> {
  /** Small step number or kicker shown above the note. */
  kicker?: React.ReactNode;
  index?: number;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

/** An editorial callout placed directly on the canvas — no handles, no heavy chrome. */
function FlowAnnotationNode({
  kicker,
  index = 0,
  effect,
  className,
  style,
  children,
  ...props
}: FlowAnnotationNodeProps) {
  return (
    <div
      data-slot="flow-annotation-node"
      style={{ ...style, "--stagger": index } as React.CSSProperties}
      className={cn("max-w-60 select-none text-xs leading-relaxed text-muted-foreground animate-enter", className)}
      {...props}
    >
      {kicker ? (
        <div className="mb-1 flex items-center gap-1.5 font-mono text-[0.6875rem] font-medium tracking-wide text-primary uppercase">
          <span aria-hidden className="size-1.5 rounded-full bg-primary" />
          {kicker}
        </div>
      ) : null}
      <div
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          "rounded-(--card-radius) border border-dashed border-line bg-surface-floating/80 px-3 py-2 text-foreground/90 backdrop-blur-xs",
          effectClass(effect),
        )}
      >
        {children}
      </div>
    </div>
  );
}

/* ── FlowGroupNode ───────────────────────────────────────────────────────── */

export interface FlowGroupNodeProps extends React.ComponentProps<"div"> {
  label: React.ReactNode;
  /** Optional counter or pill on the right of the header. */
  badge?: React.ReactNode;
  /** Whether the node is selected (shows resize handles when `resizable` is true). */
  selected?: boolean;
  resizable?: boolean;
  minWidth?: number;
  minHeight?: number;
  resizerProps?: Omit<NodeResizerProps, "isVisible" | "minWidth" | "minHeight">;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

/** A translucent zone grouping child nodes, with themed resize handles. */
function FlowGroupNode({
  label,
  badge,
  selected = false,
  resizable = true,
  minWidth = 240,
  minHeight = 140,
  resizerProps,
  effect,
  className,
  children,
  ...props
}: FlowGroupNodeProps) {
  return (
    <div
      data-slot="flow-group-node"
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "relative flex h-full w-full flex-col rounded-(--card-radius) border border-dashed border-line-strong/80 bg-surface-base/45",
        "transition-[border-color,background-color] duration-base ease-standard",
        "in-[.selected]:border-primary/70 in-[.selected]:bg-primary/[0.03]",
        effectClass(effect),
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
      <div className="flex items-center justify-between gap-2 border-b border-dashed border-line/70 px-3 py-1.5">
        <span className="text-[0.6875rem] font-medium tracking-wide text-muted-foreground uppercase select-none type-display">
          {label}
        </span>
        {badge !== undefined ? (
          <span className="rounded-pill bg-muted px-1.5 py-0.5 font-mono text-[0.625rem] text-muted-foreground">
            {badge}
          </span>
        ) : null}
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
}

export interface FlowDataNodeProps extends Omit<FlowNodeProps, "children" | "title"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: React.ComponentProps<typeof FlowNodeIcon>["tone"];
  status?: FlowNodeStatus;
  fields: readonly FlowDataField[];
  footer?: React.ReactNode;
}

/** A schema / I/O node listing typed fields with aligned left/right handles. */
function FlowDataNode({
  title,
  description,
  icon,
  tone = "primary",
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
      </FlowNodeHeader>
      <FlowNodeContent className="gap-0 divide-y divide-line-subtle px-0 py-1">
        {fields.map((field) => {
          const dir = field.direction ?? "both";
          if (dir === "in") {
            return (
              <FlowLabeledHandle
                key={field.id}
                id={field.id}
                type="target"
                position={Position.Left}
                title={field.label}
                hint={field.type}
                className="justify-between px-3 py-1.5"
              />
            );
          }
          if (dir === "out") {
            return (
              <FlowLabeledHandle
                key={field.id}
                id={field.id}
                type="source"
                position={Position.Right}
                title={field.label}
                hint={field.type}
                className="justify-between px-3 py-1.5"
              />
            );
          }
          return (
            <div key={field.id} className="relative flex items-center justify-between gap-4 px-3 py-1.5 text-xs">
              {dir === "both" ? <FlowHandle id={`${field.id}-in`} type="target" position={Position.Left} /> : null}
              <span className="truncate font-medium text-foreground select-none">{field.label}</span>
              {field.type ? (
                <span className="font-mono text-[0.6875rem] text-muted-foreground">{field.type}</span>
              ) : null}
              {dir === "both" ? <FlowHandle id={`${field.id}-out`} type="source" position={Position.Right} /> : null}
            </div>
          );
        })}
      </FlowNodeContent>
      {footer ? <div className="border-t px-3 py-2 text-xs text-muted-foreground">{footer}</div> : null}
    </FlowNode>
  );
}

export { FlowAnnotationNode, FlowDataNode, FlowGroupNode, FlowPlaceholderNode };
