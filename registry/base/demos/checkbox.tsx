import * as React from "react";

import { Checkbox } from "@/registry/base/ui/checkbox";
import { Label } from "@/registry/base/ui/label";

export default function CheckboxDemo() {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-3">
        <Checkbox id="terms" defaultChecked />
        <Label htmlFor="terms">Accept terms and conditions</Label>
      </div>
      <div className="flex items-center gap-3">
        <Checkbox id="updates" />
        <Label htmlFor="updates">Send weekly release notes</Label>
      </div>
      <div className="flex items-center gap-3">
        <Checkbox id="disabled" disabled />
        <Label htmlFor="disabled">Disabled</Label>
      </div>
    </div>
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
  { effect: "dither", label: "Dither" },
  { effect: "grainient", label: "Grainient" },
  { effect: "shimmer", label: "Shimmer" },
  { effect: "dot", label: "Dot" },
] as const;

export const variants = {
  Effects: () => (
    <div className="relative w-full max-w-md overflow-hidden rounded-(--card-radius) border border-line bg-linear-to-br from-primary/15 via-chart-2/12 to-chart-3/16 p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-8 size-36 rounded-full bg-primary/25 blur-2xl"
      />
      <div className="relative grid gap-3 sm:grid-cols-2">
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
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"none"',
    description: "Optional material surface effect modifier.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description: "Disables interaction.",
  },
];
