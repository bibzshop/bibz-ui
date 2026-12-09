import * as React from "react";

import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";
import { TagsInput, type TagsInputChipVariant } from "@/registry/base/ui/tags-input";
import type { ComponentEffect } from "@/registry/core/lib/utils";

const topics = ["react", "radix", "tailwind", "typescript", "vite", "vitest", "design-systems", "accessibility"];

export default function TagsInputDemo() {
  const [tags, setTags] = React.useState(["react", "tailwind", "motion"]);
  return (
    <Field className="w-80">
      <FieldLabel htmlFor="tags-topics">Topics</FieldLabel>
      <TagsInput id="tags-topics" value={tags} onValueChange={setTags} suggestions={topics} max={5} />
      <FieldDescription>Enter or comma to add. Backspace twice removes the last tag.</FieldDescription>
    </Field>
  );
}

export const variants = {
  Effects: () => {
    const effects: { effect: ComponentEffect; label: string; tags: string[] }[] = [
      { effect: "glass", label: "Glass", tags: ["frosted", "specular"] },
      { effect: "afterglow", label: "Afterglow", tags: ["aura", "luminous"] },
      { effect: "dither", label: "Dither", tags: ["halftone", "bayer"] },
      { effect: "grainient", label: "Grainient", tags: ["mesh", "ambient"] },
      { effect: "dot", label: "Dot", tags: ["grid", "hairline"] },
    ];
    return (
      <div className="grid w-full max-w-md gap-3">
        {effects.map(({ effect, label, tags }) => (
          <div key={effect} className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            <TagsInput label={label} effect={effect} defaultValue={tags} suggestions={topics} max={4} />
          </div>
        ))}
      </div>
    );
  },
  ChipVariants: () => {
    const chipVariants: { variant: TagsInputChipVariant; label: string }[] = [
      { variant: "default", label: "Default" },
      { variant: "soft", label: "Soft" },
      { variant: "outline", label: "Outline" },
      { variant: "pill", label: "Pill" },
    ];
    return (
      <div className="grid w-full max-w-md gap-3">
        {chipVariants.map(({ variant, label }) => (
          <div key={variant} className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            <TagsInput label={label} chipVariant={variant} defaultValue={["design", "tokens", "hairline"]} />
          </div>
        ))}
      </div>
    );
  },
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
  { name: "max", type: "number", description: "Maximum number of tags; displays a live count badge." },
  { name: "showCount", type: "boolean", default: "true (with max)", description: "Toggle the live counter badge." },
  {
    name: "chipVariant",
    type: '"default" | "soft" | "outline" | "pill"',
    default: '"default"',
    description: "Visual style for the tag chips.",
  },
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"none"',
    description: "Material surface modifier applied to the field and suggestions popover.",
  },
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
