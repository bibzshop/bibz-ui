import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import {
  ColorPicker,
  ColorPickerContent,
  ColorPickerPanel,
  ColorPickerTrigger,
  hexToOklch,
} from "@/registry/base/ui/color-picker";
import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";

export default function ColorPickerDemo() {
  const [color, setColor] = React.useState("#3b82f6");
  const { l, c, h } = hexToOklch(color);
  const stage = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  // Shown open, except in a copy that is hidden or inert (the catalogue's miniatures).
  React.useEffect(() => {
    if (stage.current?.offsetParent && !stage.current.closest("[inert]")) setOpen(true);
  }, []);
  return (
    <div ref={stage} className="flex h-[27rem] w-full items-start justify-center">
      <Field className="w-56">
        <FieldLabel htmlFor="color-accent">Accent</FieldLabel>
        <ColorPicker open={open} onOpenChange={setOpen} value={color} onValueChange={setColor}>
          <ColorPickerTrigger id="color-accent" />
          <ColorPickerContent />
        </ColorPicker>
        <FieldDescription className="font-mono text-xs">
          L {l.toFixed(2)} · C {c.toFixed(2)} · H {Math.round(h)}
        </FieldDescription>
      </Field>
    </div>
  );
}

export const variants = {
  Inline: () => (
    <div className="w-72 rounded-(--card-radius) border p-3">
      <ColorPicker defaultValue="#22c55e" defaultFormat="oklch">
        <ColorPickerPanel />
      </ColorPicker>
    </div>
  ),
  "Own swatches": () => (
    <div className="w-56">
      <ColorPicker
        label="Label colour"
        defaultValue="#a3a3a3"
        swatches={["#a3a3a3", "#f87171", "#fbbf24", "#34d399", "#60a5fa"]}
      />
    </div>
  ),
  "Own trigger": () => {
    const [color, setColor] = React.useState("#ec4899");
    return (
      <ColorPicker value={color} onValueChange={setColor}>
        <ColorPickerTrigger asChild>
          <Button variant="outline">
            <span className="size-4 rounded-full border border-line" style={{ background: color }} />
            Highlight
          </Button>
        </ColorPickerTrigger>
        <ColorPickerContent />
      </ColorPicker>
    );
  },
};

export const props = [
  {
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  { name: "value / defaultValue / onValueChange", type: "string", description: "Hex (#rrggbb) in and out." },
  { name: "swatches", type: "string[]", description: "Hex colours under the picker." },
  {
    name: "format / defaultFormat",
    type: '"hex" | "oklch"',
    default: '"hex"',
    description: "What the field and trigger show; both formats can be typed.",
  },
  { name: "label", type: "string", description: "Accessible name of the trigger." },
  { name: "name", type: "string", description: "A hidden input with the hex." },
  { name: "disabled", type: "boolean", default: "false" },
];
