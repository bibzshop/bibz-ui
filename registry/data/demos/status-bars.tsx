import {
  type ServiceStatus,
  StatusBars,
  StatusBarsGroup,
  type StatusDay,
  type StatusIncident,
} from "@/registry/data/ui/status-bars";

export const layout = "padded";

function buildUptimeDays(
  totalDays: number,
  overrides: Record<
    number,
    { status: ServiceStatus; uptime: number; responseTimeMs?: number; incidents?: StatusIncident[] }
  >,
  baseLatency = 42,
): StatusDay[] {
  const end = new Date(Date.UTC(2026, 5, 30, 12, 0, 0));
  return Array.from({ length: totalDays }, (_, idx) => {
    const daysAgo = totalDays - 1 - idx;
    const dt = new Date(end.getTime() - daysAgo * 86_400_000);
    const iso = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
    const ov = overrides[daysAgo];
    if (ov) {
      return {
        date: iso,
        status: ov.status,
        uptime: ov.uptime,
        responseTimeMs: ov.responseTimeMs ?? baseLatency + 85,
        incidents: ov.incidents,
      };
    }
    return {
      date: iso,
      status: "operational",
      uptime: 100,
      responseTimeMs: baseLatency + ((idx * 17) % 14),
    };
  });
}

const API_DAYS = buildUptimeDays(
  90,
  {
    62: {
      status: "maintenance",
      uptime: 100,
      responseTimeMs: 48,
      incidents: [
        {
          id: "inc-api-1",
          title: "Zero-downtime TLS certificate rotation",
          status: "maintenance",
          startedAt: "Apr 29 · 02:00 UTC",
          duration: "12m",
          summary: "Edge proxies reloaded certificates in rolling batches without dropped connections.",
        },
      ],
    },
    14: {
      status: "degraded",
      uptime: 99.64,
      responseTimeMs: 182,
      incidents: [
        {
          id: "inc-api-2",
          title: "Elevated p99 latency in eu-west-3",
          status: "degraded",
          startedAt: "Jun 16 · 14:12 UTC",
          duration: "21m",
          summary: "Traffic shifted away from a saturated transit peer; latency returned to baseline.",
        },
      ],
    },
  },
  36,
);

const AUTH_DAYS = buildUptimeDays(
  90,
  {
    88: { status: "no-data", uptime: 100, responseTimeMs: 0 },
    87: { status: "no-data", uptime: 100, responseTimeMs: 0 },
    31: {
      status: "degraded",
      uptime: 99.18,
      responseTimeMs: 215,
      incidents: [
        {
          id: "inc-auth-1",
          title: "Delayed OAuth token refresh spikes",
          status: "degraded",
          startedAt: "May 30 · 09:44 UTC",
          duration: "34m",
          summary: "Read-replica failover caused brief session validation queuing.",
        },
      ],
    },
  },
  54,
);

const WEBHOOK_DAYS = buildUptimeDays(
  90,
  {
    45: {
      status: "outage",
      uptime: 96.4,
      responseTimeMs: 640,
      incidents: [
        {
          id: "inc-wh-1",
          title: "Webhook delivery queue stalled",
          status: "outage",
          startedAt: "May 16 · 18:05 UTC",
          duration: "52m",
          summary: "Dead-letter worker backlog exhausted connection pool; all queued events delivered after drain.",
        },
      ],
    },
    8: {
      status: "degraded",
      uptime: 99.45,
      responseTimeMs: 164,
      incidents: [
        {
          id: "inc-wh-2",
          title: "Retry burst on downstream timeouts",
          status: "degraded",
          startedAt: "Jun 22 · 11:30 UTC",
          duration: "14m",
          summary: "Automatic exponential backoff isolated affected tenants without data loss.",
        },
      ],
    },
  },
  68,
);

export default function StatusBarsDemo() {
  return (
    <StatusBarsGroup title="Production infrastructure" status="operational" sla={99.91}>
      <StatusBars name="API Gateway" description="Global edge · 14 POPs" days={API_DAYS} />
      <StatusBars name="Auth & Billing" description="Session tokens & Stripe sync" days={AUTH_DAYS} />
      <StatusBars name="Realtime Webhooks" description="Signed event delivery" days={WEBHOOK_DAYS} />
    </StatusBarsGroup>
  );
}

export const variants = {
  DitherBars: () => <StatusBars name="API Gateway" description="Ordered dither" days={API_DAYS} mode="dither" />,
  DotBars: () => <StatusBars name="API Gateway" description="Dot matrix" days={API_DAYS} mode="dot" />,
  PixelBars: () => <StatusBars name="API Gateway" description="Pixels" days={API_DAYS} mode="pixel" />,
  SingleService: () => <StatusBars name="API Gateway" description="90-day edge availability" days={API_DAYS} />,
  WithOpenIncidents: () => (
    <StatusBars name="Realtime Webhooks" description="Signed event delivery" days={WEBHOOK_DAYS} defaultIncidentsOpen />
  ),
  NewService: () => <StatusBars name="Edge cache" description="Added today" days={[]} />,
  ThirtyDayCompact: () => (
    <StatusBars name="Search Index" days={API_DAYS.slice(-30)} barHeight={20} showIncidents={false} />
  ),
};

export const props = [
  {
    name: "name",
    type: "string",
    description: "Service display name shown in the header.",
  },
  {
    name: "days",
    type: "StatusDay[]",
    description: "Chronological daily status items `{ date, status, uptime?, responseTimeMs?, incidents? }`.",
  },
  {
    name: "currentStatus",
    type: '"operational" | "degraded" | "outage" | "maintenance" | "no-data"',
    description: "Overrides the status inferred from the latest day.",
  },
  {
    name: "sla",
    type: "number",
    description: "Overrides the aggregate SLA percentage computed from `days`.",
  },
  {
    name: "mode",
    type: '"default" | "dot" | "pixel" | "dither" | "halftone" | "lines"',
    default: "the page's render",
    description: "Bar fill: flat status colours, dot matrix or ordered dither.",
  },
  {
    name: "barHeight",
    type: "number",
    default: "28",
    description: "Height of the vertical daily status bars in pixels.",
  },
  {
    name: "showIncidents",
    type: "boolean",
    default: "true",
    description: "Renders the expandable `StatusBarsIncidents` list below when incidents exist.",
  },
  {
    name: "defaultIncidentsOpen",
    type: "boolean",
    default: "false",
    description: "Starts the incident log expanded.",
  },
  {
    name: "StatusBarsGroup",
    type: "component",
    description: "Stacks multiple `StatusBars` rows inside one card with an aggregate status banner.",
  },
];
