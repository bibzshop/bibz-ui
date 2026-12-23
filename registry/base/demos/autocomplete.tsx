import * as React from "react";

import { Autocomplete, type AutocompleteOption } from "@/registry/base/ui/autocomplete";
import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";

const tags = [
  "accessibility",
  "animation",
  "api",
  "authentication",
  "components",
  "design-system",
  "forms",
  "performance",
  "testing",
  "theming",
];

const people: AutocompleteOption[] = [
  { value: "ada@acme.dev", label: "Ada Lovelace — ada@acme.dev" },
  { value: "alan@acme.dev", label: "Alan Turing — alan@acme.dev" },
  { value: "grace@acme.dev", label: "Grace Hopper — grace@acme.dev" },
  { value: "linus@acme.dev", label: "Linus Torvalds — linus@acme.dev", disabled: true },
  { value: "margaret@acme.dev", label: "Margaret Hamilton — margaret@acme.dev" },
];

const cities = [
  "Paris",
  "Lyon",
  "Marseille",
  "Toulouse",
  "Nice",
  "Nantes",
  "Strasbourg",
  "Bordeaux",
  "Lille",
  "Rennes",
];

export default function AutocompleteDemo() {
  const [value, setValue] = React.useState("");
  return (
    <Field className="w-72">
      <FieldLabel htmlFor="autocomplete-tag">Tag</FieldLabel>
      <Autocomplete
        id="autocomplete-tag"
        items={tags}
        value={value}
        onValueChange={setValue}
        placeholder="e.g. forms"
        emptyLabel="No tag yet: yours will be new."
      />
      <FieldDescription>Any text works; suggestions only fill it in.</FieldDescription>
    </Field>
  );
}

export const variants = {
  "Value and label": () => (
    <div className="w-80">
      <Autocomplete label="Invite by email" items={people} placeholder="name@company.com" />
    </div>
  ),
  Async: () => {
    const [items, setItems] = React.useState<string[]>([]);
    const [loading, setLoading] = React.useState(false);
    const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
    React.useEffect(() => () => clearTimeout(timer.current), []);
    const search = (text: string) => {
      setLoading(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const q = text.trim().toLowerCase();
        setItems(q ? cities.filter((city) => city.toLowerCase().startsWith(q)) : []);
        setLoading(false);
      }, 500);
    };
    return (
      <div className="w-72">
        <Autocomplete
          label="City"
          placeholder="Start typing a city…"
          items={items}
          onSearchChange={search}
          loading={loading}
          emptyLabel="No city starts like that."
        />
      </div>
    );
  },
  Disabled: () => (
    <div className="w-72">
      <Autocomplete label="Tag" items={tags} defaultValue="theming" disabled />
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
    name: "items",
    type: "(string | { value, label?, disabled? })[]",
    description: "The suggestions; `value` is the text filled in, `label` what the list shows.",
  },
  { name: "value / defaultValue", type: "string", default: '""', description: "The text in the field." },
  {
    name: "onValueChange",
    type: "(value: string) => void",
    description: "Runs on typing and when a suggestion is chosen.",
  },
  {
    name: "onSearchChange",
    type: "(text: string) => void",
    description: "Suggestions fetched by the app: local filtering turns off.",
  },
  {
    name: "loading / loadingLabel",
    type: "boolean / ReactNode",
    description: "Shown in the list while suggestions load.",
  },
  { name: "emptyLabel", type: "ReactNode", default: '"No suggestions."', description: "Shown when nothing matches." },
  { name: "label", type: "string", description: "Accessible name when no visible label points at the field." },
  {
    name: "placeholder / name / id / disabled",
    type: "—",
    description: "As on a native input; `name` submits the text.",
  },
  { name: "effect", type: "EffectProp", description: "Material surface effect modifier." },
];
