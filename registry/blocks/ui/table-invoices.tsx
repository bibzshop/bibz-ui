"use client";
/**
 * Table invoices — invoices in server mode: the table asks `fetchInvoices`
 * for one page per search, sort, filter or page change (a fake API with
 * latency here; swap in yours). Each status tab carries its total, and pins
 * that status on every query. A late invoice says by how many days; what is
 * settled steps back.
 *
 *   <TableInvoices fetcher={(q, { signal }) => api.invoices(gridQueryToParams(q), signal)} />
 *
 * `fetcher` may be an inline function: a new one is used by the next request and starts none. To load
 * again (another workspace, an invoice created), change `refreshKey`.
 */
import * as React from "react";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { Button } from "@/registry/base/ui/button";
import { Plus } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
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

/** Midnight, so the server and the browser agree on how late an invoice is. */
const TODAY = Math.floor(Date.now() / 86_400_000) * 86_400_000;

const INVOICES: Invoice[] = Array.from({ length: 236 }, (_, i) => {
  const issued = new Date(TODAY - (1 + i * 2) * 86_400_000);
  const planned = i < 2 ? "draft" : CYCLE[i % CYCLE.length]!;
  // An open invoice becomes an overdue one the day after its fourteenth.
  const late = i * 2 + 1 > 14;
  const status = planned === "overdue" || planned === "open" ? (!late ? "open" : i < 60 ? "overdue" : "paid") : planned;
  return {
    id: `inv-${i + 1}`,
    number: `INV-${String(2400 - i).padStart(5, "0")}`,
    customer: CUSTOMERS[(i * 3) % CUSTOMERS.length]!,
    amount: 180 + ((i * 7919) % 12_000) + (i % 3) * 0.5,
    status,
    issuedAt: issued.toISOString(),
    dueAt: new Date(issued.getTime() + 14 * 86_400_000).toISOString(),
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
    status: { type: "enum", label: "Status", sort: true, options: STATUS_OPTIONS },
    amount: { type: "number", label: "Amount", sort: true, precision: 2, align: "right" },
    issuedAt: { type: "date", label: "Issued", sort: true },
    dueAt: { type: "date", label: "Due", sort: true },
  },
  defaultSort: { id: "issuedAt", desc: true },
  pageSize: 10,
});

/** When the money is due: how late it is while it can still be chased, a quiet date once it is settled. */
function Due({ invoice, locale }: { invoice: Invoice; locale: string }) {
  const at = new Date(invoice.dueAt);
  const late = Math.round((TODAY - at.getTime()) / 86_400_000);
  const chased = invoice.status === "overdue";
  return (
    <span className="flex items-baseline gap-2 whitespace-nowrap tabular-nums">
      <time dateTime={invoice.dueAt} className={cn(!chased && invoice.status !== "open" && "text-muted-foreground")}>
        {at.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
      </time>
      {chased && late > 0 && <span className="text-xs text-destructive">{late} d late</span>}
    </span>
  );
}

const TABS: { status: InvoiceStatus | ""; label: string }[] = [
  { status: "", label: "All" },
  { status: "open", label: "Open" },
  { status: "overdue", label: "Overdue" },
  { status: "paid", label: "Paid" },
  { status: "draft", label: "Drafts" },
];

export interface TableInvoicesProps {
  fetcher?: (q: GridQuery, opts: { readonly signal: AbortSignal }) => Promise<Paginated<Invoice>>;
  /** Change it to load again: a new `fetcher` alone does not. */
  refreshKey?: number;
  /** Totals by status for the summary; default computed from the fixtures. */
  totals?: Partial<Record<InvoiceStatus, number>>;
  /** Initial active status tab. Default `""` (All). */
  defaultTab?: InvoiceStatus | "";
  /** Table framing variant. Default `"default"`. */
  variant?: DataTableVariant;
  /** The New invoice button; without it there is none. */
  onCreate?: () => void;
  onRowClick?: (invoice: Invoice) => void;
  /** Amounts are in this currency. Default `"EUR"`. */
  currency?: string;
  /** Dates and amounts. Default `"en-US"`. */
  locale?: string;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  className?: string;
}

export function TableInvoices({
  fetcher = (q, { signal }) => fakeInvoiceApi(q, signal),
  refreshKey,
  totals: given,
  defaultTab = "",
  onCreate,
  onRowClick,
  currency = "EUR",
  locale = "en-US",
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
  const [round, exact] = React.useMemo(
    () => [
      new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }),
      new Intl.NumberFormat(locale, { style: "currency", currency }),
    ],
    [locale, currency],
  );
  // The tab pins the status filter: wrap the fetcher so the server sees it on every query. The
  // latest fetcher goes through a ref: an inline one must not start a request on every render.
  const latest = React.useRef(fetcher);
  latest.current = fetcher;
  const scoped = React.useCallback(
    (q: GridQuery, opts: { readonly signal: AbortSignal }) =>
      latest.current(tab ? { ...q, filters: { ...q.filters, status: tab } } : q, opts),
    [tab],
  );
  const total = (status: InvoiceStatus | "") =>
    status ? (totals[status] ?? 0) : Object.values(totals).reduce((sum, n) => sum + n, 0);
  return (
    <div data-slot="table-invoices" className={cn("flex min-w-0 flex-col gap-4", className)}>
      <fieldset
        data-slot="table-invoices-tabs"
        aria-label="Invoice status"
        className="scroll-fade-x relative m-0 flex min-w-0 overflow-x-auto border-0 p-0 shadow-[inset_0_-1px_0_0_var(--line)] [scrollbar-width:none]"
      >
        <SelectionMark
          active="[aria-pressed=true]"
          className="after:absolute after:inset-x-3 after:bottom-0 after:h-(--underline-size) after:rounded-(--underline-radius) after:bg-(--underline-fill)"
        />
        {TABS.map((t) => {
          const active = tab === t.status;
          return (
            <button
              key={t.label}
              type="button"
              aria-pressed={active}
              onClick={() => setTab(t.status)}
              className="group/tab flex shrink-0 flex-col items-start gap-1 rounded-(--nav-radius) px-3 pt-1.5 pb-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset sm:pr-6"
            >
              <span
                className={cn(
                  "text-xs transition-colors duration-fast",
                  active ? "text-foreground" : "text-muted-foreground group-hover/tab:text-foreground",
                )}
              >
                {t.label}
              </span>
              <span
                className={cn(
                  "type-display text-lg leading-none font-heading tabular-nums sm:text-xl",
                  t.status === "overdue" && total(t.status) > 0 && "text-destructive",
                )}
              >
                {round.format(total(t.status))}
              </span>
            </button>
          );
        })}
      </fieldset>
      <DataTable
        profile={profile}
        fetcher={scoped}
        refreshKey={refreshKey}
        searchable
        enableRowColor={false}
        locale={locale}
        label="Invoices"
        variant={variant}
        effect={effect}
        onRowClick={onRowClick}
        labels={{ search: "Search invoices or customers…", empty: "No invoices here yet." }}
        overrides={{
          cell: {
            number: (r) => <span className="font-medium tabular-nums">{r.number}</span>,
            amount: (r) => (
              <span
                className={cn(
                  "tabular-nums",
                  r.status === "void" ? "text-muted-foreground line-through" : "font-medium",
                )}
              >
                {exact.format(r.amount)}
              </span>
            ),
            dueAt: (r) => <Due invoice={r} locale={locale} />,
          },
        }}
        actions={
          onCreate ? (
            <Button size="sm" onClick={onCreate}>
              <Plus /> New invoice
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}
