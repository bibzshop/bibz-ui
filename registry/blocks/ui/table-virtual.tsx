"use client";
/**
 * Table virtual — 10,000 request logs in one scrolling table: no pager, only
 * the rows in view are mounted (TanStack Virtual) under a sticky header, and
 * search, sort, level filter and selection still work over every row. The
 * generated fixtures are the only data; pass yours through `logs`.
 *
 *   <TableVirtual logs={entries} height="32rem" />
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Copy } from "@/registry/core/lib/icons";
import type { EffectProp } from "@/registry/core/lib/utils";
import { DataTable, type DataTableVariant } from "@/registry/data/ui/data-table/data-table";
import { defineGrid } from "@/registry/data/ui/data-table/types";

// ── Data ────────────────────────────────────────────────────────────────────

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogEntry {
  id: string;
  /** ISO datetime. */
  at: string;
  level: LogLevel;
  service: string;
  route: string;
  status: number;
  latency: number;
}

const SERVICES = ["api", "auth", "billing", "search", "media", "webhooks"];
const ROUTES = [
  "GET /v1/orders",
  "POST /v1/orders",
  "GET /v1/users/:id",
  "POST /v1/login",
  "GET /v1/search",
  "POST /v1/upload",
];
const LEVELS: LogLevel[] = ["info", "info", "info", "debug", "info", "warn", "info", "error"];

/** Deterministic, so every render shows the same 10,000 rows. */
function generateLogs(count: number): LogEntry[] {
  const start = Date.UTC(2026, 11, 8, 10);
  return Array.from({ length: count }, (_, i) => {
    const level = LEVELS[(i * 7) % LEVELS.length]!;
    return {
      id: `log-${i}`,
      at: new Date(start - i * 2_700).toISOString(),
      level,
      service: SERVICES[(i * 5) % SERVICES.length]!,
      route: ROUTES[(i * 3) % ROUTES.length]!,
      status: level === "error" ? 500 : level === "warn" ? 429 : i % 9 === 0 ? 201 : 200,
      latency: 12 + ((i * 7919) % 480) + (level === "error" ? 900 : 0),
    };
  });
}

// ── Presentation ────────────────────────────────────────────────────────────

const profile = defineGrid<LogEntry>({
  id: "logs",
  columns: {
    at: {
      type: "date",
      label: "Time",
      sort: true,
      format: (d) => d.toLocaleTimeString("en-GB", { timeZone: "UTC" }),
      width: 110,
    },
    level: {
      type: "enum",
      label: "Level",
      sort: true,
      filter: true,
      width: 100,
      options: [
        { value: "debug", label: "Debug", color: "grey" },
        { value: "info", label: "Info", color: "grey" },
        { value: "warn", label: "Warn", color: "amber" },
        { value: "error", label: "Error", color: "red" },
      ],
    },
    service: { type: "text", label: "Service", sort: true, search: true, width: 120 },
    route: { type: "text", label: "Route", search: true, width: 220 },
    status: { type: "number", label: "Status", sort: true, width: 90, align: "right" },
    latency: { type: "number", label: "Latency", sort: true, unit: "ms", width: 110, align: "right" },
  },
  density: "compact",
  defaultSort: { id: "at", desc: true },
  rowColor: (r) => (r.level === "error" ? "red" : r.level === "warn" ? "amber" : null),
});

export interface TableVirtualProps {
  logs?: LogEntry[];
  /** The scroll box's max height. */
  height?: string | number;
  /** The entries are on their way: skeleton rows. */
  loading?: boolean;
  /** Takes the selected entries; default: copies them as JSON lines. */
  onCopy?: (entries: LogEntry[]) => void;
  /** Dates and numbers. Default `"en-US"`. */
  locale?: string;
  /** Table framing variant. Default `"default"`. */
  variant?: DataTableVariant;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  className?: string;
}

export function TableVirtual({
  logs,
  height = "32rem",
  loading = false,
  onCopy = (entries) => void navigator.clipboard?.writeText(entries.map((e) => JSON.stringify(e)).join("\n")),
  locale = "en-US",
  variant = "default",
  effect = "inherit",
  className,
}: TableVirtualProps) {
  const rows = React.useMemo(() => logs ?? generateLogs(10_000), [logs]);
  return (
    <DataTable
      profile={profile}
      data={rows}
      pagination={false}
      virtualize={{ height, overscan: 12 }}
      searchable
      selectable
      enableRowColor={false}
      loading={loading}
      locale={locale}
      label="Request logs"
      variant={variant}
      effect={effect}
      className={className}
      labels={{ search: "Search services or routes…" }}
      bulkActions={(ids, clear) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            const picked = new Set(ids);
            onCopy(rows.filter((r) => picked.has(r.id)));
            clear();
          }}
        >
          <Copy /> Copy
        </Button>
      )}
    />
  );
}
