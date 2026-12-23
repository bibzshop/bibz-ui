"use client";
/**
 * Table virtual — 10,000 request logs in one scrolling table: no pager, only
 * the rows in view are mounted (TanStack Virtual) under a sticky header, and
 * search, sort, level filter and selection still work over every row. The
 * generated fixtures are the only data; pass yours through `logs`. What went wrong
 * is in colour, the rest is quiet mono: a log is scanned, not read.
 *
 *   <TableVirtual logs={entries} height="32rem" />
 */
import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Copy } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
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

/** Deterministic, so every render shows the same 10,000 rows. */
function generateLogs(count: number): LogEntry[] {
  const start = Date.UTC(2026, 11, 8, 10);
  let seed = 48_271;
  const random = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  let at = start;
  return Array.from({ length: count }, (_, i) => {
    const roll = random();
    const level: LogLevel = roll < 0.05 ? "error" : roll < 0.13 ? "warn" : roll < 0.28 ? "debug" : "info";
    const route = ROUTES[Math.floor(random() * ROUTES.length)]!;
    at -= Math.round(random() * 4_200);
    return {
      id: `log-${i}`,
      at: new Date(at).toISOString(),
      level,
      service: SERVICES[Math.floor(random() * SERVICES.length)]!,
      route,
      status: level === "error" ? 500 : level === "warn" ? 429 : route.startsWith("POST") ? 201 : 200,
      // Most answers are quick, a few drag on: the shape of a real latency.
      latency: Math.round(12 + 40 * -Math.log(1 - random() * 0.999) * (level === "error" ? 18 : 1.6)),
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

const LEVEL_INK: Record<LogLevel, string> = {
  debug: "text-muted-foreground",
  info: "text-muted-foreground",
  warn: "text-warning",
  error: "text-destructive",
};

/** A badge for what needs an eye, a word for the rest: ten thousand grey pills say nothing. */
function Level({ level }: { level: LogLevel }) {
  const label = level[0]?.toUpperCase() + level.slice(1);
  if (level === "error" || level === "warn")
    return (
      <Badge size="sm" variant={level === "error" ? "danger" : "warning"}>
        {label}
      </Badge>
    );
  return <span className="text-xs text-muted-foreground">{label}</span>;
}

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
      overrides={{
        cell: {
          at: (r) => (
            <time dateTime={r.at} className="font-mono text-xs text-muted-foreground tabular-nums">
              {new Date(r.at).toLocaleTimeString("en-GB", { timeZone: "UTC" })}
            </time>
          ),
          level: (r) => <Level level={r.level} />,
          service: (r) => <span className="font-mono text-xs">{r.service}</span>,
          route: (r) => {
            const [method, path] = r.route.split(" ");
            return (
              <span className="flex min-w-0 gap-2 font-mono text-xs">
                <span className="w-9 shrink-0 text-muted-foreground">{method}</span>
                <span className="truncate">{path}</span>
              </span>
            );
          },
          status: (r) => (
            <span
              className={cn(
                "font-mono text-xs tabular-nums",
                LEVEL_INK[r.level],
                r.level === "info" && "text-foreground",
              )}
            >
              {r.status}
            </span>
          ),
          latency: (r) => (
            <span className={cn("font-mono text-xs tabular-nums", r.latency >= 500 && "font-medium text-warning")}>
              {r.latency.toLocaleString(locale)} <span className="font-normal text-muted-foreground">ms</span>
            </span>
          ),
        },
      }}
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
