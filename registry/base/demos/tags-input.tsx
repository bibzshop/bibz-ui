import * as React from "react";

import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";
import { TagsInput } from "@/registry/base/ui/tags-input";

const topics = ["react", "radix", "tailwind", "typescript", "vite", "vitest", "design-systems", "accessibility"];

export default function TagsInputDemo() {
  const [tags, setTags] = React.useState(["react", "tailwind"]);
  return (
    <Field className="w-80">
      <FieldLabel htmlFor="tags-topics">Topics</FieldLabel>
      <TagsInput id="tags-topics" value={tags} onValueChange={setTags} suggestions={topics} max={5} />
      <FieldDescription>Enter or comma to add, Backspace to remove. Five at most.</FieldDescription>
    </Field>
  );
}

export const variants = {
  "Emails, validated": () => (
    <div className="w-80">
      <TagsInput
        label="Recipients"
        placeholder="name@example.com"
        defaultValue={["ada@example.com"]}
        delimiters={[",", " ", ";"]}
        validate={(tag) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tag) ? undefined : `"${tag}" is not an email.`)}
        addOnBlur
      />
    </div>
  ),
  "Paste a list": () => (
    <div className="w-80">
      <TagsInput label="Keywords" placeholder="Paste: one, two, three" />
    </div>
  ),
  Disabled: () => (
    <div className="w-80">
      <TagsInput label="Tags" defaultValue={["locked", "read-only"]} disabled />
    </div>
  ),
};

export const props = [
  { name: "value / defaultValue / onValueChange", type: "string[]" },
  { name: "suggestions", type: "string[]", description: "A list under the field, filtered by what is typed." },
  { name: "max", type: "number" },
  {
    name: "validate",
    type: "(tag, tags) => string | undefined",
    description: "Return a message to refuse the tag.",
  },
  { name: "delimiters", type: "string[]", default: '[","]', description: "Enter always adds; paste splits on them." },
  { name: "caseSensitive", type: "boolean", default: "false", description: "For duplicates." },
  { name: "addOnBlur", type: "boolean", default: "false" },
  { name: "label", type: "string", description: "Accessible name of the input." },
  { name: "messages", type: "{ duplicate?(tag), max?(max) }", description: "The refusal texts." },
];
