import * as React from "react";

import { Checkbox } from "@/registry/base/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/registry/base/ui/field";

const PREFS = [
  { id: "cb-releases", label: "Product updates", hint: "New features, about twice a month.", checked: true },
  { id: "cb-digest", label: "Weekly digest", hint: "A Monday summary of your workspace.", checked: false },
  { id: "cb-security", label: "Security alerts", hint: "Always sent.", checked: true, disabled: true },
] as const;

export default function CheckboxDemo() {
  return (
    <FieldSet className="w-full max-w-sm gap-4">
      <FieldLegend variant="label">Emails you receive</FieldLegend>
      {PREFS.map((p) => {
        const disabled = "disabled" in p;
        return (
          <Field key={p.id} orientation="horizontal" data-disabled={disabled || undefined}>
            <Checkbox id={p.id} defaultChecked={p.checked} disabled={disabled} aria-describedby={`${p.id}-hint`} />
            <FieldContent>
              <FieldLabel htmlFor={p.id}>{p.label}</FieldLabel>
              <FieldDescription id={`${p.id}-hint`}>{p.hint}</FieldDescription>
            </FieldContent>
          </Field>
        );
      })}
    </FieldSet>
  );
}

const CHANNELS = ["Email", "Push", "SMS"];

function IndeterminateShowcase() {
  const [items, setItems] = React.useState([true, false, true]);
  const all = items.every(Boolean);
  const some = items.some(Boolean);

  return (
    <div className="grid gap-3">
      <Field orientation="horizontal">
        <Checkbox
          id="cb-all"
          checked={all ? true : some ? "indeterminate" : false}
          onCheckedChange={(next) => setItems(CHANNELS.map(() => next === true))}
        />
        <FieldLabel htmlFor="cb-all">All channels</FieldLabel>
      </Field>
      {/* The children start where the text of their parent starts. */}
      <div className="ms-[calc(var(--check-size)+0.75rem)] grid gap-3">
        {CHANNELS.map((channel, index) => (
          <Field key={channel} orientation="horizontal">
            <Checkbox
              id={`cb-ch-${index}`}
              checked={items[index]}
              onCheckedChange={(next) => setItems((prev) => prev.map((v, i) => (i === index ? next === true : v)))}
            />
            <FieldLabel htmlFor={`cb-ch-${index}`} className="font-normal">
              {channel}
            </FieldLabel>
          </Field>
        ))}
      </div>
    </div>
  );
}

const EFFECT_ITEMS = [
  { effect: "glass", label: "Glass" },
  { effect: "afterglow", label: "Afterglow" },
] as const;

export const variants = {
  Indeterminate: () => <IndeterminateShowcase />,
  States: () => (
    <div className="grid gap-4">
      <Field orientation="horizontal" data-invalid>
        <Checkbox id="cb-invalid" aria-invalid aria-describedby="cb-invalid-error" />
        <FieldContent>
          <FieldLabel htmlFor="cb-invalid">I have read the terms</FieldLabel>
          <FieldError id="cb-invalid-error">Needed before you can pay.</FieldError>
        </FieldContent>
      </Field>
      <Field orientation="horizontal" data-disabled>
        <Checkbox id="cb-disabled-checked" disabled defaultChecked />
        <FieldLabel htmlFor="cb-disabled-checked">Locked by your administrator</FieldLabel>
      </Field>
      <Field orientation="horizontal" data-disabled>
        <Checkbox id="cb-disabled" disabled />
        <FieldLabel htmlFor="cb-disabled">Not on this plan</FieldLabel>
      </Field>
    </div>
  ),
  Effects: () => (
    <div className="flex w-full max-w-sm flex-wrap gap-x-8 gap-y-3 rounded-(--card-radius) border border-line bg-surface-sunken/70 p-5">
      {EFFECT_ITEMS.map((item) => (
        <Field key={item.effect} orientation="horizontal" className="w-auto">
          <Checkbox id={`cb-fx-${item.effect}`} effect={item.effect} defaultChecked />
          <FieldLabel htmlFor={`cb-fx-${item.effect}`}>{item.label}</FieldLabel>
        </Field>
      ))}
    </div>
  ),
};

export const props = [
  {
    name: "checked / defaultChecked",
    type: 'boolean | "indeterminate"',
    default: "false",
    description: "Controlled or initial checked state.",
  },
  {
    name: "onCheckedChange",
    type: '(checked: boolean | "indeterminate") => void',
    description: "Called when the checkbox state changes.",
  },
  {
    name: "effect",
    type: '"none" | "glass" | "afterglow"',
    default: '"none"',
    description: "Optional frosted glass surface or interaction-only hairline afterglow.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description: "Disables interaction.",
  },
];
