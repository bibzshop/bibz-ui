import * as React from "react";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/base/ui/field";
import { PasswordInput, PasswordRequirements, PasswordStrength } from "@/registry/base/ui/password-input";

export default function PasswordInputDemo() {
  const [password, setPassword] = React.useState("correct horse");
  return (
    <Field className="w-72">
      <FieldLabel htmlFor="password-new">New password</FieldLabel>
      <PasswordInput
        id="password-new"
        autoComplete="new-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <PasswordStrength value={password} />
      <PasswordRequirements value={password} />
    </Field>
  );
}

export const variants = {
  Plain: () => (
    <Field className="w-72">
      <FieldLabel htmlFor="password-current">Password</FieldLabel>
      <PasswordInput id="password-current" placeholder="Your password" />
      <FieldDescription>Caps lock is off.</FieldDescription>
    </Field>
  ),
  Invalid: () => (
    <Field className="w-72" data-invalid>
      <FieldLabel htmlFor="password-wrong">Password</FieldLabel>
      <PasswordInput id="password-wrong" aria-invalid aria-describedby="password-wrong-error" defaultValue="hunter2" />
      <FieldError id="password-wrong-error">That is not it. Two tries left.</FieldError>
    </Field>
  ),
  "Strength levels": () => (
    <div className="grid w-72 gap-2">
      {["short", "longenough", "longenough12", "Longenough12!", "A much Longer passphrase 42!"].map((value) => (
        <PasswordStrength key={value} value={value} />
      ))}
    </div>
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
    name: "visible / defaultVisible / onVisibleChange",
    type: "boolean",
    default: "false",
    description: "On PasswordInput: is the text shown?",
  },
  { name: "showLabel / hideLabel", type: "string", description: "The toggle's accessible names." },
  {
    name: "value",
    type: "string",
    description: "On PasswordStrength and PasswordRequirements: the password to judge.",
  },
  { name: "score", type: "0–4", description: "On PasswordStrength: your own score (e.g. from zxcvbn)." },
  { name: "minLength", type: "number", default: "8", description: "On PasswordStrength: below it, Too short." },
  {
    name: "requirements",
    type: "{ label, test(value) }[]",
    default: "passwordRequirements()",
    description: "On PasswordRequirements.",
  },
];
