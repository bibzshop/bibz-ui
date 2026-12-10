/**
 * Flow node params — parameter rows inside a node, and the control for one
 * param. `FlowNodeParams` is a two-column list (label, value) that lines its
 * rows up; `FlowNodeParam` is one row (`label`, `mono`, any children: text or
 * a control). `FlowParamControl` renders the base form primitive a
 * `FlowParamField` asks for (input, number, textarea, code, select, switch,
 * tags) — the node uses it for inline fields, the inspector for all of them.
 */
"use client";

import * as React from "react";

import { Input } from "@/registry/base/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Switch } from "@/registry/base/ui/switch";
import { TagsInput } from "@/registry/base/ui/tags-input";
import { Textarea } from "@/registry/base/ui/textarea";
import { cn } from "@/registry/core/lib/utils";
import type { FlowParamField, FlowParamOption, FlowParamValue } from "@/registry/flow/ui/flow/kinds/flow-kinds";

/** The rows; inside a node they stop drag and wheel so the controls work. */
function FlowNodeParams({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="flow-node-params"
      className={cn(
        "nodrag nowheel grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 text-xs",
        className,
      )}
      {...props}
    />
  );
}

function FlowNodeParam({
  label,
  mono = false,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { label: React.ReactNode; mono?: boolean }) {
  return (
    <div
      data-slot="flow-node-param"
      className={cn("col-span-2 grid min-w-0 grid-cols-subgrid items-center", className)}
      {...props}
    >
      <dt className="text-muted-foreground select-none">{label}</dt>
      <dd className={cn("min-w-0 truncate text-foreground", mono && "font-mono text-[0.6875rem]")}>{children}</dd>
    </div>
  );
}

const optionOf = (o: FlowParamOption) => (typeof o === "string" ? { value: o, label: o } : o);

/**
 * A number field that keeps what is typed as text, so it can be emptied and
 * retyped; the param only takes valid numbers, and an empty field snaps back
 * to it on blur.
 */
function NumberParam({
  field,
  value,
  onValueChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> & {
  field: FlowParamField;
  value: number | undefined;
  onValueChange: (value: number) => void;
}) {
  const shown = value === undefined ? "" : String(value);
  const [draft, setDraft] = React.useState(shown);
  // A change from elsewhere (undo, the inspector) replaces the draft unless it already says that number.
  const [synced, setSynced] = React.useState(shown);
  if (synced !== shown) {
    setSynced(shown);
    if (draft.trim() === "" || Number(draft) !== value) setDraft(shown);
  }
  return (
    <Input
      {...props}
      type="number"
      inputMode="decimal"
      value={draft}
      min={field.min}
      max={field.max}
      step={field.step}
      placeholder={field.placeholder}
      onChange={(event) => {
        setDraft(event.target.value);
        const n = event.target.valueAsNumber;
        if (!Number.isNaN(n)) onValueChange(n);
      }}
      onBlur={(event) => {
        if (Number.isNaN(event.target.valueAsNumber)) setDraft(shown);
        props.onBlur?.(event);
      }}
    />
  );
}

export interface FlowParamControlProps {
  field: FlowParamField;
  value: FlowParamValue | undefined;
  onValueChange: (value: FlowParamValue) => void;
  /** `"sm"` inside a node, `"md"` (default) in a panel. */
  size?: "sm" | "md";
  id?: string;
  disabled?: boolean;
  className?: string;
}

/** The form control for one param, from its field spec. */
function FlowParamControl({
  field,
  value,
  onValueChange,
  size = "md",
  id,
  disabled,
  className,
}: FlowParamControlProps) {
  const sm = size === "sm";
  const common = { id, disabled, "aria-label": field.label, "data-slot": "flow-param-control" };
  switch (field.type) {
    case "switch":
      return (
        <Switch
          {...common}
          checked={value === true}
          onCheckedChange={(checked) => onValueChange(checked)}
          className={className}
        />
      );
    case "select":
      return (
        <Select value={value === undefined ? undefined : String(value)} onValueChange={onValueChange}>
          <SelectTrigger
            {...common}
            size="sm"
            className={cn("w-full", sm && "h-7! px-2 text-xs [&_svg]:size-3.5", className)}
          >
            <SelectValue placeholder={field.placeholder} />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((raw) => {
              const o = optionOf(raw);
              return (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      );
    case "list":
      return (
        <TagsInput
          {...common}
          label={field.label}
          value={Array.isArray(value) ? value : []}
          onValueChange={onValueChange}
          placeholder={field.placeholder}
          className={cn(sm && "min-h-7 text-xs", className)}
        />
      );
    case "textarea":
    case "code":
      return (
        <Textarea
          {...common}
          value={value === undefined ? "" : String(value)}
          placeholder={field.placeholder}
          spellCheck={field.type === "code" ? false : undefined}
          onChange={(event) => onValueChange(event.target.value)}
          className={cn(
            field.type === "code" && "font-mono text-xs leading-relaxed",
            sm ? "min-h-14 px-2 py-1 text-xs" : field.type === "code" ? "min-h-32" : "min-h-20",
            className,
          )}
        />
      );
    case "number":
      return (
        <NumberParam
          {...common}
          field={field}
          value={typeof value === "number" ? value : undefined}
          onValueChange={onValueChange}
          className={cn("tabular-nums", sm && "h-7 px-2 text-xs", className)}
        />
      );
    default:
      return (
        <Input
          {...common}
          value={value === undefined ? "" : String(value)}
          placeholder={field.placeholder}
          onChange={(event) => onValueChange(event.target.value)}
          className={cn(sm && "h-7 px-2 font-mono text-[0.6875rem]", className)}
        />
      );
  }
}

export { FlowNodeParam, FlowNodeParams, FlowParamControl };
