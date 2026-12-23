import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Archive, Plus } from "@/registry/core/lib/icons";
import { BadgeCell, MoneyCell, ProgressCell, SparklineCell, UserCell } from "@/registry/data/ui/data-cells";
import { DataTable } from "@/registry/data/ui/data-table/data-table";
import { type DataTableView, defineGrid, type GridQuery, type Paginated } from "@/registry/data/ui/data-table/types";

export const layout = "padded";

interface Service {
  id: string;
  name: string;
  owner: string;
  status: "healthy" | "degraded" | "down" | "paused";
  region: "eu-west" | "us-east" | "ap-south";
  cpu: number;
  cost: number;
  deployedAt: string;
  autoscale: boolean;
}

const NAMES = [
  "billing-api",
  "auth-gateway",
  "search-indexer",
  "media-transcoder",
  "notifications",
  "ledger-sync",
  "web-frontend",
  "reports-worker",
  "inventory",
  "pricing-engine",
  "feature-flags",
  "audit-log",
  "email-relay",
  "geo-lookup",
  "cart-service",
  "recommendations",
  "image-resizer",
  "webhooks",
  "metrics-collector",
  "session-store",
  "export-jobs",
  "chat-backend",
  "pdf-renderer",
  "scheduler",
];
const OWNERS = ["Ana Ruiz", "Tom Becker", "Mei Lin", "Sam Okafor", "Lea Martin"];
const STATUSES: Service["status"][] = ["healthy", "healthy", "healthy", "degraded", "down", "paused"];
const REGIONS: Service["region"][] = ["eu-west", "us-east", "ap-south"];

const SERVICES: Service[] = NAMES.map((name, i) => ({
  id: `svc-${i + 1}`,
  name,
  owner: OWNERS[i % OWNERS.length] ?? "",
  status: STATUSES[(i * 7) % STATUSES.length] ?? "healthy",
  region: REGIONS[(i * 5) % REGIONS.length] ?? "eu-west",
  cpu: (i * 37) % 97,
  cost: 120 + ((i * 173) % 900) + (i % 4) * 0.25,
  deployedAt: new Date(Date.UTC(2026, 10, 1 + ((i * 3) % 30), 9 + (i % 8))).toISOString(),
  autoscale: i % 3 !== 0,
}));

const profile = defineGrid<Service>({
  id: "services",
  columns: {
    name: { type: "text", label: "Service", sort: true, search: true, edit: true, hideable: false, locked: true },
    owner: { type: "text", label: "Owner", sort: true, search: true },
    status: {
      type: "enum",
      label: "Status",
      sort: true,
      filter: true,
      edit: true,
      options: [
        { value: "healthy", label: "Healthy", color: "green" },
        { value: "degraded", label: "Degraded", color: "amber" },
        { value: "down", label: "Down", color: "red" },
        { value: "paused", label: "Paused", color: "grey" },
      ],
    },
    region: {
      type: "enum",
      label: "Region",
      filter: true,
      options: [
        { value: "eu-west", label: "EU West", color: "blue" },
        { value: "us-east", label: "US East", color: "violet" },
        { value: "ap-south", label: "AP South", color: "sky" },
      ],
    },
    cpu: { type: "number", label: "CPU", sort: true, unit: "%", width: 90 },
    cost: { type: "number", label: "Monthly cost", sort: true, precision: 2, unit: "EUR", edit: true },
    deployedAt: { type: "date", label: "Deployed", sort: true },
    autoscale: { type: "boolean", label: "Autoscale", edit: true, align: "center" },
  },
  ops: { update: true, delete: true },
  defaultSort: { id: "name", desc: false },
  pageSize: 10,
});

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("aborted", "AbortError"));
    });
  });

export default function DataTableDemo() {
  const [rows, setRows] = React.useState(SERVICES);
  return (
    <DataTable
      locale="en-US"
      profile={profile}
      data={rows}
      searchable
      selectable
      enableColumnVisibility
      actions={
        <Button size="sm">
          <Plus /> New service
        </Button>
      }
      onUpdate={async (id, field, value) => {
        await wait(300);
        setRows((all) => all.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
      }}
      onDelete={async (ids) => {
        await wait(300);
        setRows((all) => all.filter((r) => !ids.includes(r.id)));
      }}
      bulkActions={(ids, clear) => (
        <Button variant="outline" size="sm" onClick={clear}>
          <Archive /> Archive {ids.length}
        </Button>
      )}
    />
  );
}

/** A server that sorts, filters and pages the fixtures after a short delay. */
async function fetchServices(q: GridQuery, { signal }: { signal: AbortSignal }): Promise<Paginated<Service>> {
  await wait(400, signal);
  const term = q.search.toLowerCase();
  let rows = SERVICES.filter(
    (r) =>
      (!term || r.name.includes(term) || r.owner.toLowerCase().includes(term)) &&
      Object.entries(q.filters).every(([k, v]) => !v || String(r[k as keyof Service]) === v),
  );
  if (q.sort) {
    const { id, desc } = q.sort;
    rows = [...rows].sort((a, b) => {
      const x = a[id as keyof Service];
      const y = b[id as keyof Service];
      return (x < y ? -1 : x > y ? 1 : 0) * (desc ? -1 : 1);
    });
  }
  return { rows: rows.slice(q.page * q.pageSize, (q.page + 1) * q.pageSize), total: rows.length };
}

// 10,000 services, derived from the 24 above: enough to feel the virtual body.
const MANY: Service[] = Array.from({ length: 10_000 }, (_, i) => {
  const base = SERVICES[i % SERVICES.length]!;
  return { ...base, id: `svc-${i + 1}`, name: `${base.name}-${String(i + 1).padStart(5, "0")}`, cpu: (i * 37) % 97 };
});

/** The same services, filtered by facets, ranges and text, with saved views and a density switch. */
const faceted = defineGrid<Service>({
  ...profile,
  columns: {
    ...profile.columns,
    owner: { type: "text", label: "Owner", sort: true, search: true, filter: "text" },
    status: { ...profile.columns.status!, filter: "multi" },
    region: { ...profile.columns.region!, filter: "multi" },
    cpu: { type: "number", label: "CPU", sort: true, unit: "%", width: 90, filter: "range" },
    deployedAt: { type: "date", label: "Deployed", sort: true, filter: "range" },
  },
});

const VIEWS: DataTableView[] = [
  {
    id: "incidents",
    name: "Incidents",
    state: { filters: { status: ["degraded", "down"] }, sort: { id: "cpu", desc: true } },
  },
  { id: "eu", name: "EU, busy", state: { filters: { region: ["eu-west"], cpu: [50, null] } } },
];

interface Folder {
  id: string;
  name: string;
  owner: string;
  size: number;
  updated: string;
  children?: Folder[];
}

const FILES: Folder[] = [
  {
    id: "src",
    name: "src",
    owner: "Mei Lin",
    size: 412,
    updated: "2026-12-07T10:00:00Z",
    children: [
      {
        id: "src/components",
        name: "components",
        owner: "Mei Lin",
        size: 268,
        updated: "2026-12-07T10:00:00Z",
        children: [
          {
            id: "src/components/button.tsx",
            name: "button.tsx",
            owner: "Tom Becker",
            size: 4,
            updated: "2026-12-01T09:00:00Z",
          },
          {
            id: "src/components/table.tsx",
            name: "table.tsx",
            owner: "Mei Lin",
            size: 18,
            updated: "2026-12-07T10:00:00Z",
          },
        ],
      },
      { id: "src/main.tsx", name: "main.tsx", owner: "Ana Ruiz", size: 2, updated: "2026-11-20T15:00:00Z" },
    ],
  },
  {
    id: "docs",
    name: "docs",
    owner: "Sam Okafor",
    size: 96,
    updated: "2026-12-05T08:30:00Z",
    children: [
      { id: "docs/readme.md", name: "readme.md", owner: "Sam Okafor", size: 6, updated: "2026-12-05T08:30:00Z" },
    ],
  },
  { id: "package.json", name: "package.json", owner: "Ana Ruiz", size: 1, updated: "2026-12-02T11:00:00Z" },
];

const files = defineGrid<Folder>({
  id: "files",
  columns: {
    name: { type: "text", label: "Name", sort: true, search: true, width: 280 },
    owner: { type: "text", label: "Owner", sort: true },
    size: { type: "number", label: "Size", sort: true, unit: "KB" },
    updated: { type: "date", label: "Updated", sort: true },
  },
});

export const variants = {
  "Faceted filters and saved views": () => (
    <DataTable
      locale="en-US"
      profile={faceted}
      data={SERVICES}
      searchable
      selectable
      enableColumnVisibility
      enableDensity
      enableRowColor={false}
      defaultViews={VIEWS}
    />
  ),
  "Tree rows": () => (
    <DataTable
      locale="en-US"
      profile={files}
      data={FILES}
      getSubRows={(r) => r.children}
      defaultExpanded={{ src: true }}
      selectable
      searchable
      pagination={false}
    />
  ),
  "Rich cells": () => (
    <DataTable
      locale="en-US"
      profile={defineGrid<Service>({
        ...profile,
        columns: {
          name: profile.columns.name!,
          owner: profile.columns.owner!,
          status: profile.columns.status!,
          cpu: { type: "number", label: "CPU", sort: true, width: 160 },
          cost: { type: "number", label: "Monthly cost", sort: true },
        },
      })}
      data={SERVICES}
      overrides={{
        cell: {
          name: (r) => <UserCell name={r.name} description={r.region} />,
          owner: (r) => <span className="text-muted-foreground">{r.owner}</span>,
          status: (r) => (
            <BadgeCell
              value={r.status}
              options={{
                healthy: { label: "Healthy", tone: "success" },
                degraded: { label: "Degraded", tone: "warning" },
                down: { label: "Down", tone: "destructive" },
              }}
            />
          ),
          cpu: (r) => <ProgressCell value={r.cpu} thresholds={{ warning: 70, danger: 90 }} />,
          cost: (r) => (
            <span className="flex items-center justify-end gap-2">
              <SparklineCell values={[r.cost * 0.8, r.cost * 0.9, r.cost * 0.85, r.cost]} tone="muted" />
              <MoneyCell value={r.cost} />
            </span>
          ),
        },
      }}
    />
  ),
  "10,000 rows (virtual)": () => (
    <DataTable
      locale="en-US"
      profile={profile}
      data={MANY}
      pagination={false}
      virtualize={{ height: "28rem" }}
      searchable
      selectable
      onUpdate={async () => {}}
      overrides={{ rowDetail: (row) => <pre className="text-xs">{JSON.stringify(row, null, 2)}</pre> }}
    />
  ),
  "Sticky header": () => (
    <DataTable locale="en-US" profile={profile} data={SERVICES} pagination={false} maxHeight="20rem" selectable />
  ),
  Loading: () => <DataTable profile={profile} data={[]} loading searchable />,
  "Reorderable columns": () => <DataTable locale="en-US" profile={profile} data={SERVICES} reorderableColumns />,
  "Server mode": () => <DataTable locale="en-US" profile={profile} fetcher={fetchServices} searchable />,
  "Detail sheet": () => (
    <DataTable
      locale="en-US"
      profile={{ ...profile, density: "comfortable" }}
      data={SERVICES.slice(0, 6)}
      overrides={{
        rowDetail: (row) => (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Service</dt>
            <dd className="font-medium">{row.name}</dd>
            <dt className="text-muted-foreground">Owner</dt>
            <dd>{row.owner}</dd>
            <dt className="text-muted-foreground">Region</dt>
            <dd>{row.region}</dd>
            <dt className="text-muted-foreground">CPU</dt>
            <dd className="tabular-nums">{row.cpu}%</dd>
          </dl>
        ),
      }}
    />
  ),
  "Persisted layout": () => {
    const [saved, setSaved] = React.useState("");
    return (
      <div className="flex flex-col gap-3">
        <DataTable
          locale="en-US"
          profile={profile}
          data={SERVICES}
          enableColumnVisibility
          initialState={{ visibility: { owner: false }, colorColumn: "region" }}
          onStateChange={(s) => setSaved(JSON.stringify(s))}
        />
        <code className="text-xs text-muted-foreground">{saved || "Resize, hide a column or color the rows…"}</code>
      </div>
    );
  },
  Empty: () => (
    <DataTable locale="en-US" profile={profile} data={[]} searchable labels={{ empty: "No services yet." }} />
  ),
};

export const props = [
  {
    name: "profile",
    type: "GridProfile<T>",
    description: "Columns (type, label, sort, filter, search, edit…), page size, density, default sort, row tint.",
  },
  { name: "data", type: "T[]", description: "Client mode: every row; the table sorts, filters and pages." },
  {
    name: "fetcher",
    type: "(q: GridQuery, { signal }) => Promise<Paginated<T>>",
    description: "Server mode: one call per query change; superseded calls are aborted.",
  },
  {
    name: "onUpdate",
    type: "(id, field, value, row) => Promise<void>",
    description: "Inline edit; optimistic, rolled back if it throws.",
  },
  {
    name: "onDelete",
    type: "(ids) => Promise<void>",
    description: "Bulk delete from the selection bar (needs `profile.ops.delete`).",
  },
  {
    name: "overrides",
    type: "{ cell?, rowDetail?, rowActions? }",
    description: "Custom cell renderers, a detail sheet, per-row actions.",
  },
  { name: "selectable", type: "boolean", default: "false" },
  { name: "searchable", type: "boolean", default: "false" },
  { name: "enableColumnVisibility", type: "boolean", default: "false" },
  { name: "enableRowColor", type: "boolean", default: "true", description: 'The "Color rows by" menu.' },
  {
    name: "initialState",
    type: "Partial<DataTableState>",
    description: "Widths, visibility and colour column to start from.",
  },
  {
    name: "onStateChange",
    type: "(state: DataTableState) => void",
    description: "Layout changes, for the caller to persist.",
  },
  {
    name: "maxHeight",
    type: "number | string",
    description: "Scroll the rows in a box this tall, under a sticky header.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Client mode: skeleton rows while the first rows load, a thin progress bar over the ones already there.",
  },
  { name: "label", type: "string", description: "The table's name for a screen reader; default the profile's id." },
  {
    name: "locale",
    type: "string",
    description: 'The locale of dates and numbers ("en-US"); default the reader\'s own.',
  },
  { name: "labels", type: "Partial<DataTableLabels>", description: "Every string, English by default." },
  { name: "pagination", type: "boolean", default: "true", description: "False: every row, no pager (client mode)." },
  {
    name: "virtualize",
    type: "boolean | { height?, overscan?, estimateRowHeight? }",
    default: "auto (> 200 rows)",
    description: "Mount only the rows in view, under a sticky header.",
  },
  { name: "reorderableColumns", type: "boolean", default: "false", description: "Drag columns by a grip." },
  {
    name: "profile.columns[id].filter",
    type: 'boolean | "multi" | "range" | "text"',
    description:
      "true: one-value select (enum). multi: faceted with counts. range: min / max or from / to. text: contains. Active filters show as chips.",
  },
  { name: "enableDensity", type: "boolean", default: "false", description: "Compact / comfortable switch." },
  {
    name: "views / defaultViews",
    type: "DataTableView[]",
    description: "Saved views (filters, sort, search, columns); the app stores them from `onViewsChange`.",
  },
  {
    name: "activeView / defaultActiveView",
    type: "string | null",
    description: "The applied view; `onActiveViewChange` reports a pick.",
  },
  {
    name: "getSubRows",
    type: "(row: T) => T[] | undefined",
    description: "Tree rows: chevrons, indent, expand-all; works with selection, filters and virtual rows.",
  },
  { name: "defaultExpanded", type: "true | Record<string, boolean>", description: "Tree rows open at mount." },
];
