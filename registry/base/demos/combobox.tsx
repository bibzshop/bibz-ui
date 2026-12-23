import * as React from "react";

import { Combobox, type ComboboxOption } from "@/registry/base/ui/combobox";
import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";

const frameworks: ComboboxOption[] = [
  { value: "next", label: "Next.js" },
  { value: "remix", label: "Remix" },
  { value: "astro", label: "Astro" },
  { value: "svelte", label: "SvelteKit" },
  { value: "nuxt", label: "Nuxt" },
  { value: "gatsby", label: "Gatsby", disabled: true },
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

export default function ComboboxDemo() {
  const [value, setValue] = React.useState<string | null>("astro");
  return (
    <Field className="w-72">
      <FieldLabel htmlFor="combobox-framework">Framework</FieldLabel>
      <Combobox id="combobox-framework" options={frameworks} value={value} onValueChange={setValue} />
      <FieldDescription>Type to filter, arrows to move, Enter to pick.</FieldDescription>
    </Field>
  );
}

export const variants = {
  Async: () => {
    const [value, setValue] = React.useState<string | null>(null);
    const [options, setOptions] = React.useState<ComboboxOption[]>([]);
    const [loading, setLoading] = React.useState(false);
    const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
    React.useEffect(() => () => clearTimeout(timer.current), []);
    const search = (query: string) => {
      setLoading(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const q = query.trim().toLowerCase();
        setOptions(
          cities.filter((c) => c.toLowerCase().includes(q)).map((c) => ({ value: c.toLowerCase(), label: c })),
        );
        setLoading(false);
      }, 600);
    };
    return (
      <div className="w-72">
        <Combobox
          label="City"
          placeholder="Search a city…"
          options={options}
          value={value}
          onValueChange={setValue}
          onSearchChange={search}
          loading={loading}
          emptyLabel="Type to search cities."
        />
      </div>
    );
  },
  Creatable: () => {
    const [options, setOptions] = React.useState<ComboboxOption[]>([
      { value: "bug", label: "bug" },
      { value: "feature", label: "feature" },
    ]);
    const [value, setValue] = React.useState<string | null>(null);
    return (
      <div className="w-72">
        <Combobox
          label="Label"
          placeholder="Pick or create a label…"
          options={options}
          value={value}
          onValueChange={setValue}
          onCreate={(query) => setOptions((all) => [...all, { value: query, label: query }])}
        />
      </div>
    );
  },
  Disabled: () => (
    <div className="w-72">
      <Combobox label="Framework" options={frameworks} defaultValue="next" disabled />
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
  { name: "options", type: "{ value, label, disabled? }[]" },
  { name: "value / defaultValue / onValueChange", type: "string | null", description: "null when nothing is chosen." },
  { name: "label", type: "string", description: "Accessible name when no visible label points at the field." },
  { name: "clearable", type: "boolean", default: "true" },
  {
    name: "onSearchChange / loading",
    type: "(query: string) => void / boolean",
    description: "Async options: the app filters, the list shows a spinner.",
  },
  { name: "onCreate", type: "(query: string) => void", description: 'Offers "Create …" for an unknown value.' },
  { name: "placeholder / emptyLabel", type: "string / ReactNode" },
  { name: "name", type: "string", description: "A hidden input for native form posts." },
];
