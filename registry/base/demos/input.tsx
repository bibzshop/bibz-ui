import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";

export default function InputDemo() {
  return (
    <div className="grid w-full max-w-sm gap-6">
      <Field>
        <FieldLabel htmlFor="input-email">Email</FieldLabel>
        <Input id="input-email" type="email" placeholder="you@example.com" aria-describedby="input-email-hint" />
        <FieldDescription id="input-email-hint">We only use it for receipts.</FieldDescription>
      </Field>
      <Field data-invalid>
        <FieldLabel htmlFor="input-handle">Handle</FieldLabel>
        <Input id="input-handle" defaultValue="ada lovelace" aria-invalid aria-describedby="input-handle-error" />
        <FieldError id="input-handle-error">Handles cannot contain spaces.</FieldError>
      </Field>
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
    <div className="grid w-full max-w-sm gap-6">
      <Field>
        <FieldLabel htmlFor="input-v-default">Default</FieldLabel>
        <Input id="input-v-default" variant="default" defaultValue="Rua do Século 41" />
      </Field>
      <Field>
        <FieldLabel htmlFor="input-v-filled">Filled</FieldLabel>
        <Input id="input-v-filled" variant="filled" defaultValue="1200-433 Lisboa" />
      </Field>
      <Field>
        <FieldLabel htmlFor="input-v-underline">Underline</FieldLabel>
        <Input id="input-v-underline" variant="underline" placeholder="Apartment, floor" />
      </Field>
    </div>
  ),
  States: () => (
    <div className="grid w-full max-w-sm gap-6">
      <Field>
        <FieldLabel htmlFor="input-s-filled">Workspace</FieldLabel>
        <Input id="input-s-filled" defaultValue="Atelier Lumen" />
      </Field>
      <Field>
        <FieldLabel htmlFor="input-s-readonly">Workspace ID</FieldLabel>
        <Input id="input-s-readonly" readOnly defaultValue="ws_8f21c0" className="tabular-nums" />
      </Field>
      <Field data-invalid>
        <FieldLabel htmlFor="input-s-invalid">Billing email</FieldLabel>
        <Input id="input-s-invalid" aria-invalid defaultValue="lumen@" aria-describedby="input-s-error" />
        <FieldError id="input-s-error">The address stops after the @.</FieldError>
      </Field>
      <Field data-disabled>
        <FieldLabel htmlFor="input-s-disabled">Custom domain</FieldLabel>
        <Input id="input-s-disabled" disabled placeholder="On the Team plan" />
      </Field>
    </div>
  ),
  Effects: () => (
    <div className="w-full max-w-md rounded-(--card-radius) border border-line bg-surface-sunken/70 p-5">
      <div className="grid gap-5">
        <Field>
          <FieldLabel htmlFor="input-fx-glass">Glass</FieldLabel>
          <Input id="input-fx-glass" effect="glass" placeholder="Frosted translucent field" />
        </Field>
        <Field>
          <FieldLabel htmlFor="input-fx-afterglow">Afterglow</FieldLabel>
          <Input id="input-fx-afterglow" effect="afterglow" placeholder="A hairline glow on hover and focus" />
        </Field>
      </div>
    </div>
  ),
  File: () => (
    <Field className="w-full max-w-sm">
      <FieldLabel htmlFor="input-file">Proof of address</FieldLabel>
      <Input id="input-file" type="file" aria-describedby="input-file-hint" />
      <FieldDescription id="input-file-hint">A PDF or a photo, 10 MB at most.</FieldDescription>
    </Field>
  ),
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
