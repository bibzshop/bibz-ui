import * as React from "react";

import { SearchInput } from "@/registry/base/ui/search-input";

const fruits = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape", "Kiwi", "Mango"];

export default function SearchInputDemo() {
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [shown, setShown] = React.useState(fruits);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="grid w-full max-w-xs gap-3">
      <SearchInput
        aria-label="Search fruits"
        shortcut={["/"]}
        loading={loading}
        onSearch={(q) => {
          setQuery(q);
          setLoading(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            setShown(fruits.filter((f) => f.toLowerCase().includes(q.toLowerCase())));
            setLoading(false);
          }, 400);
        }}
      />
      <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
        {shown.length} result{shown.length === 1 ? "" : "s"}
        {query ? ` for "${query}"` : ""}
      </p>
      <ul className="divide-y divide-border rounded-(--card-radius) border border-line bg-surface-raised surface-raised text-sm">
        {shown.map((f) => (
          <li key={f} className="px-3 py-2">
            {f}
          </li>
        ))}
        {shown.length === 0 ? <li className="px-3 py-2 text-muted-foreground">Nothing matches.</li> : null}
      </ul>
    </div>
  );
}

export const variants = {
  "Chord shortcut": () => (
    <div className="w-full max-w-72">
      <SearchInput aria-label="Search the docs" placeholder="Search the docs…" shortcut={["mod", "shift", "F"]} />
    </div>
  ),
  Loading: () => (
    <div className="w-full max-w-72">
      <SearchInput aria-label="Search" defaultValue="invoices" loading />
    </div>
  ),
  Disabled: () => (
    <div className="w-full max-w-72">
      <SearchInput aria-label="Search" disabled />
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
  { name: "value / defaultValue / onValueChange", type: "string", description: "Every keystroke." },
  {
    name: "onSearch",
    type: "(query: string) => void",
    description: "Debounced; Enter and clear call it at once.",
  },
  { name: "debounce", type: "number", default: "300", description: "Milliseconds." },
  { name: "loading", type: "boolean", default: "false" },
  {
    name: "shortcut",
    type: "string[]",
    description: 'Key names for the hint, e.g. ["mod", "K"]; also focuses the field.',
  },
  { name: "shortcutFocus", type: "boolean", default: "true", description: "false: show the hint only." },
];
