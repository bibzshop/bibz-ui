import { Label } from "@/registry/base/ui/label";
import { Switch } from "@/registry/base/ui/switch";

export default function SwitchDemo() {
  return (
    <div className="flex items-center gap-2.5">
      <Switch id="airplane" defaultChecked />
      <Label htmlFor="airplane">Airplane mode</Label>
    </div>
  );
}

const EFFECT_ITEMS = [
  { effect: "glass", label: "Glass track" },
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
            <Switch id={`switch-fx-${item.effect}`} effect={item.effect} defaultChecked />
            <Label htmlFor={`switch-fx-${item.effect}`}>{item.label}</Label>
          </div>
        ))}
      </div>
    </div>
  ),
  States: () => (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <Switch id="switch-off" />
        <Label htmlFor="switch-off">Unchecked</Label>
      </div>
      <div className="flex items-center gap-2.5">
        <Switch id="switch-on" defaultChecked />
        <Label htmlFor="switch-on">Checked</Label>
      </div>
      <div className="flex items-center gap-2.5">
        <Switch id="switch-disabled" disabled />
        <Label htmlFor="switch-disabled">Disabled</Label>
      </div>
      <div className="flex items-center gap-2.5">
        <Switch id="switch-disabled-on" disabled defaultChecked />
        <Label htmlFor="switch-disabled-on">Disabled checked</Label>
      </div>
    </div>
  ),
};

export const props = [
  {
    name: "checked / defaultChecked",
    type: "boolean",
    default: "false",
    description: "Controlled or initial checked state.",
  },
  {
    name: "onCheckedChange",
    type: "(checked: boolean) => void",
    description: "Called when the toggle state changes.",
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
