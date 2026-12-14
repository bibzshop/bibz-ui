/**
 * Flow inspector — the properties panel of the selected node: its name, an
 * on/off switch, every field of its kind as a base form control (the field's
 * `when` hides what does not apply), its typed ports, and what the last run
 * said (state, note, output). With nothing selected it shows the shortcuts;
 * with several, their count. Edits go through `updateNodeData`, so undo
 * catches them. Parts: FlowInspector, FlowInspectorSection,
 * FlowInspectorFields; hook useFlowSelection.
 */
"use client";

import { useNodesStore, useReactFlow } from "@xyflow/react";
import * as React from "react";

import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { KbdShortcut } from "@/registry/base/ui/kbd";
import { ScrollArea } from "@/registry/base/ui/scroll-area";
import { Switch } from "@/registry/base/ui/switch";
import { MousePointerClick } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { FLOW_EDITOR_SHORTCUTS } from "@/registry/flow/ui/flow/editor/use-flow-shortcuts";
import { FlowNodeBadge, type FlowNodeStatus } from "@/registry/flow/ui/flow/flow-node";
import {
  FLOW_KIND_CATEGORIES,
  type FlowKindData,
  type FlowKindNodeType,
  type FlowParamValue,
  kindIcon,
  paramsOf,
  useFlowKinds,
  useFlowNodeRunState,
} from "@/registry/flow/ui/flow/kinds/flow-kinds";
import { FlowParamControl } from "@/registry/flow/ui/flow/kinds/flow-node-params";
import { FLOW_PORT_TONE, type FlowPortSpec } from "@/registry/flow/ui/flow/kinds/flow-ports";

const STATUS_TONE: Record<FlowNodeStatus, React.ComponentProps<typeof FlowNodeBadge>["tone"]> = {
  idle: "muted",
  pending: "muted",
  running: "primary",
  success: "success",
  warning: "warning",
  error: "destructive",
  disabled: "muted",
};

const TONE_DOT: Record<string, string> = {
  default: "bg-line-strong",
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
  destructive: "bg-destructive",
  muted: "bg-muted-foreground",
};

/** The selected node ids, and the node itself when exactly one is selected. */
function useFlowSelection() {
  const joined = useNodesStore((s) =>
    s.nodes
      .filter((n) => n.selected)
      .map((n) => n.id)
      .join("\n"),
  );
  const ids = joined ? joined.split("\n") : [];
  const only = ids.length === 1 ? ids[0] : undefined;
  const node = useNodesStore((s) => (only ? s.nodes.find((n) => n.id === only) : undefined)) as
    | FlowKindNodeType
    | undefined;
  return { ids, node };
}

function FlowInspectorSection({
  title,
  className,
  children,
  ...props
}: React.ComponentProps<"section"> & { title: React.ReactNode }) {
  return (
    <section
      data-slot="flow-inspector-section"
      className={cn("flex flex-col gap-3 border-b p-4", className)}
      {...props}
    >
      <h4 className="text-[0.6875rem] font-medium tracking-wide text-muted-foreground uppercase select-none">
        {title}
      </h4>
      {children}
    </section>
  );
}

/** Every field of a node's kind, as form controls bound to its params. */
function FlowInspectorFields({ node }: { node: FlowKindNodeType }) {
  const { kinds } = useFlowKinds();
  const { updateNodeData } = useReactFlow();
  const id = React.useId();
  const spec = node.type ? kinds[node.type] : undefined;
  if (!spec) return null;
  const params = paramsOf(spec, node.data);
  const set = (key: string, value: FlowParamValue) => updateNodeData(node.id, { params: { ...params, [key]: value } });
  const fields = spec.fields.filter((f) => f.when?.(params) ?? true);
  if (!fields.length) return <p className="text-xs text-muted-foreground">This node has no settings.</p>;
  return (
    <FieldGroup data-slot="flow-inspector-fields" className="gap-4">
      {fields.map((field) => {
        const control = `${id}-${field.key}`;
        const horizontal = field.type === "switch";
        return (
          <Field key={field.key} orientation={horizontal ? "horizontal" : "vertical"} className="gap-1.5">
            <FieldLabel htmlFor={control} className="text-xs">
              {field.label}
            </FieldLabel>
            <FlowParamControl
              id={control}
              field={field}
              value={params[field.key]}
              onValueChange={(v) => set(field.key, v)}
            />
            {field.description && !horizontal ? (
              <FieldDescription className="text-xs">{field.description}</FieldDescription>
            ) : null}
          </Field>
        );
      })}
    </FieldGroup>
  );
}

function PortList({ title, ports }: { title: string; ports: FlowPortSpec[] }) {
  if (!ports.length) return null;
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{title}</span>
      <ul className="flex flex-wrap gap-1">
        {ports.map((p) => (
          <li
            key={p.id}
            className="inline-flex items-center gap-1.5 rounded-(--badge-radius) border px-1.5 py-0.5 font-mono text-[0.6875rem]"
          >
            <span
              aria-hidden
              className={cn("size-1.5 rounded-full", TONE_DOT[p.tone ?? FLOW_PORT_TONE[p.type ?? "flow"]])}
            />
            {p.label ?? p.id}
            <span className="text-muted-foreground">{p.type ?? "flow"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NodePanel({ node }: { node: FlowKindNodeType }) {
  const { kinds } = useFlowKinds();
  const { updateNodeData } = useReactFlow();
  const run = useFlowNodeRunState(node.id);
  const id = React.useId();
  const spec = node.type ? kinds[node.type] : undefined;
  const data: FlowKindData = node.data;
  if (!spec) {
    return (
      <FlowInspectorSection title="Node">
        <p className="text-xs text-muted-foreground">This {node.type ?? "node"} has no settings.</p>
      </FlowInspectorSection>
    );
  }
  const params = paramsOf(spec, data);
  const Icon = kindIcon(spec, params);
  return (
    <>
      <div className="flex flex-col gap-3 border-b p-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-(--button-radius) bg-primary/12 text-primary [&_svg]:size-4"
          >
            <Icon />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{data.label ?? spec.label}</p>
            <p className="truncate text-xs text-muted-foreground">
              {spec.label} · {FLOW_KIND_CATEGORIES[spec.category]}
            </p>
          </div>
          <Switch
            aria-label="Enabled"
            checked={!data.disabled}
            onCheckedChange={(on) => updateNodeData(node.id, { disabled: !on })}
          />
        </div>
        <Field className="gap-1.5">
          <FieldLabel htmlFor={`${id}-name`} className="text-xs">
            Name
          </FieldLabel>
          <Input
            id={`${id}-name`}
            value={data.label ?? ""}
            placeholder={spec.label}
            onChange={(event) => updateNodeData(node.id, { label: event.target.value || undefined })}
          />
        </Field>
        <p className="text-xs leading-relaxed text-muted-foreground">{spec.description}</p>
      </div>
      <FlowInspectorSection title="Parameters">
        <FlowInspectorFields node={node} />
      </FlowInspectorSection>
      <FlowInspectorSection title="Ports">
        <PortList title="Inputs" ports={spec.inputs(params)} />
        <PortList title="Outputs" ports={spec.outputs(params)} />
      </FlowInspectorSection>
      {run ? (
        <FlowInspectorSection title="Last run">
          <div className="flex items-center gap-2 text-xs">
            <FlowNodeBadge tone={STATUS_TONE[run.status]}>{run.status}</FlowNodeBadge>
            {run.note ? <span className="truncate text-muted-foreground">{run.note}</span> : null}
          </div>
          {run.output !== undefined ? (
            <pre className="max-h-40 overflow-auto rounded-(--shape-sm) bg-muted p-2 font-mono text-[0.6875rem] leading-relaxed">
              {JSON.stringify(run.output, null, 2)}
            </pre>
          ) : null}
        </FlowInspectorSection>
      ) : null}
    </>
  );
}

export interface FlowInspectorProps extends React.ComponentProps<"aside"> {
  /** Shown when nothing is selected. Default: a hint and the shortcuts. */
  empty?: React.ReactNode;
}

function FlowInspector({ empty, className, children, ...props }: FlowInspectorProps) {
  const { ids, node } = useFlowSelection();
  return (
    <aside
      data-slot="flow-inspector"
      aria-label="Node properties"
      className={cn("flex w-72 shrink-0 flex-col max-lg:hidden border-l bg-surface-base surface-base", className)}
      {...props}
    >
      <ScrollArea className="min-h-0 flex-1">
        {node ? (
          <NodePanel key={node.id} node={node} />
        ) : ids.length > 1 ? (
          <FlowInspectorSection title="Selection">
            <p className="text-sm">{ids.length} nodes selected</p>
            <p className="text-xs text-muted-foreground">Copy, duplicate, disable or delete them together.</p>
          </FlowInspectorSection>
        ) : (
          (empty ?? (
            <div className="flex flex-col gap-4 p-4">
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <MousePointerClick aria-hidden className="size-5 text-muted-foreground" />
                <p className="text-sm font-medium">Select a node</p>
                <p className="text-xs text-muted-foreground">Its settings show here. Drag nodes in from the palette.</p>
              </div>
              <FlowInspectorSection title="Shortcuts" className="border-t border-b-0 px-0">
                <ul className="flex flex-col gap-1.5">
                  {FLOW_EDITOR_SHORTCUTS.map((s) => (
                    <li key={s.command} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted-foreground">{s.label}</span>
                      <KbdShortcut keys={s.keys} />
                    </li>
                  ))}
                </ul>
              </FlowInspectorSection>
            </div>
          ))
        )}
      </ScrollArea>
      {children}
    </aside>
  );
}

export { FlowInspector, FlowInspectorFields, FlowInspectorSection, useFlowSelection };
