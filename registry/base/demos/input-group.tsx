import * as React from "react";

import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@/registry/base/ui/input-group";
import { ArrowUp, Check, Copy, CreditCard, Mail, Paperclip, Search } from "@/registry/core/lib/icons";

function InviteLink() {
  const [copied, setCopied] = React.useState(false);
  return (
    <InputGroup>
      <InputGroupInput id="ig-link" readOnly defaultValue="lumen.app/join/8f21c0" />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          aria-label={copied ? "Copied" : "Copy the link"}
          onClick={() => setCopied(true)}
        >
          {copied ? <Check /> : <Copy />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

export default function InputGroupDemo() {
  return (
    <div className="grid w-full max-w-sm gap-6">
      <Field>
        <FieldLabel htmlFor="ig-site">Website</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput id="ig-site" placeholder="atelier-lumen.com" />
        </InputGroup>
      </Field>
      <Field>
        <FieldLabel htmlFor="ig-link">Invite link</FieldLabel>
        <InviteLink />
        <FieldDescription>Anyone with it can join as a guest.</FieldDescription>
      </Field>
    </div>
  );
}

export const variants = {
  "Icons and units": () => (
    <div className="grid w-full max-w-sm gap-3">
      <InputGroup>
        <InputGroupInput aria-label="Search invoices" defaultValue="lumen" />
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupAddon align="inline-end">12 results</InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupInput aria-label="Email" type="email" placeholder="you@example.com" />
        <InputGroupAddon>
          <Mail />
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupInput aria-label="Weight" inputMode="decimal" defaultValue="2.4" className="tabular-nums" />
        <InputGroupAddon align="inline-end">kg</InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupInput aria-label="Card number" aria-invalid defaultValue="4242 4242" className="tabular-nums" />
        <InputGroupAddon>
          <CreditCard />
        </InputGroupAddon>
      </InputGroup>
      <InputGroup data-disabled="true">
        <InputGroupInput aria-label="Subdomain" disabled defaultValue="lumen" />
        <InputGroupAddon align="inline-end">.bibz.app</InputGroupAddon>
      </InputGroup>
    </div>
  ),
  Sizes: () => (
    <div className="grid w-full max-w-sm gap-3">
      {(["sm", "default", "lg"] as const).map((size) => (
        <InputGroup key={size} size={size}>
          <InputGroupInput aria-label={`Promo code, ${size}`} placeholder="Promo code" />
          <InputGroupAddon align="inline-end">
            <InputGroupButton variant="secondary">Apply</InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      ))}
    </div>
  ),
  Textarea: () => (
    <InputGroup className="max-w-sm">
      <InputGroupTextarea aria-label="Message" placeholder="Reply to Grace…" />
      <InputGroupAddon align="block-end">
        <InputGroupButton size="icon-xs" aria-label="Attach a file" className="-ml-1">
          <Paperclip />
        </InputGroupButton>
        <InputGroupText className="text-xs">Enter to send</InputGroupText>
        <InputGroupButton variant="default" size="icon-xs" className="ml-auto" aria-label="Send">
          <ArrowUp />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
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
    name: "align",
    type: '"inline-start" | "inline-end" | "block-start" | "block-end"',
    default: '"inline-start"',
    description: "On InputGroupAddon.",
  },
];
