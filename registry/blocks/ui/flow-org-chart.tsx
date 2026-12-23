"use client";
/**
 * Flow org chart — a company chart laid out as a tree: one card per person
 * (initials in the team's tint, name, role), reports folding under their
 * manager. It opens on the first levels (`defaultDepth`; one on a phone), the
 * rest is a click away. The fixtures at the top are the only data; pass yours
 * through `people` (each with its `manager`).
 *
 *   <FlowOrgChart people={staff} direction="LR" />
 */
import { type EdgeTypes, type Node, type NodeProps, type NodeTypes, Position, useReactFlow } from "@xyflow/react";
import * as React from "react";

import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { personInitials } from "@/registry/blocks/lib/person-tone";
import { ChevronDown, ChevronRight } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { Flow, FlowControls } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import { FlowLayout, FlowLayoutControls, type FlowLayoutDirection } from "@/registry/flow/ui/flow/flow-layout";
import { FlowNode } from "@/registry/flow/ui/flow/flow-node";

// ── Data ────────────────────────────────────────────────────────────────────

export type OrgPerson = {
  id: string;
  name: string;
  role: string;
  team: string;
  /** Id of the manager; none for the top of the chart. */
  manager?: string;
};

const PEOPLE: OrgPerson[] = [
  { id: "ceo", name: "Amara Okafor", role: "Chief Executive", team: "Leadership" },
  { id: "cto", name: "Lukas Brandt", role: "CTO", team: "Engineering", manager: "ceo" },
  { id: "cpo", name: "Inès Morel", role: "CPO", team: "Product", manager: "ceo" },
  { id: "cfo", name: "Daniel Reyes", role: "CFO", team: "Finance", manager: "ceo" },
  { id: "coo", name: "Mei Tanaka", role: "COO", team: "Operations", manager: "ceo" },
  { id: "vp-platform", name: "Sofia Lindqvist", role: "VP Platform", team: "Engineering", manager: "cto" },
  { id: "vp-apps", name: "Omar Haddad", role: "VP Applications", team: "Engineering", manager: "cto" },
  { id: "security", name: "Priya Nair", role: "Head of Security", team: "Engineering", manager: "cto" },
  { id: "infra", name: "Jonas Weber", role: "Infra lead", team: "Platform", manager: "vp-platform" },
  { id: "data", name: "Chloé Martin", role: "Data lead", team: "Platform", manager: "vp-platform" },
  { id: "web", name: "Ethan Clarke", role: "Web lead", team: "Applications", manager: "vp-apps" },
  { id: "mobile", name: "Yuki Sato", role: "Mobile lead", team: "Applications", manager: "vp-apps" },
  { id: "design", name: "Lea Rossi", role: "Design director", team: "Product", manager: "cpo" },
  { id: "pm", name: "Noah Kim", role: "Group PM", team: "Product", manager: "cpo" },
  { id: "fpa", name: "Grace Liu", role: "FP&A lead", team: "Finance", manager: "cfo" },
  { id: "people", name: "Hugo Dubois", role: "People partner", team: "Operations", manager: "coo" },
  { id: "support", name: "Zara Ahmed", role: "Support lead", team: "Operations", manager: "coo" },
];

// ── Nodes ───────────────────────────────────────────────────────────────────

const TEAM_TONE: Record<string, string> = {
  Leadership: "bg-primary text-primary-foreground",
  Engineering: "bg-info/15 text-info",
  Platform: "bg-info/15 text-info",
  Applications: "bg-info/15 text-info",
  Product: "bg-success/15 text-success",
  Finance: "bg-warning/15 text-warning",
  Operations: "bg-muted text-muted-foreground",
};

type PersonData = OrgPerson & { reports: number; folded: boolean; index: number };
type PersonNode = Node<PersonData, "person">;

function PersonCard({
  id,
  data,
  sourcePosition = Position.Bottom,
  targetPosition = Position.Top,
}: NodeProps<PersonNode>) {
  const { setNodes, getEdges } = useReactFlow();
  const toggle = () => {
    const edges = getEdges();
    const below = new Set<string>();
    const walk = (from: string) => {
      for (const e of edges)
        if (e.source === from && !below.has(e.target)) {
          below.add(e.target);
          walk(e.target);
        }
    };
    walk(id);
    const fold = !data.folded;
    setNodes((ns) =>
      ns.map((n) =>
        n.id === id
          ? { ...n, data: { ...n.data, folded: fold } }
          : below.has(n.id)
            ? { ...n, hidden: fold, data: { ...n.data, folded: false } }
            : n,
      ),
    );
  };
  return (
    <FlowNode index={data.index} className="w-46 min-w-0">
      {data.manager ? <FlowHandle type="target" position={targetPosition} /> : null}
      <div data-slot="org-person" title={data.team} className="flex items-center gap-2.5 p-2.5">
        <Avatar>
          <AvatarFallback className={cn("font-medium", TEAM_TONE[data.team])}>
            {personInitials(data.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{data.name}</p>
          <p className="truncate text-xs text-muted-foreground">{data.role}</p>
        </div>
      </div>
      {data.reports > 0 ? (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!data.folded}
          className="nodrag flex w-full items-center gap-1 border-t border-line-subtle px-2.5 py-1.5 text-xs text-muted-foreground transition-colors duration-fast outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground [&_svg]:size-3.5"
        >
          {data.reports} {data.reports === 1 ? "report" : "reports"}
          {data.folded ? <ChevronRight className="ml-auto" /> : <ChevronDown className="ml-auto" />}
        </button>
      ) : null}
      {data.reports > 0 ? <FlowHandle type="source" position={sourcePosition} /> : null}
    </FlowNode>
  );
}

const NODE_TYPES: NodeTypes = { person: PersonCard };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

export interface FlowOrgChartProps {
  people?: OrgPerson[];
  /** Default: top to bottom, left to right on a phone. */
  direction?: FlowLayoutDirection;
  /** Levels open under the top at mount. Default 2, 1 on a phone. */
  defaultDepth?: number;
  className?: string;
}

export function FlowOrgChart({ people = PEOPLE, direction, defaultDepth, className }: FlowOrgChartProps) {
  const phone = useIsMobile();
  const flow = direction ?? (phone ? "LR" : "TB");
  const open = defaultDepth ?? (phone ? 1 : 2);
  const { nodes, edges } = React.useMemo(() => {
    const managers = new Map(people.map((p) => [p.id, p.manager]));
    const depthOf = (id: string) => {
      let depth = 0;
      for (let at = managers.get(id); at && depth < people.length; at = managers.get(at)) depth++;
      return depth;
    };
    const nodes: PersonNode[] = people.map((p, index) => ({
      id: p.id,
      type: "person",
      position: { x: 0, y: 0 },
      hidden: depthOf(p.id) > open,
      data: {
        ...p,
        reports: people.filter((q) => q.manager === p.id).length,
        folded: depthOf(p.id) === open,
        index,
      },
    }));
    const edges: FlowEdgeType[] = people.flatMap((p) =>
      p.manager
        ? [
            {
              id: `${p.manager}-${p.id}`,
              source: p.manager,
              target: p.id,
              type: "flow" as const,
              data: { path: "smoothstep" as const },
            },
          ]
        : [],
    );
    return { nodes, edges };
  }, [people, open]);

  return (
    <div
      className={cn(
        "h-[clamp(28rem,calc(100dvh-6rem),46rem)] w-full overflow-hidden rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <Flow
        key={`${flow}-${open}`}
        id="flow-org-chart"
        defaultNodes={nodes}
        defaultEdges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        nodesConnectable={false}
        minZoom={0.2}
        fitView
      >
        <FlowLayout engine="dagre" direction={flow} spacing={16} rankSpacing={56}>
          <FlowLayoutControls engines={[]} directions={["TB", "LR"]} algorithms={[]} className="max-sm:hidden" />
        </FlowLayout>
        <FlowControls showLock={false} />
      </Flow>
    </div>
  );
}
