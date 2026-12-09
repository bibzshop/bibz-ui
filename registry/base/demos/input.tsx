import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";

export default function InputDemo() {
  return (
    <div className="grid w-full max-w-sm gap-2">
      <Label htmlFor="input-email">Email</Label>
      <Input id="input-email" type="email" placeholder="you@example.com" />
    </div>
  );
}

export const variants = {
  Variants: () => (
    <div className="grid w-full max-w-sm gap-5">
      <div className="grid gap-1.5">
        <Label htmlFor="input-v-default">Default</Label>
        <Input id="input-v-default" variant="default" placeholder="Standard bordered field" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="input-v-filled">Filled</Label>
        <Input id="input-v-filled" variant="filled" placeholder="Soft filled surface" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="input-v-underline">Underline</Label>
        <Input id="input-v-underline" variant="underline" placeholder="Minimal hairline underline" />
      </div>
    </div>
  ),
  Effects: () => (
    <div className="relative w-full max-w-md overflow-hidden rounded-(--card-radius) border border-line bg-linear-to-br from-primary/15 via-chart-2/12 to-chart-3/16 p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-8 size-36 rounded-full bg-primary/25 blur-2xl"
      />
      <div className="relative grid gap-3">
        <Input effect="glass" placeholder="Glass frosted field" />
        <Input effect="dither" placeholder="Dither halftone field" />
        <Input effect="afterglow" placeholder="Afterglow focus aura" />
        <Input effect="grainient" placeholder="Grainient living surface" />
        <Input effect="dot" placeholder="Dot matrix field" />
      </div>
    </div>
  ),
  Disabled: () => <Input disabled placeholder="Disabled" className="max-w-sm" />,
  Invalid: () => (
    <div className="grid w-full max-w-sm gap-4">
      <Input aria-invalid defaultValue="not an email" />
      <Input variant="underline" aria-invalid defaultValue="invalid-handle" />
    </div>
  ),
  File: () => <Input type="file" className="max-w-sm" />,
};

export const props = [
  {
    name: "variant",
    type: '"default" | "filled" | "underline"',
    default: '"default"',
    description: "Visual field container treatment.",
  },
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"none"',
    description: "Optional material surface effect modifier.",
  },
  {
    name: "type",
    type: "HTMLInputTypeAttribute",
    default: '"text"',
    description: "Native HTML input type.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description: "Disables editing and pointer events.",
  },
];
