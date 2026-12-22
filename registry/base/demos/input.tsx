import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";

export default function InputDemo() {
  return (
    <div className="grid w-full max-w-sm gap-5">
      <div className="grid gap-2">
        <Label htmlFor="input-email">Email</Label>
        <Input id="input-email" type="email" placeholder="you@example.com" aria-describedby="input-email-hint" />
        <p id="input-email-hint" className="text-sm text-muted-foreground">
          We only use it for receipts.
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="input-handle">Handle</Label>
        <Input id="input-handle" defaultValue="ada lovelace" aria-invalid aria-describedby="input-handle-error" />
        <p id="input-handle-error" className="text-sm text-destructive">
          Handles cannot contain spaces.
        </p>
      </div>
    </div>
  );
}

export const variants = {
  Sizes: () => (
    <div className="grid w-full max-w-sm gap-3">
      <Input size="sm" aria-label="Small" placeholder="Small, 32 px" />
      <Input aria-label="Default" placeholder="Default, 36 px" />
      <Input size="lg" aria-label="Large" placeholder="Large, 40 px" />
    </div>
  ),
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
    <div className="w-full max-w-md rounded-(--card-radius) border border-line bg-surface-sunken/70 p-5">
      <div className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="input-fx-glass">Glass</Label>
          <Input id="input-fx-glass" effect="glass" placeholder="Frosted translucent field" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="input-fx-afterglow">Afterglow</Label>
          <Input id="input-fx-afterglow" effect="afterglow" placeholder="Clean at rest, hairline glow on hover/focus" />
        </div>
      </div>
    </div>
  ),
  Disabled: () => <Input disabled aria-label="Workspace" placeholder="Disabled" className="max-w-sm" />,
  Invalid: () => (
    <div className="grid w-full max-w-sm gap-4">
      <Input aria-label="Email" aria-invalid defaultValue="not an email" />
      <Input variant="underline" aria-label="Handle" aria-invalid defaultValue="invalid-handle" />
    </div>
  ),
  File: () => <Input type="file" aria-label="File" className="max-w-sm" />,
};

export const props = [
  {
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  {
    name: "variant",
    type: '"default" | "filled" | "underline"',
    default: '"default"',
    description: "Visual field container treatment.",
  },
  {
    name: "effect",
    type: '"none" | "glass" | "afterglow"',
    default: '"none"',
    description: "Optional frosted glass surface or interaction-only hairline afterglow.",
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
