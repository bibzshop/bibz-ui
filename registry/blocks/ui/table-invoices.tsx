"use client";
/**
 * Table invoices — invoices in server mode: the table asks `fetchInvoices`
 * for one page per search, sort, filter or page change (a fake API with
 * latency here; swap in yours), amounts in their currency, status tabs over
 * a status filter, totals by status on top.
 *
 *   <TableInvoices fetcher={(q, { signal }) => api.invoices(gridQueryToParams(q), signal)} />
 */
import * as React from "react";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DataTable, type DataTableVariant } from "@/registry/data/ui/data-table/data-table";
import { defineGrid, type GridQuery, type Paginated } from "@/registry/data/ui/data-table/types";

// ── Data ────────────────────────────────────────────────────────────────────

export type InvoiceStatus = "draft" | "open" | "overdue" | "paid" | "void";

export interface Invoice {
  id: string;
  number: string;
  customer: string;
  amount: number;
  status: InvoiceStatus;
  /** ISO dates. */
  issuedAt: string;
  dueAt: string;
}

const CUSTOMERS = [
  "Acme Robotics",
  "Harbor Bank",
  "Northwind Foods",
  "Atlas Insurance",
  "Lumen Studio",
  "Pine & Co",
  "Fjord Outdoor",
  "Kestrel Logistics",
];
const CYCLE: InvoiceStatus[] = ["paid", "paid", "open", "paid", "overdue", "paid", "draft", "open", "paid", "void"];

const INVOICES: Invoice[] = Array.from({ length: 236 }, (_, i) => {
  const issued = new Date(Date.UTC(2026, 11, 8 - i * 2));
  const planned = i < 2 ? "draft" : CYCLE[i % CYCLE.length]!;
  const status = planned === "overdue" && i < 11 ? "open" : planned;
  return {
    id: `inv-${i + 1}`,
    number: `INV-${String(2400 - i).padStart(5, "0")}`,
    customer: CUSTOMERS[(i * 3) % CUSTOMERS.length]!,
    amount: 180 + ((i * 7919) % 12_000) + (i % 3) * 0.5,
    status,
    issuedAt: issued.toISOString(),
    dueAt: new Date(issued.getTime() + 30 * 86_400_000).toISOString(),
  };
});

/** A stand-in for your API: filters, sorts and pages on the "server", after a delay. */
async function fakeInvoiceApi(q: GridQuery, signal: AbortSignal): Promise<Paginated<Invoice>> {
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, 350);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("aborted", "AbortError"));
    });
  });
  const search = q.search.toLowerCase();
  let rows = INVOICES.filter(
    (r) =>
      (!search || r.customer.toLowerCase().includes(search) || r.number.toLowerCase().includes(search)) &&
      Object.entries(q.filters).every(([k, v]) => !v || String(r[k as keyof Invoice]) === v),
  );
  if (q.sort) {
    const { id, desc } = q.sort;
    rows = [...rows].sort((a, b) => {
      const x = a[id as keyof Invoice];
      const y = b[id as keyof Invoice];
      return (x < y ? -1 : x > y ? 1 : 0) * (desc ? -1 : 1);
    });
  }
  return { rows: rows.slice(q.page * q.pageSize, (q.page + 1) * q.pageSize), total: rows.length };
}

// ── Presentation ────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft", color: "grey" },
  { value: "open", label: "Open", color: "blue" },
  { value: "overdue", label: "Overdue", color: "red" },
  { value: "paid", label: "Paid", color: "green" },
  { value: "void", label: "Void", color: "grey" },
] as const;

const profile = defineGrid<Invoice>({
  id: "invoices",
  columns: {
    number: { type: "text", label: "Invoice", sort: true, search: true, hideable: false, width: 130 },
    customer: { type: "text", label: "Customer", sort: true, search: true },
    status: { type: "enum", label: "Status", sort: true, filter: true, options: STATUS_OPTIONS },
    amount: { type: "number", label: "Amount", sort: true, precision: 2, unit: "EUR", align: "right" },
    issuedAt: { type: "date", label: "Issued", sort: true },
    dueAt: { type: "date", label: "Due", sort: true },
  },
  defaultSort: { id: "issuedAt", desc: true },
  rowColor: (r) => (r.status === "overdue" ? "red" : null),
  pageSize: 10,
});

const money = new Intl.NumberFormat("en", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const TABS: { status: InvoiceStatus | ""; label: string }[] = [
  { status: "", label: "All" },
  { status: "open", label: "Open" },
  { status: "overdue", label: "Overdue" },
  { status: "paid", label: "Paid" },
  { status: "draft", label: "Drafts" },
];

export interface TableInvoicesProps {
  fetcher?: (q: GridQuery, opts: { readonly signal: AbortSignal }) => Promise<Paginated<Invoice>>;
  /** Totals by status for the summary; default computed from the fixtures. */
  totals?: Partial<Record<InvoiceStatus, number>>;
  /** Initial active status tab. Default `""` (All). */
  defaultTab?: InvoiceStatus | "";
  /** Table framing variant. Default `"default"`. */
  variant?: DataTableVariant;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  className?: string;
}

export function TableInvoices({
  fetcher = (q, { signal }) => fakeInvoiceApi(q, signal),
  totals: given,
  defaultTab = "",
  variant = "default",
  effect = "inherit",
  className,
}: TableInvoicesProps) {
  const [tab, setTab] = React.useState<InvoiceStatus | "">(defaultTab);
  const totals = React.useMemo(() => {
    if (given) return given;
    const t: Partial<Record<InvoiceStatus, number>> = {};
    for (const r of INVOICES) t[r.status] = (t[r.status] ?? 0) + r.amount;
    return t;
  }, [given]);
  // The tab pins the status filter: wrap the fetcher so the server sees it on every query.
  const scoped = React.useCallback(
    (q: GridQuery, opts: { readonly signal: AbortSignal }) =>
      fetcher(tab ? { ...q, filters: { ...q.filters, status: tab } } : q, opts),
    [fetcher, tab],
  );
  return (
    <div data-slot="table-invoices" className={cn("flex min-w-0 flex-col gap-4", className)}>
      <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["open", "overdue", "paid", "draft"] as const).map((s) => (
          <div
            key={s}
            {...effectProps(effect)}
            className={cn(
              "rounded-(--card-radius) border border-line bg-surface-sunken/60 surface-sunken px-3 py-2 transition-colors duration-base ease-standard",
              effectClass(effect),
            )}
          >
            <dt className="text-xs text-muted-foreground capitalize">{s}</dt>
            <dd className={cn("m-0 font-semibold tabular-nums", s === "overdue" && "text-destructive")}>
              {money.format(totals[s] ?? 0)}
            </dd>
          </div>
        ))}
      </dl>
      <div role="tablist" aria-label="Invoice status" className="flex flex-wrap gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.label}
            type="button"
            role="tab"
            aria-selected={tab === t.status}
            onClick={() => setTab(t.status)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm outline-none transition-colors duration-fast ease-standard focus-visible:ring-2 focus-visible:ring-ring/50",
              tab === t.status
                ? "border-primary font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <DataTable
        profile={profile}
        fetcher={scoped}
        searchable
        variant={variant}
        effect={effect}
        labels={{ search: "Search invoices or customers…" }}
      />
    </div>
  );
}
