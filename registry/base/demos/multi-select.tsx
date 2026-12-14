import * as React from "react";

import { MultiSelect } from "@/registry/base/ui/multi-select";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry" },
  { value: "kiwi", label: "Kiwi", disabled: true },
];

const languages = ["TypeScript", "Rust", "Go", "Python", "Swift", "Kotlin", "Elixir", "Ruby", "Zig", "OCaml"].map(
  (l) => ({ value: l.toLowerCase(), label: l }),
);

export default function MultiSelectDemo() {
  const [value, setValue] = React.useState<string[]>(["typescript", "rust"]);
  return (
    <div className="grid w-full max-w-sm gap-2">
      <span className="text-sm leading-none font-medium">Languages you ship</span>
      <MultiSelect label="Languages" options={languages} value={value} onValueChange={setValue} />
      <p className="text-sm text-muted-foreground">Pick as many as you like.</p>
    </div>
  );
}

export const variants = {
  Combobox: () => {
    const [value, setValue] = React.useState<string[]>(["typescript", "rust"]);
    return (
      <div className="w-80">
        <MultiSelect label="Languages" options={languages} value={value} onValueChange={setValue} />
      </div>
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
