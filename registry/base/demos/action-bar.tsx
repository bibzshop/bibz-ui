import * as React from "react";
import { ActionBar, ActionBarSeparator } from "@/registry/base/ui/action-bar";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { Archive, Tag, Trash2 } from "@/registry/core/lib/icons";

const INVOICES = [
  { id: "INV-0142", customer: "Northwind", amount: "$1,240.00" },
  { id: "INV-0141", customer: "Halden Labs", amount: "$320.00" },
  { id: "INV-0140", customer: "Orbit Studio", amount: "$2,075.50" },
  { id: "INV-0139", customer: "Fieldnote", amount: "$96.00" },
  { id: "INV-0138", customer: "Paper & Salt", amount: "$540.00" },
];

export default function ActionBarDemo() {
  const [rows, setRows] = React.useState(INVOICES);
  const [selected, setSelected] = React.useState<string[]>(["INV-0141", "INV-0140"]);
  const remove = () => {
    setRows((all) => all.filter((row) => !selected.includes(row.id)));
    setSelected([]);
  };
  return (
    <div className="relative w-full max-w-md overflow-hidden rounded-(--card-radius) border border-line bg-card pb-16 text-left">
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.id}>
            <label
              htmlFor={row.id}
              className="flex h-11 items-center gap-3 px-4 text-sm transition-colors duration-fast hover:bg-accent/60 has-data-[state=checked]:bg-selected has-data-[state=checked]:text-selected-foreground"
            >
              <Checkbox
                id={row.id}
                checked={selected.includes(row.id)}
                onCheckedChange={(on) =>
                  setSelected((all) => (on === true ? [...all, row.id] : all.filter((id) => id !== row.id)))
                }
              />
              <span className="min-w-0 flex-1 truncate">{row.customer}</span>
              <span className="text-muted-foreground tabular-nums">{row.amount}</span>
            </label>
          </li>
        ))}
        {rows.length === 0 ? (
          <li className="flex flex-col items-center gap-3 py-12 text-sm text-muted-foreground">
            No invoices left.
            <Button size="sm" variant="outline" onClick={() => setRows(INVOICES)}>
              Bring them back
            </Button>
          </li>
        ) : null}
      </ul>
      <ActionBar position="absolute" count={selected.length} onClear={() => setSelected([])}>
        <Button size="sm" variant="ghost" onClick={remove}>
          <Archive /> Archive
        </Button>
        <Button size="sm" variant="ghost" className="max-sm:hidden" onClick={() => setSelected([])}>
          <Tag /> Label
        </Button>
        <ActionBarSeparator />
        <Button size="icon-sm" variant="ghost" aria-label="Delete" onClick={remove}>
          <Trash2 />
        </Button>
      </ActionBar>
    </div>
  );
}

export const variants = {
  "In the flow": () => (
    <ActionBar
      position="static"
      count={12}
      labels={{ selected: (count) => `${count} photos`, toolbar: "Photo actions" }}
    >
      <Button size="sm">Download</Button>
      <Button size="sm" variant="ghost">
        Share
      </Button>
    </ActionBar>
  ),
};

export const props = [
  { name: "count", type: "number", description: "How many things are selected; the bar shows above zero." },
  {
    name: "onClear",
    type: "() => void",
    description: "Empties the selection: the cross and Escape. Without it, no cross.",
  },
  { name: "open", type: "boolean", default: "count > 0", description: "Decide yourself when it shows." },
  {
    name: "position",
    type: '"fixed" | "absolute" | "static"',
    default: '"fixed"',
    description: "At the bottom of the window, of the nearest positioned parent, or in the flow.",
  },
  {
    name: "closeOnEscape",
    type: "boolean",
    default: "true",
    description: "An open menu or dialog keeps the key for itself.",
  },
  {
    name: "labels",
    type: "{ selected(count), clear, toolbar }",
    description: "The words, English by default. The count is announced to screen readers.",
  },
  { name: "ActionBarSeparator", type: "part", description: "A hairline between groups of actions." },
];
