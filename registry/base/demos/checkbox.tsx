import * as React from "react";

import { Checkbox } from "@/registry/base/ui/checkbox";
import { Label } from "@/registry/base/ui/label";

const PREFS = [
  {
    id: "cb-releases",
    label: "Product updates",
    hint: "New features and releases, about twice a month.",
    checked: true,
  },
  { id: "cb-digest", label: "Weekly digest", hint: "A Monday summary of activity in your workspace.", checked: false },
  { id: "cb-security", label: "Security alerts", hint: "Required for account safety.", checked: true, disabled: true },
] as const;

export default function CheckboxDemo() {
  return (
    <fieldset className="grid w-full max-w-sm gap-4">
      <legend className="mb-1 text-sm font-medium">Email preferences</legend>
      {PREFS.map((p) => (
        <div key={p.id} className="flex items-start gap-3">
          <Checkbox
            id={p.id}
            defaultChecked={p.checked}
            disabled={"disabled" in p}
            aria-describedby={`${p.id}-hint`}
            className="mt-px"
          />
          <div className="grid gap-1.5">
            <Label htmlFor={p.id}>{p.label}</Label>
            <p id={`${p.id}-hint`} className="text-sm text-pretty text-muted-foreground">
              {p.hint}
            </p>
          </div>
        </div>
      ))}
    </fieldset>
  );
}

function IndeterminateShowcase() {
  const [items, setItems] = React.useState([true, false, true]);
  const allChecked = items.every(Boolean);
  const someChecked = items.some(Boolean);
  const parentState = allChecked ? true : someChecked ? "indeterminate" : false;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Checkbox
          id="cb-all"
          checked={parentState}
          onCheckedChange={(next) => {
            const target = next === true;
            setItems([target, target, target]);
          }}
        />
        <Label htmlFor="cb-all">Select all channels</Label>
      </div>
      <div className="ml-6 flex flex-col gap-2.5">
        {["Email", "Push", "SMS"].map((channel, idx) => (
          <div key={channel} className="flex items-center gap-3">
            <Checkbox
              id={`cb-ch-${idx}`}
              checked={items[idx]}
              onCheckedChange={(next) => setItems((prev) => prev.map((v, i) => (i === idx ? next === true : v)))}
            />
            <Label htmlFor={`cb-ch-${idx}`}>{channel}</Label>
          </div>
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
  Effects: () => (
    <div className="w-full max-w-sm rounded-(--card-radius) border border-line bg-surface-sunken/70 p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {EFFECT_ITEMS.map((item) => (
          <div key={item.effect} className="flex items-center gap-2.5">
            <Checkbox id={`cb-fx-${item.effect}`} effect={item.effect} defaultChecked />
            <Label htmlFor={`cb-fx-${item.effect}`}>{item.label}</Label>
          </div>
        ))}
      </div>
    </div>
  ),
  Indeterminate: () => <IndeterminateShowcase />,
  "Invalid & Disabled": () => (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Checkbox id="cb-invalid" aria-invalid />
        <Label htmlFor="cb-invalid">Required agreement</Label>
      </div>
      <div className="flex items-center gap-3">
        <Checkbox id="cb-disabled-checked" disabled defaultChecked />
        <Label htmlFor="cb-disabled-checked">Locked preference</Label>
      </div>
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
