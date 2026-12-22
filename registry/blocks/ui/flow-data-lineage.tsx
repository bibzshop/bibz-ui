"use client";
/**
 * Flow data lineage — column-level lineage of a warehouse, from sources to the
 * dashboards: tables as schema nodes grouped by layer (sources, staging,
 * marts, exposures), links from column to column. Click a table to light its
 * upstream and downstream path. ELK layered with the layers as sub-flows. The
 * fixtures at the top are the only data (`tables`, `links`).
 *
 *   <FlowDataLineage tables={models} links={columnLinks} onSelect={openModel} />
 */
import { type EdgeTypes, type Node, type NodeProps, type NodeTypes, useEdgesState, useNodesState } from "@xyflow/react";
import * as React from "react";

import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { ChartLine, Database, Layers, Sparkles, Table } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { Flow, FlowControls } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowLayout, FlowLayoutControls } from "@/registry/flow/ui/flow/flow-layout";
import type { FlowNodeStatus } from "@/registry/flow/ui/flow/flow-node";
import { type FlowDataField, FlowDataNode, FlowGroupNode } from "@/registry/flow/ui/flow/flow-nodes";

// ── Data ────────────────────────────────────────────────────────────────────

export type LineageLayer = "sources" | "staging" | "marts" | "exposures";

export type LineageTable = {
  id: string;
  name: string;
  layer: LineageLayer;
  description: string;
  columns: { id: string; type: string }[];
  status?: FlowNodeStatus;
  footer?: string;
};

/** `table.column` → `table.column`. */
export type LineageLink = [from: string, to: string];

const LAYERS: Record<LineageLayer, { label: string; icon: React.ComponentType }> = {
  sources: { label: "Sources", icon: Database },
  staging: { label: "Staging", icon: Layers },
  marts: { label: "Marts", icon: Table },
  exposures: { label: "Exposures", icon: ChartLine },
};

const TABLES: LineageTable[] = [
  {
    id: "pg_orders",
    name: "postgres.orders",
    layer: "sources",
    description: "app database",
    columns: [
      { id: "id", type: "uuid" },
      { id: "customer_id", type: "uuid" },
      { id: "total_cents", type: "int" },
    ],
    footer: "synced 2 min ago",
  },
  {
    id: "stripe_charges",
    name: "stripe.charges",
    layer: "sources",
    description: "Fivetran",
    columns: [
      { id: "order_id", type: "uuid" },
      { id: "amount", type: "int" },
      { id: "status", type: "text" },
    ],
    footer: "synced 14 min ago",
  },
  {
    id: "segment_tracks",
    name: "segment.tracks",
    layer: "sources",
    description: "event stream",
    columns: [
      { id: "user_id", type: "uuid" },
      { id: "event", type: "text" },
    ],
    status: "error",
    footer: "late by 3 h",
  },
  {
    id: "stg_orders",
    name: "stg_orders",
    layer: "staging",
    description: "view",
    columns: [
      { id: "order_id", type: "uuid" },
      { id: "customer_id", type: "uuid" },
      { id: "amount", type: "numeric" },
    ],
  },
  {
    id: "stg_payments",
    name: "stg_payments",
    layer: "staging",
    description: "view",
    columns: [
      { id: "order_id", type: "uuid" },
      { id: "paid_amount", type: "numeric" },
    ],
  },
  {
    id: "stg_events",
    name: "stg_events",
    layer: "staging",
    description: "incremental",
    columns: [
      { id: "customer_id", type: "uuid" },
      { id: "event", type: "text" },
    ],
  },
  {
    id: "fct_revenue",
    name: "fct_revenue",
    layer: "marts",
    description: "table · 1.2 M rows",
    columns: [
      { id: "order_id", type: "uuid" },
      { id: "customer_id", type: "uuid" },
      { id: "revenue", type: "numeric" },
    ],
    status: "running",
    footer: "rebuilding…",
  },
  {
    id: "dim_customers",
    name: "dim_customers",
    layer: "marts",
    description: "table · 84 k rows",
    columns: [
      { id: "customer_id", type: "uuid" },
      { id: "last_seen", type: "timestamp" },
    ],
    status: "success",
  },
  {
    id: "revenue_dash",
    name: "Revenue dashboard",
    layer: "exposures",
    description: "Metabase",
    columns: [
      { id: "mrr", type: "metric" },
      { id: "arpa", type: "metric" },
    ],
  },
  {
    id: "churn_model",
    name: "Churn model",
    layer: "exposures",
    description: "ML · weekly",
    columns: [{ id: "risk", type: "score" }],
  },
];

const LINKS: LineageLink[] = [
  ["pg_orders.id", "stg_orders.order_id"],
  ["pg_orders.customer_id", "stg_orders.customer_id"],
  ["pg_orders.total_cents", "stg_orders.amount"],
  ["stripe_charges.order_id", "stg_payments.order_id"],
  ["stripe_charges.amount", "stg_payments.paid_amount"],
  ["segment_tracks.user_id", "stg_events.customer_id"],
  ["segment_tracks.event", "stg_events.event"],
  ["stg_orders.order_id", "fct_revenue.order_id"],
  ["stg_orders.customer_id", "fct_revenue.customer_id"],
  ["stg_payments.paid_amount", "fct_revenue.revenue"],
  ["stg_orders.customer_id", "dim_customers.customer_id"],
  ["stg_events.customer_id", "dim_customers.last_seen"],
  ["fct_revenue.revenue", "revenue_dash.mrr"],
  ["fct_revenue.customer_id", "revenue_dash.arpa"],
  ["dim_customers.last_seen", "churn_model.risk"],
  ["fct_revenue.revenue", "churn_model.risk"],
];

// ── Nodes ───────────────────────────────────────────────────────────────────

type TableData = LineageTable & { dimmed: boolean; index: number };
type TableNode = Node<TableData, "table">;
type LayerNode = Node<{ label: string; count: number }, "layer">;

function TableCard({ data }: NodeProps<TableNode>) {
  const Icon = data.layer === "exposures" ? Sparkles : LAYERS[data.layer].icon;
  const fields: FlowDataField[] = data.columns.map((c) => ({
    id: c.id,
    label: c.id,
    type: c.type,
    direction: data.layer === "sources" ? "out" : data.layer === "exposures" ? "in" : "both",
  }));
  return (
    <FlowDataNode
      title={<span className="font-mono">{data.name}</span>}
      description={data.description}
      icon={<Icon />}
      tone={data.layer === "sources" ? "muted" : data.layer === "exposures" ? "success" : "primary"}
      status={data.status ?? "idle"}
      fields={fields}
      footer={data.footer}
      index={data.index}
      className={cn("transition-opacity duration-base", data.dimmed && "opacity-40")}
    />
  );
}

function LayerZone({ data }: NodeProps<LayerNode>) {
  return <FlowGroupNode label={data.label} badge={data.count} resizable={false} />;
}

const NODE_TYPES: NodeTypes = { table: TableCard, layer: LayerZone };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

const handleOf = (ref: string, side: "in" | "out", layer: LineageLayer | undefined) => {
  const [table = "", column = ""] = ref.split(".");
  // Sources only have outputs and exposures only inputs: their handles carry the bare column id.
  const bare = (side === "out" && layer === "sources") || (side === "in" && layer === "exposures");
  return { table, handle: bare ? column : `${column}-${side}` };
};

export interface FlowDataLineageProps {
  tables?: LineageTable[];
  links?: LineageLink[];
  onSelect?: (table: LineageTable | null) => void;
  className?: string;
}

export function FlowDataLineage({ tables = TABLES, links = LINKS, onSelect, className }: FlowDataLineageProps) {
  const layerOf = React.useMemo(() => new Map(tables.map((t) => [t.id, t.layer])), [tables]);
  const initialNodes = React.useMemo((): Node[] => {
    const layers = (Object.keys(LAYERS) as LineageLayer[]).filter((l) => tables.some((t) => t.layer === l));
    return [
      ...layers.map(
        (l): LayerNode => ({
          id: `layer-${l}`,
          type: "layer",
          position: { x: 0, y: 0 },
          data: { label: LAYERS[l].label, count: tables.filter((t) => t.layer === l).length },
          selectable: false,
        }),
      ),
      ...tables.map(
        (t, index): TableNode => ({
          id: t.id,
          type: "table",
          position: { x: 0, y: 0 },
          parentId: `layer-${t.layer}`,
          extent: "parent",
          data: { ...t, dimmed: false, index },
        }),
      ),
    ];
  }, [tables]);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(
    links.map(([from, to]) => {
      const s = handleOf(from, "out", layerOf.get(from.split(".")[0] ?? ""));
      const t = handleOf(to, "in", layerOf.get(to.split(".")[0] ?? ""));
      return {
        id: `${from}->${to}`,
        source: s.table,
        sourceHandle: s.handle,
        target: t.table,
        targetHandle: t.handle,
        type: "flow",
        data: { path: "bezier" },
      };
    }),
  );

  const phone = useIsMobile();
  const select = (id: string | null) => {
    const up = new Set<string>();
    const down = new Set<string>();
    const walk = (from: string, seen: Set<string>, dir: "up" | "down") => {
      for (const e of edges) {
        const [a, b] = dir === "down" ? [e.source, e.target] : [e.target, e.source];
        if (a === from && !seen.has(b)) {
          seen.add(b);
          walk(b, seen, dir);
        }
      }
    };
    if (id) {
      walk(id, up, "up");
      walk(id, down, "down");
    }
    const lit = new Set([...(id ? [id] : []), ...up, ...down]);
    setNodes((ns) =>
      ns.map((n) => (n.type === "table" ? { ...n, data: { ...n.data, dimmed: id !== null && !lit.has(n.id) } } : n)),
    );
    setEdges((es) =>
      es.map((e) => {
        const on = id !== null && lit.has(e.source) && lit.has(e.target);
        return {
          ...e,
          data: { ...e.data, status: id === null ? "idle" : on ? "active" : "muted", pulse: on, current: on },
        };
      }),
    );
    onSelect?.(id ? (tables.find((t) => t.id === id) ?? null) : null);
  };

  return (
    <div
      className={cn(
        "h-[clamp(28rem,calc(100dvh-6rem),46rem)] w-full overflow-hidden rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <Flow
        id="flow-data-lineage"
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={(_, node) => node.type === "table" && select(node.id)}
        onPaneClick={() => select(null)}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        nodesConnectable={false}
        minZoom={0.15}
        fitView
        // On a phone it opens legible, on its first nodes, and pans.
        fitViewOptions={phone ? { minZoom: 0.75 } : undefined}
      >
        <FlowLayout engine="elk" direction="LR" spacing={28} rankSpacing={80}>
          <FlowLayoutControls engines={[]} algorithms={[]} directions={[]} className="max-sm:hidden" />
        </FlowLayout>
        <FlowControls showLock={false} />
      </Flow>
    </div>
  );
}
