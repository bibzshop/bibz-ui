import * as React from "react";

import { SearchInput } from "@/registry/base/ui/search-input";

const fruits = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape", "Kiwi", "Mango", "Peach", "Pear"];

export default function SearchInputDemo() {
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [shown, setShown] = React.useState(fruits);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="grid w-full max-w-72 gap-3">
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
      <p className="text-xs text-muted-foreground">
        {shown.length} result{shown.length === 1 ? "" : "s"}
        {query ? ` for "${query}"` : ""}: {shown.join(", ")}
      </p>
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
