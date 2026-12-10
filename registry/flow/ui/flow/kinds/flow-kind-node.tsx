/**
 * Flow kind node — the React Flow node that draws any kind of the catalogue
 * (`useFlowKinds`) from its spec, on `FlowNode`'s parts: the kind's icon,
 * title, subtitle and badge; inline fields as base form controls; read-only
 * rows; a preview of a long param (or the text an agent streams while it
 * runs); typed ports — one main input and output on the flow's sides,
 * labelled rows for branches (true/false, cases, approved/rejected), a port
 * strip along the bottom for an agent's model, tools and memory. Its state is
 * the runner's (`FlowRunStateContext`), else `data.status`; `data.disabled`
 * greys it out.
 *
 * Register it for every kind: `nodeTypes={FLOW_KIND_NODE_TYPES}`, or
 * `flowKindNodeTypes(myKinds)` (memoise it). `FlowKindPortStrip` and
 * `FlowKindOutputs` are exported to compose a node of your own.
 */
"use client";

import { type NodeProps, Position, useNodeConnections, useReactFlow, useUpdateNodeInternals } from "@xyflow/react";
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { FlowHandle, FlowHandleGroup, FlowLabeledHandle } from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeBadge,
  FlowNodeContent,
  FlowNodeDescription,
  FlowNodeFooter,
  FlowNodeHeader,
  FlowNodeIcon,
  type FlowNodeStatus,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";
import { FlowNodeParam, FlowNodeParams, FlowParamControl } from "@/registry/flow/ui/flow/kinds/flow-node-params";
import {
  FLOW_KINDS,
  type FlowKindNodeType,
  type FlowKindSpec,
  type FlowParamValue,
  kindIcon,
  paramsOf,
  useFlowKinds,
  useFlowNodeRunState,
} from "@/registry/flow/ui/flow/kinds/flow-kinds";
import { FLOW_PORT_SHAPE, FLOW_PORT_TONE, type FlowPortSpec } from "@/registry/flow/ui/flow/kinds/flow-ports";

const isMain = (p: FlowPortSpec) => (p.side ?? "main") === "main";
const portLook = (p: FlowPortSpec) => {
  const type = p.type ?? "flow";
  return { tone: p.tone ?? FLOW_PORT_TONE[type], shape: FLOW_PORT_SHAPE[type], "data-port-type": type };
};

/* A streaming answer shows its latest words, about four lines of a card. */
const STREAM_TAIL = 160;

const display = (v: FlowParamValue | undefined) =>
  v === undefined ? "—" : Array.isArray(v) ? v.join(", ") : typeof v === "boolean" ? (v ? "on" : "off") : String(v);

/* ── parts ──────────────────────────────────────────────────────────────── */

export interface FlowKindPortStripProps extends React.ComponentProps<"div"> {
  ports: FlowPortSpec[];
  type: "source" | "target";
  /** The side the handles sit on. Default `Position.Bottom`. */
  position?: Position;
}

/** Labelled ports in a row along one edge, each with its connection count. */
function FlowKindPortStrip({ ports, type, position = Position.Bottom, className, ...props }: FlowKindPortStripProps) {
  const connections = useNodeConnections({ handleType: type });
  const count = (id: string) =>
    connections.filter((c) => (type === "target" ? c.targetHandle : c.sourceHandle) === id).length;
  return (
    <div
      data-slot="flow-kind-port-strip"
      className={cn(
        "relative grid border-t bg-muted/40 [border-bottom-left-radius:inherit] [border-bottom-right-radius:inherit]",
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${ports.length}, minmax(0, 1fr))` }}
      {...props}
    >
      {ports.map((port) => {
        const n = count(port.id);
        return (
          <span
            key={port.id}
            data-connected={n > 0 || undefined}
            className="flex items-center justify-center gap-1 truncate px-1 pt-1 pb-2 text-[0.625rem] text-muted-foreground select-none data-connected:text-foreground"
          >
            {port.label ?? port.id}
            {n > 1 ? <span className="font-mono text-muted-foreground">×{n}</span> : null}
          </span>
        );
      })}
      <FlowHandleGroup position={position} className="justify-around">
        {ports.map((port) => (
          <FlowHandle key={port.id} id={port.id} type={type} {...portLook(port)} />
        ))}
      </FlowHandleGroup>
    </div>
  );
}

export interface FlowKindOutputsProps extends React.ComponentProps<"div"> {
  ports: FlowPortSpec[];
  type?: "source" | "target";
}

/** Named branches, one row each, their handle on the node's edge (left for inputs, right for outputs). */
function FlowKindOutputs({ ports, type = "source", className, ...props }: FlowKindOutputsProps) {
  const source = type === "source";
  return (
    <div
      data-slot="flow-kind-outputs"
      className={cn("flex flex-col border-t py-1", source ? "items-end" : "items-start", className)}
      {...props}
    >
      {ports.map((port) => (
        <FlowLabeledHandle
          key={port.id}
          id={port.id}
          type={type}
          position={source ? Position.Right : Position.Left}
          title={port.label ?? port.id}
          className={cn("w-full py-0.5", source ? "pr-(--flow-node-px)" : "pl-(--flow-node-px)")}
          labelClassName="font-mono text-[0.6875rem]"
          {...portLook(port)}
        />
      ))}
    </div>
  );
}

/* ── the node ───────────────────────────────────────────────────────────── */

function UnknownKind({ type }: { type: string }) {
  return (
    <FlowNode status="error" statusBadge={false}>
      <FlowNodeHeader>
        <FlowNodeTitle>Unknown kind</FlowNodeTitle>
        <FlowNodeBadge tone="destructive">{type}</FlowNodeBadge>
      </FlowNodeHeader>
    </FlowNode>
  );
}

function FlowKindNode({ id, type, data }: NodeProps<FlowKindNodeType>) {
  const { kinds, direction, editable } = useFlowKinds();
  const run = useFlowNodeRunState(id);
  const { updateNodeData } = useReactFlow();
  const updateNodeInternals = useUpdateNodeInternals();
  const spec: FlowKindSpec | undefined = kinds[type];
  const params = paramsOf(spec, data);
  const inputs = spec?.inputs(params) ?? [];
  const outputs = spec?.outputs(params) ?? [];
  // Handles come and go with the params (switch cases, merge inputs, an error output): re-measure them.
  const portKey = [...inputs, ...outputs].map((p) => `${p.side ?? "main"}:${p.id}`).join("|");
  const measured = React.useRef(portKey);
  React.useEffect(() => {
    if (measured.current === portKey) return;
    measured.current = portKey;
    updateNodeInternals(id);
  }, [id, portKey, updateNodeInternals]);
  if (!spec) return <UnknownKind type={type} />;

  const status: FlowNodeStatus = data.disabled ? "disabled" : (run?.status ?? data.status ?? "idle");
  const Icon = kindIcon(spec, params);
  const variant = spec.variant ?? "card";
  const slim = variant !== "card";
  const lr = direction === "LR";

  const mainIn = inputs.filter(isMain);
  const auxIn = inputs.filter((p) => !isMain(p));
  const mainOut = outputs.filter(isMain);
  const auxOut = outputs.filter((p) => !isMain(p));

  const subtitle = data.description ?? spec.subtitle?.(params);
  const badge = spec.badge?.(params);
  const inline = slim ? [] : spec.fields.filter((f) => spec.inline?.includes(f.key) && (f.when?.(params) ?? true));
  const rows = slim ? [] : (spec.rows?.(params) ?? []);
  const preview = slim ? undefined : spec.preview?.(params);
  const stream = run?.stream;

  const setParam = (key: string, value: FlowParamValue) => updateNodeData(id, { params: { ...params, [key]: value } });

  const single = (ports: FlowPortSpec[], kind: "source" | "target", side: Position) =>
    ports.map((port) => <FlowHandle key={port.id} id={port.id} type={kind} position={side} {...portLook(port)} />);

  return (
    <FlowNode
      variant={variant}
      status={status}
      index={typeof data.index === "number" ? data.index : 0}
      data-kind={spec.kind}
      className={cn(variant === "card" && "w-64", variant === "compact" && "w-48")}
    >
      {/* Inputs: one on the incoming side, several as labelled rows (LR) or a spread group (TB). */}
      {mainIn.length === 1 ? single(mainIn, "target", lr ? Position.Left : Position.Top) : null}
      {mainIn.length > 1 && !lr ? (
        <FlowHandleGroup position={Position.Top}>
          {mainIn.map((port) => (
            <FlowHandle key={port.id} id={port.id} type="target" label={port.label} {...portLook(port)} />
          ))}
        </FlowHandleGroup>
      ) : null}
      {auxOut.length ? single(auxOut, "source", lr ? Position.Top : Position.Left) : null}
      {auxIn.length && !lr ? (
        <FlowHandleGroup position={Position.Right}>
          {auxIn.map((port) => (
            <FlowHandle key={port.id} id={port.id} type="target" label={port.label} {...portLook(port)} />
          ))}
        </FlowHandleGroup>
      ) : null}

      <FlowNodeHeader>
        <FlowNodeIcon tone={spec.tone}>
          <Icon />
        </FlowNodeIcon>
        <div className="min-w-0 flex-1">
          <FlowNodeTitle>{data.label ?? spec.label}</FlowNodeTitle>
          {subtitle ? <FlowNodeDescription className="font-mono">{subtitle}</FlowNodeDescription> : null}
        </div>
        {badge && !slim ? <FlowNodeBadge>{badge}</FlowNodeBadge> : null}
      </FlowNodeHeader>

      {inline.length || rows.length || preview || stream ? (
        <FlowNodeContent>
          {inline.length || rows.length ? (
            <FlowNodeParams>
              {inline.map((field) => (
                <FlowNodeParam key={field.key} label={field.label} mono={!editable}>
                  {editable ? (
                    <FlowParamControl
                      field={field}
                      size="sm"
                      value={params[field.key]}
                      onValueChange={(v) => setParam(field.key, v)}
                      disabled={data.disabled}
                    />
                  ) : (
                    display(params[field.key])
                  )}
                </FlowNodeParam>
              ))}
              {rows.map((row) => (
                <FlowNodeParam key={row.label} label={row.label} mono={row.mono}>
                  {row.value}
                </FlowNodeParam>
              ))}
            </FlowNodeParams>
          ) : null}
          {stream ? (
            <p
              data-slot="flow-kind-stream"
              data-streaming={status === "running" || undefined}
              className="rounded-(--shape-sm) bg-primary/8 px-2 py-1.5 text-xs leading-relaxed break-words text-foreground data-streaming:after:ml-0.5 data-streaming:after:inline-block data-streaming:after:h-3 data-streaming:after:w-1.5 data-streaming:after:translate-y-0.5 data-streaming:after:animate-pulse data-streaming:after:bg-primary data-streaming:after:content-['']"
            >
              {stream.length > STREAM_TAIL ? `…${stream.slice(-STREAM_TAIL)}` : stream}
            </p>
          ) : preview ? (
            <pre
              data-slot="flow-kind-preview"
              className="rounded-(--shape-sm) bg-muted px-2 py-1.5 font-mono text-[0.6875rem] leading-relaxed text-muted-foreground"
            >
              <code className="line-clamp-4 break-words whitespace-pre-wrap">{preview}</code>
            </pre>
          ) : null}
        </FlowNodeContent>
      ) : null}

      {mainIn.length > 1 && lr ? <FlowKindOutputs ports={mainIn} type="target" /> : null}
      {mainOut.length > 1 && lr ? <FlowKindOutputs ports={mainOut} /> : null}

      {/* The stream is not announced word by word; its end is. */}
      <span aria-live="polite" className="sr-only">
        {stream && status !== "running" ? `${data.label ?? spec.label}: answer ready.` : ""}
      </span>
      {run?.note && !slim ? (
        <FlowNodeFooter data-slot="flow-kind-note" className="font-mono text-[0.6875rem]">
          {run.note}
        </FlowNodeFooter>
      ) : null}

      {auxIn.length && lr ? <FlowKindPortStrip ports={auxIn} type="target" /> : null}
      {mainOut.length > 1 && !lr ? <FlowKindPortStrip ports={mainOut} type="source" /> : null}
      {mainOut.length === 1 ? single(mainOut, "source", lr ? Position.Right : Position.Bottom) : null}
    </FlowNode>
  );
}

/** A `nodeTypes` map that draws every kind (a catalogue, or its names) with `FlowKindNode`. Memoise it. */
function flowKindNodeTypes(kinds: Record<string, FlowKindSpec> | readonly string[]) {
  const names = Array.isArray(kinds) ? kinds : Object.keys(kinds);
  return Object.fromEntries(names.map((k) => [k, FlowKindNode]));
}

const FLOW_KIND_NODE_TYPES = flowKindNodeTypes(FLOW_KINDS);

export { FLOW_KIND_NODE_TYPES, FlowKindNode, FlowKindOutputs, FlowKindPortStrip, flowKindNodeTypes };
