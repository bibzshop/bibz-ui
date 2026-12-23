import * as React from "react";

import { Field, FieldDescription, FieldTitle } from "@/registry/base/ui/field";
import { MultiSelect } from "@/registry/base/ui/multi-select";

const languages = ["TypeScript", "Rust", "Go", "Python", "Swift", "Kotlin", "Elixir", "Ruby", "Zig", "OCaml"].map(
  (l) => ({ value: l.toLowerCase(), label: l }),
);

export default function MultiSelectDemo() {
  const [value, setValue] = React.useState<string[]>(["typescript", "rust"]);
  return (
    <Field className="w-full max-w-sm">
      <FieldTitle>Languages you ship</FieldTitle>
      <MultiSelect label="Languages" options={languages} value={value} onValueChange={setValue} />
      <FieldDescription>We match you with reviewers who read them.</FieldDescription>
    </Field>
  );
}

export const variants = {
  "A few options": () => {
    const [value, setValue] = React.useState<string[]>(["mon", "thu"]);
    return (
      <MultiSelect
        label="Delivery days"
        options={["Mon", "Tue", "Wed", "Thu", "Fri"].map((day) => ({ value: day.toLowerCase(), label: day }))}
        value={value}
        onValueChange={setValue}
      />
    );
  },
  "Free entry": () => {
    const [value, setValue] = React.useState<string[]>(["urgent"]);
    return (
      <div className="w-80">
        <MultiSelect
          label="Tags"
          options={[{ value: "urgent", label: "urgent" }]}
          value={value}
          onValueChange={setValue}
          allowCustom
          placeholder="Add a tag…"
        />
      </div>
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
  { name: "label", type: "string", description: "Required accessible name." },
  { name: "options", type: "{ value, label, disabled? }[]" },
  { name: "value / onValueChange", type: "string[] / (value: string[]) => void" },
  {
    name: "mode",
    type: '"auto" | "chips" | "combobox"',
    default: '"auto"',
    description: "auto: chips up to 8 options.",
  },
  { name: "allowCustom", type: "boolean", default: "false", description: "Enter adds a typed value." },
];
