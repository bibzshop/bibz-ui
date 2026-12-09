"use client";
/**
 * StatusBars — 90-day (or N-day) service uptime monitor with vertical daily
 * status hairlines, gliding hover/focus detail card, aggregate SLA % readout,
 * expandable incident log (`StatusBarsIncidents`), and multi-service stack
 * (`StatusBarsGroup`).
 *
 *   <StatusBarsGroup title="Core platform">
 *     <StatusBars name="API Gateway" days={days} />
 *   </StatusBarsGroup>
 */

import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  MinusCircle,
  Wrench,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export type ServiceStatus = "operational" | "degraded" | "outage" | "maintenance" | "no-data";

export interface StatusIncident {
  id: string;
  title: string;
  status: Exclude<ServiceStatus, "operational" | "no-data">;
  /** Date or timestamp label (e.g. `"2026-06-14 14:20 UTC"`). */
  startedAt: string;
  /** Optional duration readout (e.g. `"18m"`). */
  duration?: string;
  /** Optional root-cause or resolution note. */
  summary?: string;
  /** Whether the incident has been resolved. Default true. */
  resolved?: boolean;
}

export interface StatusDay {
  /** ISO date string (`YYYY-MM-DD`) or display date label. */
  date: string;
  status: ServiceStatus;
  /** Uptime percentage (0–100). Computed from `status` when omitted. */
  uptime?: number;
  /** Average response time in milliseconds. */
  responseTimeMs?: number;
  /** Incidents recorded on this day. */
  incidents?: readonly StatusIncident[];
}

const STATUS_META: Record<
  ServiceStatus,
  {
    label: string;
    barClass: string;
    dotClass: string;
    textClass: string;
    defaultUptime: number | null;
    severity: number;
  }
> = {
  operational: {
    label: "Operational",
    barClass: "bg-success",
    dotClass: "bg-success",
    textClass: "text-success",
    defaultUptime: 100,
    severity: 0,
  },
  maintenance: {
    label: "Maintenance",
    barClass: "bg-info",
    dotClass: "bg-info",
    textClass: "text-info",
    defaultUptime: 100,
    severity: 1,
  },
  degraded: {
    label: "Degraded",
    barClass: "bg-warning",
    dotClass: "bg-warning",
    textClass: "text-warning-ink dark:text-warning",
    defaultUptime: 99.1,
    severity: 2,
  },
  outage: {
    label: "Major outage",
    barClass: "bg-destructive",
    dotClass: "bg-destructive",
    textClass: "text-destructive",
    defaultUptime: 92.5,
    severity: 3,
  },
  "no-data": {
    label: "No data",
    barClass: "bg-muted",
    dotClass: "bg-muted-foreground/40",
    textClass: "text-muted-foreground",
    defaultUptime: null,
    severity: -1,
  },
};

function StatusIcon({ status, className }: { status: ServiceStatus; className?: string }) {
  if (status === "operational") return <CheckCircle2 className={cn("size-3.5 text-success", className)} />;
  if (status === "degraded")
    return <AlertTriangle className={cn("size-3.5 text-warning-ink dark:text-warning", className)} />;
  if (status === "outage") return <AlertCircle className={cn("size-3.5 text-destructive", className)} />;
  if (status === "maintenance") return <Wrench className={cn("size-3.5 text-info", className)} />;
  return <MinusCircle className={cn("size-3.5 text-muted-foreground", className)} />;
}

function formatDayDate(date: string, locale: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const [y = 2026, m = 1, d = 1] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
    dt,
  );
}

function computeSla(days: readonly StatusDay[]): number {
  let sum = 0;
  let count = 0;
  for (const day of days) {
    const val = day.uptime ?? STATUS_META[day.status].defaultUptime;
    if (val !== null) {
      sum += val;
      count += 1;
    }
  }
  return count > 0 ? sum / count : 100;
}

/* ── StatusBarsIncidents ───────────────────────────────────────────────── */

export interface StatusBarsIncidentsProps extends React.ComponentProps<"div"> {
  incidents: readonly StatusIncident[];
  /** Controlled open state. */
  open?: boolean;
  /** Default open state when uncontrolled. Default false. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Header toggle label. Default `"Incidents"`. */
  title?: string;
}

function StatusBarsIncidents({
  incidents,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  title = "Incident log",
  className,
  ...props
}: StatusBarsIncidentsProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = openProp !== undefined ? openProp : uncontrolledOpen;

  const toggle = () => {
    const next = !isOpen;
    if (openProp === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  if (!incidents.length) return null;

  return (
    <div
      data-slot="status-bars-incidents"
      data-open={isOpen ? "true" : "false"}
      className={cn("border-t border-line/70 pt-2.5", className)}
      {...props}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={toggle}
        className="flex w-full items-center justify-between gap-2 rounded-xs py-0.5 text-left text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="inline-flex items-center gap-1.5 font-medium">
          {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          {title}
          <span className="rounded-pill bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground tabular-nums">
            {incidents.length}
          </span>
        </span>
        <span className="text-[11px]">{isOpen ? "Hide details" : "Inspect"}</span>
      </button>

      {isOpen && (
        <ul className="mt-2 flex flex-col gap-2">
          {incidents.map((inc) => {
            const meta = STATUS_META[inc.status];
            return (
              <li
                key={inc.id}
                className="flex flex-col gap-1 rounded-(--radius) border border-line/80 bg-surface-sunken px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className={cn("size-1.5 shrink-0 rounded-full", meta.dotClass)} />
                    <span className="font-medium text-foreground">{inc.title}</span>
                    <span className={cn("text-[11px] font-medium", meta.textClass)}>{meta.label}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {inc.duration && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" />
                        {inc.duration}
                      </span>
                    )}
                    <span>{inc.startedAt}</span>
                  </div>
                </div>
                {inc.summary && <p className="text-[11px] leading-relaxed text-muted-foreground">{inc.summary}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ── StatusBars ────────────────────────────────────────────────────────── */

export interface StatusBarsProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Service display name. */
  name: string;
  /** Optional subtitle (e.g. region or endpoint). */
  description?: string;
  /** Chronological daily status records (oldest → newest). */
  days: readonly StatusDay[];
  /** Explicit current status override. Defaults to the latest day's status. */
  currentStatus?: ServiceStatus;
  /** Explicit SLA percentage override. Defaults to the computed mean uptime. */
  sla?: number;
  /** Height of each vertical status bar in px. Default 28. */
  barHeight?: number;
  /** Locale for date formatting in tooltips. Default `"en-US"`. */
  locale?: string;
  /** Show the top header (name, status badge, SLA). Default true. */
  showHeader?: boolean;
  /** Show the footer range labels (`N days ago`, `SLA`, `Today`). Default true. */
  showFooter?: boolean;
  /** Render the expandable incident log below when incidents are present. Default true. */
  showIncidents?: boolean;
  /** Whether the incident log starts expanded. Default false. */
  defaultIncidentsOpen?: boolean;
  /** Suppress outer card chrome when nested inside `StatusBarsGroup`. */
  bare?: boolean;
  onSelectDay?: (day: StatusDay) => void;
}

const StatusBarsGroupContext = React.createContext(false);

function StatusBars({
  name,
  description,
  days,
  currentStatus,
  sla,
  barHeight = 28,
  locale = "en-US",
  showHeader = true,
  showFooter = true,
  showIncidents = true,
  defaultIncidentsOpen = false,
  bare,
  onSelectDay,
  className,
  ...props
}: StatusBarsProps) {
  const inGroup = React.useContext(StatusBarsGroupContext);
  const isBare = bare ?? inGroup;

  const trackRef = React.useRef<HTMLDivElement>(null);
  const barRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = React.useState<{ x: number }>({ x: 0 });

  const resolvedStatus: ServiceStatus = currentStatus ?? days[days.length - 1]?.status ?? "no-data";
  const resolvedSla = sla ?? computeSla(days);
  const statusMeta = STATUS_META[resolvedStatus];

  const allIncidents = React.useMemo(() => {
    const list: StatusIncident[] = [];
    for (let i = days.length - 1; i >= 0; i--) {
      const inc = days[i]?.incidents;
      if (inc?.length) list.push(...inc);
    }
    return list;
  }, [days]);

  const activateBar = React.useCallback(
    (index: number, el: HTMLElement | null) => {
      setActiveIndex(index);
      const track = trackRef.current;
      if (!track) return;
      const trackWidth = track.clientWidth || 480;
      if (el) {
        const tRect = track.getBoundingClientRect();
        const eRect = el.getBoundingClientRect();
        if (tRect.width > 0 && eRect.width > 0) {
          setTooltipPos({ x: eRect.left - tRect.left + eRect.width / 2 });
          return;
        }
      }
      const ratio = days.length > 1 ? index / (days.length - 1) : 0.5;
      setTooltipPos({ x: ratio * trackWidth });
    },
    [days.length],
  );

  const handleBarKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = Math.min(days.length - 1, idx + 1);
      barRefs.current[next]?.focus();
      activateBar(next, barRefs.current[next] ?? null);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = Math.max(0, idx - 1);
      barRefs.current[prev]?.focus();
      activateBar(prev, barRefs.current[prev] ?? null);
    } else if (e.key === "Home") {
      e.preventDefault();
      barRefs.current[0]?.focus();
      activateBar(0, barRefs.current[0] ?? null);
    } else if (e.key === "End") {
      e.preventDefault();
      const last = Math.max(0, days.length - 1);
      barRefs.current[last]?.focus();
      activateBar(last, barRefs.current[last] ?? null);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const day = days[idx];
      if (day) onSelectDay?.(day);
    } else if (e.key === "Escape") {
      setActiveIndex(null);
    }
  };

  const activeDay = activeIndex !== null ? (days[activeIndex] ?? null) : null;
  const trackWidth = trackRef.current?.clientWidth || 480;
  const cardWidth = 216;
  const clampedX = Math.max(0, Math.min(Math.max(0, trackWidth - cardWidth), tooltipPos.x - cardWidth / 2));

  return (
    <div
      data-slot="status-bars"
      data-status={resolvedStatus}
      className={cn(
        "flex w-full flex-col gap-2.5",
        !isBare && "rounded-(--card-radius) border border-line bg-card p-4 text-card-foreground surface-card",
        className,
      )}
      {...props}
    >
      {showHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-2">
              <StatusIcon status={resolvedStatus} />
              <span className="truncate text-sm font-medium text-foreground">{name}</span>
            </div>
            {description && <span className="truncate text-xs text-muted-foreground">{description}</span>}
          </div>
          <div className="flex items-center gap-3">
            <span className={cn("text-xs font-medium", statusMeta.textClass)}>{statusMeta.label}</span>
            <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
              {resolvedSla.toFixed(2)}%
            </span>
          </div>
        </div>
      )}

      {/* Track + gliding detail card */}
      <div ref={trackRef} className="relative" onMouseLeave={() => setActiveIndex(null)}>
        <div
          data-slot="status-bars-tooltip"
          aria-live="polite"
          className={cn(
            "pointer-events-none absolute bottom-full left-0 z-20 mb-2 w-[216px] rounded-(--overlay-radius) border border-line bg-popover px-3 py-2 text-xs text-popover-foreground shadow-(--overlay-shadow) surface-overlay transition-[transform,opacity] duration-150 ease-out motion-reduced:transition-none",
            activeDay ? "opacity-100" : "opacity-0",
          )}
          style={{
            transform: `translate3d(${clampedX}px, 0, 0)`,
          }}
        >
          {activeDay && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground">{formatDayDate(activeDay.date, locale)}</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 text-[11px] font-medium",
                    STATUS_META[activeDay.status].textClass,
                  )}
                >
                  <span className={cn("size-1.5 rounded-full", STATUS_META[activeDay.status].dotClass)} />
                  {STATUS_META[activeDay.status].label}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line/60 pt-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                <span>
                  Uptime:{" "}
                  <strong className="text-foreground">
                    {(activeDay.uptime ?? STATUS_META[activeDay.status].defaultUptime) !== null
                      ? `${(activeDay.uptime ?? STATUS_META[activeDay.status].defaultUptime ?? 100).toFixed(2)}%`
                      : "—"}
                  </strong>
                </span>
                {activeDay.responseTimeMs !== undefined && <span>{activeDay.responseTimeMs} ms</span>}
              </div>
              {activeDay.incidents && activeDay.incidents.length > 0 && (
                <div className="mt-0.5 truncate border-t border-line/60 pt-1 text-[11px] text-muted-foreground">
                  {activeDay.incidents.length === 1
                    ? activeDay.incidents[0]!.title
                    : `${activeDay.incidents.length} incidents logged`}
                </div>
              )}
            </div>
          )}
        </div>

        <div
          role="group"
          aria-label={`${name} uptime history (${days.length} days)`}
          data-slot="status-bars-track"
          className="flex w-full items-stretch gap-[2px]"
          style={{ height: barHeight }}
        >
          {days.map((day, idx) => {
            const meta = STATUS_META[day.status];
            const isActive = activeIndex === idx;
            const uptimeVal = day.uptime ?? meta.defaultUptime;
            const isRoving = activeIndex === null ? idx === days.length - 1 : activeIndex === idx;

            return (
              <button
                key={`${day.date}-${idx}`}
                ref={(el) => {
                  barRefs.current[idx] = el;
                }}
                type="button"
                tabIndex={isRoving ? 0 : -1}
                aria-label={`${formatDayDate(day.date, locale)}: ${meta.label}${uptimeVal !== null ? `, ${uptimeVal.toFixed(2)}% uptime` : ""}`}
                data-slot="status-bars-bar"
                data-status={day.status}
                data-active={isActive ? "true" : undefined}
                className={cn(
                  "h-full min-w-[2px] flex-1 rounded-[2px] outline-none transition-[transform,opacity] duration-100 motion-reduced:transition-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card",
                  meta.barClass,
                  activeIndex !== null && !isActive && "opacity-55",
                  isActive && "scale-y-115 opacity-100",
                  onSelectDay && "cursor-pointer",
                )}
                onMouseEnter={(e) => activateBar(idx, e.currentTarget)}
                onFocus={(e) => activateBar(idx, e.currentTarget)}
                onKeyDown={(e) => handleBarKeyDown(e, idx)}
                onClick={() => onSelectDay?.(day)}
              />
            );
          })}
        </div>
      </div>

      {showFooter && (
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="shrink-0">{days.length} days ago</span>
          <span aria-hidden="true" className="h-px flex-1 bg-line/70" />
          <span className="shrink-0 font-mono tabular-nums">{resolvedSla.toFixed(2)}% uptime</span>
          <span aria-hidden="true" className="h-px flex-1 bg-line/70" />
          <span className="shrink-0">Today</span>
        </div>
      )}

      {showIncidents && allIncidents.length > 0 && (
        <StatusBarsIncidents incidents={allIncidents} defaultOpen={defaultIncidentsOpen} />
      )}
    </div>
  );
}

/* ── StatusBarsGroup ───────────────────────────────────────────────────── */

export interface StatusBarsGroupProps extends React.ComponentProps<"div"> {
  /** Optional group title shown in the banner. */
  title?: string;
  /** Aggregate status badge override (e.g. `"operational"`, `"degraded"`, `"outage"`). */
  status?: ServiceStatus;
  /** Aggregate SLA readout override (0–100). */
  sla?: number;
  /** Hide the top aggregate summary banner. Default false. */
  hideBanner?: boolean;
}

const GROUP_HEADLINES: Record<ServiceStatus, string> = {
  operational: "All systems operational",
  maintenance: "Scheduled maintenance active",
  degraded: "Partial system degradation",
  outage: "Active service disruption",
  "no-data": "Status telemetry unavailable",
};

function StatusBarsGroup({
  title,
  status = "operational",
  sla,
  hideBanner = false,
  className,
  children,
  ...props
}: StatusBarsGroupProps) {
  const meta = STATUS_META[status];

  return (
    <StatusBarsGroupContext.Provider value={true}>
      <div
        data-slot="status-bars-group"
        data-status={status}
        className={cn(
          "flex w-full flex-col overflow-hidden rounded-(--card-radius) border border-line bg-card text-card-foreground surface-card",
          className,
        )}
        {...props}
      >
        {!hideBanner && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-sunken px-4 py-3">
            <div className="flex items-center gap-2">
              <StatusIcon status={status} className="size-4" />
              <span className="text-sm font-medium text-foreground">{title ?? GROUP_HEADLINES[status]}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs">
              <span className={cn("font-medium", meta.textClass)}>{GROUP_HEADLINES[status]}</span>
              {sla !== undefined && (
                <span className="font-mono font-semibold text-foreground tabular-nums">{sla.toFixed(2)}% SLA</span>
              )}
            </div>
          </div>
        )}
        <div className="divide-y divide-line [&>[data-slot=status-bars]]:p-4">{children}</div>
      </div>
    </StatusBarsGroupContext.Provider>
  );
}

export { StatusBars, StatusBarsGroup, StatusBarsIncidents };
