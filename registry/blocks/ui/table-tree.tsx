"use client";
/**
 * Table tree — a yearly budget as nested rows: departments, their teams, and
 * the teams' line items. Parents add up their children; each row shows the
 * budget, the actual spend, the variance, how much is used (amber past 100 %, red
 * past 110 %) and the monthly spend. Chevrons and an expand-all button open
 * the levels; search and filters keep the parents of a matching item;
 * selecting a department selects everything under it.
 *
 *   <TableTree lines={budget} onSelect={(ids) => setPicked(ids)} />
 *
 * The fixtures at the top are the only data: pass your own tree through `lines`.
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Download } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import { BadgeCell, DeltaCell, MoneyCell, ProgressCell, SparklineCell } from "@/registry/data/ui/data-cells";
import { DataTable, type DataTableVariant } from "@/registry/data/ui/data-table/data-table";
import { defineGrid } from "@/registry/data/ui/data-table/types";

// ── Data ────────────────────────────────────────────────────────────────────

export type BudgetKind = "department" | "team" | "people" | "software" | "travel" | "services";

export interface BudgetLine {
  id: string;
  name: string;
  kind: BudgetKind;
  owner: string;
  budget: number;
  actual: number;
  /** Actual − budget, in % of the budget (positive = over). */
  variance: number;
  /** Actual in % of the budget. */
  used: number;
  /** Spend per month, Jan → Nov. */
  monthly: number[];
  children?: BudgetLine[];
}

type Leaf = [name: string, kind: Exclude<BudgetKind, "department" | "team">, budget: number, actual: number];

const TREE: Record<string, { owner: string; teams: Record<string, { owner: string; items: Leaf[] }> }> = {
  Engineering: {
    owner: "Mei Lin",
    teams: {
      Platform: {
        owner: "Tom Becker",
        items: [
          ["Salaries", "people", 960_000, 902_400],
          ["Cloud hosting", "software", 240_000, 268_800],
          ["Observability tools", "software", 36_000, 33_100],
        ],
      },
      "Web app": {
        owner: "Ana Ruiz",
        items: [
          ["Salaries", "people", 720_000, 655_000],
          ["Design tools", "software", 12_000, 11_400],
          ["Conference trips", "travel", 18_000, 21_300],
        ],
      },
      Mobile: {
        owner: "Sam Okafor",
        items: [
          ["Salaries", "people", 540_000, 498_000],
          ["Device lab", "services", 24_000, 9_600],
        ],
      },
    },
  },
  Marketing: {
    owner: "Lea Martin",
    teams: {
      Growth: {
        owner: "Omar Haddad",
        items: [
          ["Paid acquisition", "services", 420_000, 447_000],
          ["Analytics suite", "software", 30_000, 27_500],
        ],
      },
      Brand: {
        owner: "Iris Novak",
        items: [
          ["Agency retainer", "services", 180_000, 165_000],
          ["Events", "travel", 90_000, 52_000],
        ],
      },
    },
  },
  Operations: {
    owner: "Jonas Weber",
    teams: {
      Finance: {
        owner: "Clara Diaz",
        items: [
          ["Salaries", "people", 380_000, 349_000],
          ["Audit", "services", 60_000, 60_000],
        ],
      },
      "Office & IT": {
        owner: "Erik Lund",
        items: [
          ["Rent", "services", 300_000, 275_000],
          ["Laptops", "software", 85_000, 98_200],
        ],
      },
    },
  },
};

/** Eleven months of spend that add up to `actual`: a slope and a season, shaped by a seed. */
function months(actual: number, seed: number): number[] {
  const w = Array.from({ length: 11 }, (_, m) => 1 + (seed % 2 ? m / 14 : -m / 40) + Math.sin(m * 0.9 + seed) * 0.16);
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((x) => Math.round((actual * x) / sum));
}

function line(id: string, name: string, kind: BudgetKind, owner: string, children: BudgetLine[]): BudgetLine;
function line(id: string, name: string, kind: BudgetKind, owner: string, budget: number, actual: number): BudgetLine;
function line(
  id: string,
  name: string,
  kind: BudgetKind,
  owner: string,
  a: BudgetLine[] | number,
  b?: number,
): BudgetLine {
  const children = Array.isArray(a) ? a : undefined;
  const budget = children ? children.reduce((s, c) => s + c.budget, 0) : (a as number);
  const actual = children ? children.reduce((s, c) => s + c.actual, 0) : (b ?? 0);
  const monthly = children
    ? children.reduce((acc, c) => acc.map((v, m) => v + (c.monthly[m] ?? 0)), Array<number>(11).fill(0))
    : months(actual, id.length);
  return {
    id,
    name,
    kind,
    owner,
    budget,
    actual,
    variance: Math.round(((actual - budget) / budget) * 1000) / 10,
    used: Math.round((actual / budget) * 1000) / 10,
    monthly,
    ...(children ? { children } : {}),
  };
}

const BUDGET: BudgetLine[] = Object.entries(TREE).map(([dept, d]) =>
  line(
    dept,
    dept,
    "department",
    d.owner,
    Object.entries(d.teams).map(([team, t]) =>
      line(
        `${dept}/${team}`,
        team,
        "team",
        t.owner,
        t.items.map(([name, kind, budget, actual]) =>
          line(`${dept}/${team}/${name}`, name, kind, t.owner, budget, actual),
        ),
      ),
    ),
  ),
);

// ── Presentation ────────────────────────────────────────────────────────────

const KIND = {
  people: { label: "People", tone: "chart-1" },
  software: { label: "Software", tone: "chart-2" },
  travel: { label: "Travel", tone: "chart-3" },
  services: { label: "Services", tone: "chart-4" },
} as const;

const profile = defineGrid<BudgetLine>({
  id: "budget",
  columns: {
    name: { type: "text", label: "Line", sort: true, search: true, hideable: false, width: 280 },
    kind: {
      type: "enum",
      label: "Kind",
      filter: "multi",
      width: 120,
      options: [
        { value: "people", label: "People" },
        { value: "software", label: "Software" },
        { value: "travel", label: "Travel" },
        { value: "services", label: "Services" },
      ],
    },
    owner: { type: "text", label: "Owner", sort: true, search: true, width: 130 },
    budget: { type: "number", label: "Budget", sort: true, width: 120 },
    actual: { type: "number", label: "Actual", sort: true, width: 120 },
    variance: { type: "number", label: "Variance", sort: true, filter: "range", unit: "%", width: 110 },
    used: { type: "number", label: "Used", sort: true, width: 160 },
    monthly: { type: "text", label: "Jan → Nov", width: 110 },
  },
  density: "compact",
  rowColor: () => null,
});

export interface TableTreeProps {
  lines?: BudgetLine[];
  /** Rows open at mount; default the departments and the first team. */
  defaultExpanded?: true | Record<string, boolean>;
  /** Gets the selected line ids, or none for the whole budget. */
  onExport?: (ids?: string[]) => void;
  /** The lines are on their way: skeleton rows. */
  loading?: boolean;
  /** Dates and numbers. Default `"en-US"`. */
  locale?: string;
  /** Table framing variant. Default `"default"`. */
  variant?: DataTableVariant;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  className?: string;
}

export function TableTree({
  lines = BUDGET,
  defaultExpanded,
  onExport,
  loading = false,
  locale = "en-US",
  variant = "default",
  effect = "inherit",
  className,
}: TableTreeProps) {
  const open = React.useMemo(
    () =>
      defaultExpanded ??
      Object.fromEntries([...lines, ...(lines[0]?.children?.slice(0, 1) ?? [])].map((l) => [l.id, true])),
    [defaultExpanded, lines],
  );
  const weight = (l: BudgetLine) =>
    l.kind === "department" ? "font-semibold" : l.kind === "team" ? "font-medium" : "";
  return (
    <DataTable
      profile={profile}
      data={lines}
      getSubRows={(l) => l.children}
      defaultExpanded={open}
      pagination={false}
      searchable
      selectable
      enableColumnVisibility
      enableRowColor={false}
      loading={loading}
      locale={locale}
      label="Budget"
      variant={variant}
      effect={effect}
      // On a phone the filters and the actions share their lines.
      className={cn(
        "max-sm:[&_[data-slot=data-table-toolbar]]:justify-start max-sm:[&_[data-slot=data-table-toolbar]>div]:contents",
        className,
      )}
      labels={{ search: "Search lines or owners…" }}
      actions={
        <Button size="sm" variant="outline" onClick={() => onExport?.()}>
          <Download /> Export
        </Button>
      }
      bulkActions={(ids, clear) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            onExport?.(ids);
            clear();
          }}
        >
          <Download /> Export
        </Button>
      )}
      overrides={{
        cell: {
          name: (l) => <span className={`block truncate ${weight(l)}`}>{l.name}</span>,
          kind: (l) =>
            l.children ? (
              <span className="text-xs text-muted-foreground tabular-nums">
                {l.children.length} {l.kind === "department" ? "teams" : "lines"}
              </span>
            ) : (
              <BadgeCell value={l.kind} options={KIND} dot />
            ),
          budget: (l) => <MoneyCell value={l.budget} locale={locale} className={weight(l)} />,
          actual: (l) => <MoneyCell value={l.actual} locale={locale} className={weight(l)} />,
          variance: (l) => <DeltaCell value={l.variance} invert format={(n) => `${n.toFixed(1)}%`} />,
          used: (l) => <ProgressCell value={l.used} thresholds={{ warning: 100.01, danger: 110 }} />,
          monthly: (l) => <SparklineCell values={l.monthly} tone="muted" />,
        },
      }}
    />
  );
}
