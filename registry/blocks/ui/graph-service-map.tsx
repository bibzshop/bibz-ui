/**
 * Service dependency map — about 120 services in five tiers (edge, frontend,
 * core, data, external), with arrows from caller to callee, edges as thick
 * as their traffic and nodes as large as their number of dependents. Hover
 * shows a service's calls, a click opens its owner, traffic, latency and
 * status; the legend hides a tier. The services in trouble (`status` other
 * than "healthy") are listed over the map, the ones down first: a click flies
 * to one. Built from a seed; pass `nodes` and `edges` for your own.
 *
 * Main props: `nodes`, `edges` (`{ id, label, category (tier), owner?,
 * status?, p95?, rps? }`, `{ source, target, weight (rps)? }`), `title`,
 * `className`.
 */
"use client";

import * as React from "react";
import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { cn } from "@/registry/core/lib/utils";
import {
  Graph,
  type GraphEdgeInput,
  type GraphNodeInput,
  GraphPanel,
  seededRandom,
  toGraph,
  useGraph,
} from "@/registry/graph/ui/graph/graph";
import { GraphControls } from "@/registry/graph/ui/graph/graph-controls";
import { applyLayout, GraphLayout } from "@/registry/graph/ui/graph/graph-layout";
import { GraphLegend } from "@/registry/graph/ui/graph/graph-legend";
import { GraphNodeDetails } from "@/registry/graph/ui/graph/graph-node-details";
import { GraphSearch } from "@/registry/graph/ui/graph/graph-search";
import { GraphTooltip } from "@/registry/graph/ui/graph/graph-tooltip";

const TIERS = ["Edge", "Frontend", "Core", "Data", "External"] as const;
const EDGE = ["cdn", "gateway", "auth-proxy", "waf", "rate-limiter"];
const FRONTEND = ["web", "mobile-bff", "admin", "partner-api", "graphql", "webhooks-in", "docs"];
const DOMAINS = [
  "users",
  "orders",
  "payments",
  "catalog",
  "search",
  "cart",
  "inventory",
  "shipping",
  "pricing",
  "reviews",
  "notifications",
  "billing",
  "auth",
  "recommendations",
  "analytics",
  "fraud",
  "loyalty",
  "media",
  "chat",
  "support",
];
const DATA = [
  "postgres-main",
  "postgres-billing",
  "postgres-orders",
  "redis-cache",
  "redis-sessions",
  "kafka",
  "elasticsearch",
  "clickhouse",
  "s3-media",
  "vector-db",
  "mongo-reviews",
  "rabbitmq",
];
const EXTERNAL = [
  "stripe",
  "adyen",
  "sendgrid",
  "twilio",
  "google-maps",
  "sentry",
  "openai",
  "algolia",
  "slack",
  "ups",
];
const TEAMS = ["Platform", "Commerce", "Growth", "Payments", "Data", "Trust"];

function serviceData(): { nodes: GraphNodeInput[]; edges: GraphEdgeInput[] } {
  const rand = seededRandom(31);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)] as T;
  const status = () => (rand() < 0.92 ? "healthy" : "degraded");
  const nodes: GraphNodeInput[] = [];
  const add = (id: string, tier: (typeof TIERS)[number]) => {
    const owner = tier === "External" ? "Vendor" : pick(TEAMS);
    // One service is out, so the map has a story to tell.
    const state = id === "payments-api" ? "down" : status();
    const slow = state === "healthy" ? 1 : 6;
    nodes.push({
      id,
      label: id,
      category: tier,
      owner,
      status: state,
      p95: `${Math.round((8 + rand() * (tier === "External" ? 400 : 160)) * slow)} ms`,
    });
  };
  for (const id of EDGE) add(id, "Edge");
  for (const id of FRONTEND) add(id, "Frontend");
  const core: string[] = [];
  for (const d of DOMAINS) {
    for (const kind of ["api", "worker", "cron"]) {
      if (kind !== "api" && rand() < (kind === "worker" ? 0.35 : 0.7)) continue;
      const id = `${d}-${kind}`;
      core.push(id);
      add(id, "Core");
    }
  }
  for (const id of DATA) add(id, "Data");
  for (const id of EXTERNAL) add(id, "External");

  const edges: GraphEdgeInput[] = [];
  const seen = new Set<string>();
  const call = (from: string, to: string, rps: number) => {
    const key = `${from}>${to}`;
    if (from === to || seen.has(key)) return;
    seen.add(key);
    edges.push({ source: from, target: to, weight: rps });
  };
  for (const e of EDGE) for (let i = 0; i < 3; i++) call(e, pick(FRONTEND), 400 + Math.round(rand() * 2000));
  const apis = core.filter((c) => c.endsWith("-api"));
  for (const f of FRONTEND) for (let i = 0; i < 5; i++) call(f, pick(apis), 50 + Math.round(rand() * 900));
  for (const c of core) {
    const domain = c.split("-")[0];
    if (!c.endsWith("-api")) call(c, `${domain}-api`, 5 + Math.round(rand() * 80));
    for (let i = 0; i < 1 + Math.floor(rand() * 3); i++) call(c, pick(apis), 10 + Math.round(rand() * 300));
    for (let i = 0; i < 1 + Math.floor(rand() * 2); i++) call(c, pick(DATA), 20 + Math.round(rand() * 1200));
    if (rand() < 0.35) call(c, pick(EXTERNAL), 1 + Math.round(rand() * 60));
  }
  const dependents = new Map<string, number>();
  for (const e of edges) dependents.set(e.target, (dependents.get(e.target) ?? 0) + 1);
  for (const n of nodes) n.dependents = dependents.get(n.id) ?? 0;
  return { nodes, edges };
}

interface Trouble {
  id: string;
  label: string;
  down: boolean;
  p95?: string;
}

/** What needs a person, worst first: each row flies to its service and opens it. */
function TroubleList({ services }: { services: Trouble[] }) {
  const { select, focus, selected } = useGraph();
  return (
    <div className="flex w-56 flex-col p-1.5 text-sm">
      <p className="m-0 px-1.5 pt-0.5 pb-1 text-xs font-medium text-muted-foreground">Needs attention</p>
      <ul className="m-0 flex max-h-48 list-none flex-col gap-px overflow-y-auto p-0">
        {services.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              aria-pressed={selected === s.id}
              onClick={() => {
                select(s.id);
                focus(s.id);
              }}
              className="press flex w-full items-center gap-2 rounded-(--control-radius) px-1.5 py-1 text-left outline-none transition-colors duration-fast hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 aria-pressed:bg-accent"
            >
              <span
                aria-hidden
                className={cn("size-2 shrink-0 rounded-pill", s.down ? "bg-destructive" : "bg-warning")}
              />
              <span className="truncate">{s.label}</span>
              <span
                className={cn(
                  "ml-auto shrink-0 text-xs",
                  s.down ? "text-destructive" : "text-muted-foreground tabular-nums",
                )}
              >
                {s.down ? "Down" : (s.p95 ?? "Degraded")}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface GraphServiceMapProps extends Omit<React.ComponentProps<"section">, "title"> {
  nodes?: GraphNodeInput[];
  edges?: GraphEdgeInput[];
  title?: React.ReactNode;
}

export function GraphServiceMap({
  nodes,
  edges,
  title = "Service dependencies",
  className,
  ...props
}: GraphServiceMapProps) {
  const graph = React.useMemo(() => {
    const data = nodes ? { nodes, edges: edges ?? [] } : serviceData();
    const g = toGraph(data.nodes, data.edges, { directed: true, seed: 4 });
    applyLayout(g, "force", { iterations: 200, settings: { linLogMode: true } });
    return g;
  }, [nodes, edges]);
  const phone = useIsMobile();
  const trouble = React.useMemo(
    () =>
      graph
        .filterNodes((_, a) => a.status !== undefined && a.status !== "healthy")
        .map((id): Trouble => {
          const a = graph.getNodeAttributes(id);
          return {
            id,
            label: String(a.label ?? id),
            down: a.status === "down",
            ...(a.p95 === undefined ? {} : { p95: String(a.p95) }),
          };
        })
        .sort((a, b) => Number(b.down) - Number(a.down)),
    [graph],
  );

  return (
    <section data-slot="graph-service-map" className={cn("flex flex-col gap-3", className)} {...props}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="type-display text-lg">{title}</h2>
        <p className="text-muted-foreground text-sm tabular-nums">
          {graph.order} services · {graph.size} calls · {trouble.length} need attention
        </p>
      </header>
      <Graph
        graph={graph}
        categories={TIERS}
        nodeSize={{ by: "dependents", range: phone ? [2, 10] : [4, 16] }}
        edgeSize={{ by: "weight", range: [0.4, 3.5] }}
        className="h-[clamp(28rem,calc(100dvh-9rem),52rem)] max-sm:h-[30rem]"
      >
        <GraphLayout
          autoStart={false}
          types={["force", "circlepack", "circular"]}
          settings={{ linLogMode: true }}
          iterations={200}
        />
        <GraphPanel position="top-left" variant="plain">
          <GraphSearch placeholder="Find a service…" />
        </GraphPanel>
        {trouble.length > 0 && (
          <GraphPanel position="top-right" className="max-sm:hidden">
            <TroubleList services={trouble} />
          </GraphPanel>
        )}
        <GraphPanel position="bottom-right" className="max-sm:hidden">
          <GraphLegend title="Tiers" />
        </GraphPanel>
        <GraphControls />
        <GraphTooltip />
        <GraphNodeDetails
          fields={{ owner: "Owner", status: "Status", p95: "p95 latency", dependents: "Dependents" }}
          side="left"
          className="top-14 bottom-14"
        />
      </Graph>
    </section>
  );
}
