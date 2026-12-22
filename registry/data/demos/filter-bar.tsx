"use client";

import * as React from "react";

import { Calendar, CircleDot, FileText, Hash, Tag, ToggleLeft, User } from "@/registry/core/lib/icons";
import {
  FilterBar,
  FilterBarViews,
  type FilterCondition,
  type FilterField,
  type FilterView,
  filterItems,
} from "@/registry/data/ui/filter-bar/filter-bar";

export const layout = "padded";

interface Invoice {
  id: string;
  client: string;
  status: "draft" | "sent" | "paid" | "late";
  owner: string;
  amount: number;
  due: string;
  recurring: boolean;
}

const INVOICES: Invoice[] = [
  {
    id: "INV-204",
    client: "Northwind",
    status: "late",
    owner: "maya",
    amount: 4200,
    due: "2026-11-28",
    recurring: true,
  },
  {
    id: "INV-205",
    client: "Acme Studio",
    status: "paid",
    owner: "noah",
    amount: 860,
    due: "2026-12-02",
    recurring: false,
  },
  {
    id: "INV-206",
    client: "Lumen Labs",
    status: "sent",
    owner: "maya",
    amount: 12500,
    due: "2026-12-18",
    recurring: true,
  },
  {
    id: "INV-207",
    client: "Fabrikam",
    status: "late",
    owner: "ines",
    amount: 1980,
    due: "2026-12-04",
    recurring: false,
  },
  {
    id: "INV-208",
    client: "Orbit Coffee",
    status: "draft",
    owner: "noah",
    amount: 540,
    due: "2027-01-10",
    recurring: true,
  },
  {
    id: "INV-209",
    client: "Paper & Co",
    status: "sent",
    owner: "ines",
    amount: 3150,
    due: "2026-12-22",
    recurring: false,
  },
  {
    id: "INV-210",
    client: "Northwind",
    status: "paid",
    owner: "maya",
    amount: 4200,
    due: "2026-10-28",
    recurring: true,
  },
  {
    id: "INV-211",
    client: "Tailspin",
    status: "sent",
    owner: "noah",
    amount: 7300,
    due: "2027-01-05",
    recurring: false,
  },
];

const STATUS = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "paid", label: "Paid" },
  { value: "late", label: "Late" },
];
const OWNERS = [
  { value: "maya", label: "Maya Chen" },
  { value: "noah", label: "Noah Weber" },
  { value: "ines", label: "Ines Costa" },
];

const FIELDS: FilterField<Invoice>[] = [
  { id: "status", label: "Status", type: "select", icon: <CircleDot />, options: STATUS },
  { id: "client", label: "Client", type: "text", icon: <FileText />, placeholder: "Northwind" },
  { id: "owner", label: "Owner", type: "select", icon: <User />, options: OWNERS },
  { id: "amount", label: "Amount", type: "number", icon: <Hash />, unit: "€", placeholder: "1000" },
  { id: "due", label: "Due date", type: "date", icon: <Calendar /> },
  { id: "recurring", label: "Recurring", type: "boolean", icon: <ToggleLeft /> },
];

const TO_CHASE: FilterCondition[] = [
  { id: "a", field: "status", operator: "any_of", value: ["sent", "late"] },
  { id: "b", field: "amount", operator: "gte", value: 1000 },
];

const VIEWS: FilterView[] = [
  { id: "chase", label: "To chase", filters: TO_CHASE },
  {
    id: "december",
    label: "Due in December",
    filters: [{ id: "c", field: "due", operator: "between", value: ["2026-12-01", "2026-12-31"] }],
  },
];

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const day = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

function Results({ rows }: { rows: Invoice[] }) {
  if (!rows.length)
    return <p className="py-10 text-center text-sm text-muted-foreground">No invoice meets these filters.</p>;
  return (
    <ul className="divide-y divide-line text-sm" aria-label="Invoices">
      {rows.map((row) => (
        <li key={row.id} className="flex h-10 items-center gap-3">
          <span className="w-16 shrink-0 text-xs text-muted-foreground tabular-nums">{row.id}</span>
          <span className="min-w-0 flex-1 truncate font-medium">{row.client}</span>
          <span className="w-12 shrink-0 text-muted-foreground">
            {STATUS.find((s) => s.value === row.status)?.label}
          </span>
          <span className="w-28 shrink-0 text-end text-muted-foreground tabular-nums max-sm:hidden">
            {day(row.due)}
          </span>
          <span className="w-16 shrink-0 text-end tabular-nums">{money.format(row.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function FilterBarDemo() {
  const [filters, setFilters] = React.useState<FilterCondition[]>(TO_CHASE);
  const [views, setViews] = React.useState(VIEWS);
  const rows = filterItems(INVOICES, filters, FIELDS);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-3">
      <FilterBar
        fields={FIELDS}
        value={filters}
        onValueChange={setFilters}
        views={
          <FilterBarViews
            views={views}
            onSave={(label, saved) => setViews((list) => [...list, { id: label, label, filters: saved }])}
          />
        }
      >
        <span className="ms-auto text-xs text-muted-foreground tabular-nums">
          {rows.length} of {INVOICES.length}
        </span>
      </FilterBar>
      <div className="rounded-(--card-radius) border border-line bg-card px-3 text-card-foreground">
        <Results rows={rows} />
      </div>
    </div>
  );
}

export const variants = {
  Empty: () => <FilterBar fields={FIELDS} />,
  EveryFieldType: () => (
    <FilterBar
      fields={FIELDS}
      defaultValue={[
        { id: "1", field: "status", operator: "none_of", value: ["draft", "paid"] },
        { id: "2", field: "client", operator: "contains", value: "north" },
        { id: "3", field: "amount", operator: "between", value: [500, 5000] },
        { id: "4", field: "due", operator: "before", value: "2026-12-31" },
        { id: "5", field: "recurring", operator: "is", value: true },
        { id: "6", field: "owner", operator: "empty", value: null },
      ]}
    />
  ),
  FewOperators: () => (
    <FilterBar
      fields={[
        { id: "status", label: "Status", type: "select", icon: <CircleDot />, options: STATUS, operators: ["any_of"] },
        { id: "label", label: "Label", type: "text", icon: <Tag />, operators: ["contains"] },
      ]}
      defaultValue={[{ id: "1", field: "status", operator: "any_of", value: ["late"] }]}
    />
  ),
  Disabled: () => <FilterBar fields={FIELDS} value={TO_CHASE} disabled />,
};

export const props = [
  {
    name: "fields",
    type: "FilterField<T>[]",
    required: true,
    description:
      '`{ id, label, type, icon?, options?, operators?, unit?, placeholder?, getValue? }`. `type` is `"text"`, `"number"`, `"date"`, `"select"` or `"boolean"`; `operators` narrows what the chip offers.',
  },
  {
    name: "value / defaultValue",
    type: "FilterCondition[]",
    default: "[]",
    description: "The conditions, controlled or not: `{ id, field, operator, value }`. Dates are `YYYY-MM-DD`.",
  },
  {
    name: "onValueChange",
    type: "(filters: FilterCondition[]) => void",
    description: "Every change: added, edited, removed, cleared, or a view applied.",
  },
  {
    name: "views",
    type: "ReactNode",
    description: "A slot before the chips, for `FilterBarViews` or a switcher of your own.",
  },
  {
    name: "children",
    type: "ReactNode",
    description: "After the chips: a result count, a sort menu.",
  },
  {
    name: "locale",
    type: "string",
    default: '"en-US"',
    description: "Dates and numbers in the chips, names and first day of the week in the calendar.",
  },
  {
    name: "labels",
    type: "Partial<FilterBarLabels>",
    description: "Every word the bar says, operators included.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description: "Shows the conditions without letting them change.",
  },
  {
    name: "FilterBarViews",
    type: "component",
    description:
      "`views` (`{ id, label, filters }[]`), `onSave(label, filters)` to offer “Save view”, `onViewChange`. The active view is the one whose filters are the current ones.",
  },
  {
    name: "filterItems",
    type: "(items, filters, fields) => T[]",
    description: "Runs the conditions on an array. An incomplete condition filters nothing.",
  },
];
