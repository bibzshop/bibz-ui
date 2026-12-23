"use client";
/**
 * StatusBars — 90-day (or N-day) service uptime monitor with vertical daily
 * status hairlines that rise on first view, a header that becomes the readout
 * of the hovered day (date, status, uptime rolling in NumberRoll), bars drawn in the
 * page's render (or in `mode`), an expandable incident log (`StatusBarsIncidents`), and a
 * multi-service stack (`StatusBarsGroup`).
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
  ChevronRight,
  Clock,
  MinusCircle,
  Wrench,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import { columnMask, type FillMode, useFillMode } from "@/registry/data/lib/effect-fill";
import { NumberRoll } from "@/registry/motion/ui/number-roll";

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
    color: string;
    barClass: string;
    dotClass: string;
    textClass: string;
    defaultUptime: number | null;
    severity: number;
  }
> = {
  operational: {
    label: "Operational",
    color: "var(--color-success)",
    barClass: "bg-success",
    dotClass: "bg-success",
    textClass: "text-success",
    defaultUptime: 100,
    severity: 0,
  },
  maintenance: {
    label: "Maintenance",
    color: "var(--color-info)",
    barClass: "bg-info",
    dotClass: "bg-info",
    textClass: "text-info",
    defaultUptime: 100,
    severity: 1,
  },
  degraded: {
    label: "Degraded",
    color: "var(--color-warning)",
    barClass: "bg-warning",
    dotClass: "bg-warning",
    textClass: "text-warning",
    defaultUptime: 99.1,
    severity: 2,
  },
  outage: {
    label: "Major outage",
    color: "var(--color-destructive)",
    barClass: "bg-destructive",
    dotClass: "bg-destructive",
    textClass: "text-destructive",
    defaultUptime: 92.5,
    severity: 3,
  },
  "no-data": {
    label: "No data",
    color: "var(--color-muted-foreground)",
    barClass: "bg-muted",
    dotClass: "bg-muted-foreground/40",
    textClass: "text-muted-foreground",
    defaultUptime: null,
    severity: -1,
  },
};

function StatusIcon({ status, className }: { status: ServiceStatus; className?: string }) {
  if (status === "operational") return <CheckCircle2 className={cn("size-3.5 text-success", className)} />;
  if (status === "degraded") return <AlertTriangle className={cn("size-3.5 text-warning", className)} />;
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

/** `null` when no day was measured: an unknown uptime is not 100 %. */
function computeSla(days: readonly StatusDay[]): number | null {
  let sum = 0;
  let count = 0;
  for (const day of days) {
    const val = day.uptime ?? STATUS_META[day.status].defaultUptime;
    if (val !== null) {
      sum += val;
      count += 1;
    }
  }
  return count > 0 ? sum / count : null;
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
      className={cn("border-t border-line-subtle pt-2.5", className)}
      {...props}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={toggle}
        className="flex w-full items-center justify-between gap-2 rounded-xs py-0.5 text-left text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="inline-flex items-center gap-1.5 font-medium">
          <ChevronRight className={cn("size-3.5 transition-transform duration-fast", isOpen && "rotate-90")} />
          {title}
          <span className="rounded-pill bg-muted px-1.5 py-0.5 font-mono text-2xs text-foreground tabular-nums">
            {incidents.length}
          </span>
        </span>
        <span className="text-2xs">{isOpen ? "Hide details" : "Inspect"}</span>
      </button>

      {isOpen && (
        <ul className="mt-2 flex flex-col gap-2">
          {incidents.map((inc, i) => {
            const meta = STATUS_META[inc.status];
            return (
              <li
                key={inc.id}
                style={{ animationDelay: `${Math.min(i, 6) * 45}ms`, animationFillMode: "backwards" }}
                className="flex animate-enter flex-col gap-1 rounded-(--shape-md) bg-surface-sunken surface-sunken px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className={cn("size-1.5 shrink-0 rounded-full", meta.dotClass)} />
                    <span className="font-medium text-foreground">{inc.title}</span>
                    <span className={cn("text-2xs font-medium", meta.textClass)}>{meta.label}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-2xs text-muted-foreground tabular-nums">
                    {inc.duration && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" />
                        {inc.duration}
                      </span>
                    )}
                    <span>{inc.startedAt}</span>
                  </div>
                </div>
                {inc.summary && <p className="text-2xs leading-relaxed text-muted-foreground">{inc.summary}</p>}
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
  /** Bar fill: flat, or a render's marks. Default: the page's render. */
  mode?: FillMode;
  /** Material effect modifier (drives `mode` when `mode` is omitted). Default `"inherit"`. */
  effect?: EffectProp;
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

interface DayBarHandlers {
  register: (index: number, el: HTMLButtonElement | null) => void;
  activate: (index: number | null) => void;
  keyDown: (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => void;
  select: (index: number) => void;
}

/** One day. Memoised: pointing at a day renders two bars, the others step back in CSS. */
const DayBar = React.memo(function DayBar({
  day,
  index,
  locale,
  active,
  tabbable,
  revealed,
  delay,
  clickable,
  handlers,
}: {
  day: StatusDay;
  index: number;
  locale: string;
  active: boolean;
  tabbable: boolean;
  revealed: boolean;
  delay: number;
  clickable: boolean;
  handlers: DayBarHandlers;
}) {
  const meta = STATUS_META[day.status];
  const uptime = day.uptime ?? meta.defaultUptime;
  return (
    <button
      ref={(el) => handlers.register(index, el)}
      type="button"
      tabIndex={tabbable ? 0 : -1}
      aria-label={`${formatDayDate(day.date, locale)}: ${meta.label}${uptime !== null ? `, ${uptime.toFixed(2)}% uptime` : ""}`}
      data-slot="status-bars-bar"
      data-status={day.status}
      data-active={active ? "true" : undefined}
      className={cn(
        "h-full min-w-px flex-1 origin-bottom rounded-[min(var(--chart-bar-radius),2px)] outline-none transition-[transform,opacity] ease-enter motion-reduced:transition-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card",
        delay > 0 ? "duration-slow" : "duration-fast",
        !revealed && "scale-y-0",
        active ? "scale-y-[1.14]" : "group-data-scrub/track:opacity-45",
        clickable && "cursor-pointer",
      )}
      style={{ transitionDelay: `${delay}ms` }}
      onPointerEnter={() => handlers.activate(index)}
      onFocus={() => handlers.activate(index)}
      onBlur={() => handlers.activate(null)}
      onKeyDown={(e) => handlers.keyDown(e, index)}
      onClick={() => handlers.select(index)}
    >
      {/* The marks are cut in here, so the focus ring around the bar stays whole. */}
      <span
        aria-hidden
        className={cn("block size-full rounded-[inherit]", meta.barClass)}
        style={{ mask: "var(--bar-mask)" }}
      />
    </button>
  );
});

function StatusBars({
  name,
  description,
  days,
  currentStatus,
  sla,
  mode: modeProp,
  effect = "inherit",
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

  const mode = useFillMode(modeProp, effect);
  const { reduced } = useMotionPreset();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const barRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const [revealed, setRevealed] = React.useState(false);
  const [settled, setSettled] = React.useState(false);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (reduced || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      setSettled(true);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setRevealed(true);
        timer = setTimeout(() => setSettled(true), 800);
        observer.disconnect();
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [reduced]);

  const resolvedStatus: ServiceStatus = currentStatus ?? days[days.length - 1]?.status ?? "no-data";
  const resolvedSla = sla ?? computeSla(days);

  const allIncidents = React.useMemo(() => {
    const list: StatusIncident[] = [];
    for (let i = days.length - 1; i >= 0; i--) {
      const inc = days[i]?.incidents;
      if (inc?.length) list.push(...inc);
    }
    return list;
  }, [days]);

  const activateBar = (index: number) => setActiveIndex(index);

  const handleBarKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = Math.min(days.length - 1, idx + 1);
      barRefs.current[next]?.focus();
      activateBar(next);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = Math.max(0, idx - 1);
      barRefs.current[prev]?.focus();
      activateBar(prev);
    } else if (e.key === "Home") {
      e.preventDefault();
      barRefs.current[0]?.focus();
      activateBar(0);
    } else if (e.key === "End") {
      e.preventDefault();
      const last = Math.max(0, days.length - 1);
      barRefs.current[last]?.focus();
      activateBar(last);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const day = days[idx];
      if (day) onSelectDay?.(day);
    } else if (e.key === "Escape") {
      setActiveIndex(null);
    }
  };

  const live = React.useRef({ handleBarKeyDown, onSelectDay, days });
  React.useLayoutEffect(() => {
    live.current = { handleBarKeyDown, onSelectDay, days };
  });
  const [handlers] = React.useState<DayBarHandlers>(() => ({
    register: (index, el) => {
      barRefs.current[index] = el;
    },
    activate: setActiveIndex,
    keyDown: (e, index) => live.current.handleBarKeyDown(e, index),
    select: (index) => {
      const day = live.current.days[index];
      if (day) live.current.onSelectDay?.(day);
    },
  }));

  const activeDay = activeIndex !== null ? (days[activeIndex] ?? null) : null;
  const shownStatus: ServiceStatus = activeDay?.status ?? resolvedStatus;
  const shownMeta = STATUS_META[shownStatus];
  const shownUptime = activeDay ? (activeDay.uptime ?? STATUS_META[activeDay.status].defaultUptime) : resolvedSla;
  const dayNote = activeDay
    ? [
        activeDay.responseTimeMs !== undefined ? `${activeDay.responseTimeMs} ms` : null,
        activeDay.incidents?.length
          ? activeDay.incidents.length === 1
            ? activeDay.incidents[0]!.title
            : `${activeDay.incidents.length} incidents logged`
          : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

  return (
    <div
      ref={rootRef}
      data-slot="status-bars"
      data-status={resolvedStatus}
      data-mode={mode}
      className={cn(
        "@container flex w-full flex-col gap-3",
        !isBare &&
          "rounded-(--card-radius) border bg-card p-4 text-card-foreground shadow-(--card-shadow) @md:p-5 surface-card",
        className,
      )}
      {...props}
    >
      {showHeader && (
        <div data-slot="status-bars-header" aria-live="polite" className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <StatusIcon status={shownStatus} />
              <span className="truncate text-[13px] font-medium text-foreground">
                {activeDay ? formatDayDate(activeDay.date, locale) : name}
              </span>
            </div>
            <span className="min-h-4 truncate text-xs text-muted-foreground">
              {activeDay ? dayNote || shownMeta.label : description}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <span
              className={cn(
                "hidden rounded-full px-2 py-0.5 text-xs font-medium @xs:inline-flex",
                shownStatus === "operational" && "bg-success/10",
                shownStatus === "maintenance" && "bg-info/10",
                shownStatus === "degraded" && "bg-warning/10",
                shownStatus === "outage" && "bg-destructive/10",
                shownStatus === "no-data" && "bg-muted",
                shownMeta.textClass,
              )}
            >
              {shownMeta.label}
            </span>
            <span className="text-[17px] leading-none font-medium tracking-[-0.02em] text-foreground @md:text-[20px]">
              {shownUptime !== null ? (
                <NumberRoll
                  value={shownUptime}
                  locale={locale}
                  format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
                  suffix="%"
                  from={0}
                  duration={420}
                />
              ) : (
                "—"
              )}
            </span>
          </div>
        </div>
      )}

      <div className="@container relative touch-pan-y" onPointerLeave={() => setActiveIndex(null)}>
        <div
          role="group"
          aria-label={`${name} uptime history (${days.length} days)`}
          data-slot="status-bars-track"
          data-scrub={activeIndex !== null || undefined}
          className="group/track flex w-full items-stretch gap-px @[26rem]:gap-[2px]"
          style={{ height: barHeight, "--bar-mask": columnMask(mode, days.length > 45) } as React.CSSProperties}
        >
          {days.length === 0 && (
            <span className="grid flex-1 place-items-center rounded-(--shape-sm) border border-dashed border-line text-2xs text-muted-foreground">
              No day recorded yet
            </span>
          )}
          {days.map((day, idx) => (
            <DayBar
              key={`${day.date}-${idx}`}
              day={day}
              index={idx}
              locale={locale}
              active={activeIndex === idx}
              tabbable={activeIndex === null ? idx === days.length - 1 : activeIndex === idx}
              revealed={revealed}
              delay={settled || reduced ? 0 : idx * 3}
              clickable={!!onSelectDay}
              handlers={handlers}
            />
          ))}
        </div>
      </div>

      {showFooter && days.length > 0 && (
        <div className="flex items-center gap-3 text-2xs text-muted-foreground">
          <span className="shrink-0">{days.length} days ago</span>
          <span aria-hidden="true" className="h-px flex-1 bg-line-subtle" />
          <span className="shrink-0 tabular-nums">
            {activeDay
              ? `${formatDayDate(activeDay.date, locale)} · ${shownUptime !== null ? `${shownUptime.toFixed(2)}%` : "—"}`
              : resolvedSla === null
                ? "No measure yet"
                : `${resolvedSla.toFixed(2)}% uptime`}
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-line-subtle" />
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
  /** Locale of the readout. Default `"en-US"`. */
  locale?: string;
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
  locale = "en-US",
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
          "@container flex w-full flex-col overflow-hidden rounded-(--card-radius) border bg-card text-card-foreground shadow-(--card-shadow) surface-card",
          className,
        )}
        {...props}
      >
        {!hideBanner && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-line-subtle bg-surface-sunken surface-sunken px-4 py-3 @md:px-5">
            <div className="flex items-center gap-2">
              <StatusIcon status={status} className="size-4" />
              <span className="text-[13px] font-medium text-foreground">{title ?? GROUP_HEADLINES[status]}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs">
              <span className={cn("font-medium", meta.textClass)}>{GROUP_HEADLINES[status]}</span>
              {sla !== undefined && (
                <span className="text-[13px] font-medium text-foreground tabular-nums">
                  <NumberRoll
                    value={sla}
                    locale={locale}
                    format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
                    suffix={<span className="ml-1 text-xs font-normal text-muted-foreground">% SLA</span>}
                    from={0}
                    duration={800}
                  />
                </span>
              )}
            </div>
          </div>
        )}
        <div className="divide-y divide-line-subtle [&>[data-slot=status-bars]]:p-4 @md:[&>[data-slot=status-bars]]:px-5">
          {children}
        </div>
      </div>
    </StatusBarsGroupContext.Provider>
  );
}

export { StatusBars, StatusBarsGroup, StatusBarsIncidents };
