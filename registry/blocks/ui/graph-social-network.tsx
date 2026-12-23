/**
 * Social network — about 300 people, their communities found by Louvain and
 * coloured by it, packed by community or laid out by ForceAtlas2 (in a
 * worker), with the number of communities and the modularity, a legend that
 * filters communities, search, tooltips, a details panel and a minimap. The
 * people and ties are built from a seed; pass `nodes` and `edges` for yours.
 *
 * Main props: `nodes`, `edges` (`{ id, label, city?, joined? }`,
 * `{ source, target, weight? }`), `resolution` (Louvain, default 1),
 * `title`, `className`.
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
} from "@/registry/graph/ui/graph/graph";
import { GraphControls } from "@/registry/graph/ui/graph/graph-controls";
import { applyLayout, GraphCommunities, GraphLayout } from "@/registry/graph/ui/graph/graph-layout";
import { GraphLegend } from "@/registry/graph/ui/graph/graph-legend";
import { GraphMinimap } from "@/registry/graph/ui/graph/graph-minimap";
import { GraphNodeDetails } from "@/registry/graph/ui/graph/graph-node-details";
import { GraphSearch } from "@/registry/graph/ui/graph/graph-search";
import { GraphTooltip } from "@/registry/graph/ui/graph/graph-tooltip";

const FIRST = [
  "Alix",
  "Basile",
  "Camille",
  "Diane",
  "Elio",
  "Fanny",
  "Gabin",
  "Héloïse",
  "Iris",
  "Jules",
  "Kenza",
  "Lina",
  "Marius",
  "Nina",
  "Oscar",
  "Pia",
  "Rayan",
  "Sacha",
  "Théo",
  "Ulysse",
  "Victor",
  "Yasmine",
  "Zélie",
  "Aaron",
  "Bérénice",
  "Côme",
  "Elsa",
  "Félix",
  "Inès",
  "Louis",
];
const LAST = [
  "Arnaud",
  "Blanc",
  "Chevalier",
  "Durand",
  "Fabre",
  "Gauthier",
  "Henry",
  "Joly",
  "Lambert",
  "Mercier",
  "Noël",
  "Perrin",
  "Roux",
  "Schmitt",
  "Vidal",
];
const CITIES = ["Paris", "Lyon", "Lille", "Nantes", "Bordeaux", "Marseille", "Toulouse", "Strasbourg"];
const GROUPS = [52, 46, 44, 38, 36, 32, 28, 24];

function socialData(): { nodes: GraphNodeInput[]; edges: GraphEdgeInput[] } {
  const rand = seededRandom(23);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)] as T;
  const nodes: GraphNodeInput[] = [];
  const groups: string[][] = [];
  GROUPS.forEach((size, g) => {
    const members: string[] = [];
    const city = CITIES[g % CITIES.length];
    for (let i = 0; i < size; i++) {
      const id = `u${nodes.length}`;
      members.push(id);
      nodes.push({
        id,
        label: `${pick(FIRST)} ${pick(LAST)}`,
        city: rand() < 0.8 ? city : pick(CITIES),
        joined: 2012 + Math.floor(rand() * 13),
      });
    }
    groups.push(members);
  });
  const edges: GraphEdgeInput[] = [];
  const seen = new Set<string>();
  const tie = (a: string, b: string, weight: number) => {
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (a === b || seen.has(key)) return;
    seen.add(key);
    edges.push({ source: a, target: b, weight });
  };
  // A planted partition: dense inside a group, a few ties across, a handful of brokers.
  for (const members of groups) {
    for (const a of members) {
      const k = 2 + Math.floor(rand() * 4);
      for (let i = 0; i < k; i++) tie(a, pick(members), 1 + Math.floor(rand() * 4));
      if (rand() < 0.08) tie(a, pick(pick(groups)), 1);
    }
  }
  for (let i = 0; i < 6; i++) {
    const broker = pick(pick(groups));
    for (let j = 0; j < 5; j++) tie(broker, pick(pick(groups)), 2);
  }
  return { nodes, edges };
}

export interface GraphSocialNetworkProps extends Omit<React.ComponentProps<"section">, "title"> {
  nodes?: GraphNodeInput[];
  edges?: GraphEdgeInput[];
  resolution?: number;
  title?: React.ReactNode;
}

export function GraphSocialNetwork({
  nodes,
  edges,
  resolution = 1,
  title = "Community detection",
  className,
  ...props
}: GraphSocialNetworkProps) {
  const graph = React.useMemo(() => {
    const data = nodes ? { nodes, edges: edges ?? [] } : socialData();
    const g = toGraph(data.nodes, data.edges, { seed: 9 });
    applyLayout(g, "force", { iterations: 120 });
    return g;
  }, [nodes, edges]);
  const phone = useIsMobile();
  const [found, setFound] = React.useState<{ count: number; modularity: number } | null>(null);
  // Louvain only numbers its groups: each one goes by the person everyone in it knows.
  const [leaders, setLeaders] = React.useState<Record<string, string>>({});
  const onDetect = (result: { count: number; modularity: number }) => {
    const best = new Map<string, { degree: number; label: string }>();
    graph.forEachNode((id, a) => {
      const group = String(a.community);
      const degree = graph.degree(id);
      if (degree > (best.get(group)?.degree ?? -1)) best.set(group, { degree, label: String(a.label ?? id) });
    });
    setLeaders(Object.fromEntries([...best].map(([group, b]) => [group, b.label])));
    setFound(result);
  };

  return (
    <section data-slot="graph-social-network" className={cn("flex flex-col gap-3", className)} {...props}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="type-display text-lg">{title}</h2>
        <p className="text-balance text-muted-foreground text-sm tabular-nums">
          {graph.order} people · {graph.size} ties
          {found ? ` · ${found.count} communities · modularity ${found.modularity.toFixed(2)}` : ""}
        </p>
      </header>
      <Graph
        graph={graph}
        colorBy="community"
        // Only the best connected grow past the size that earns a label.
        nodeSize={{ by: "degree", range: phone ? [1.5, 7] : [2.5, 8] }}
        edgeSize={{ by: "weight", range: [0.4, 2] }}
        className="h-[clamp(28rem,calc(100dvh-9rem),52rem)] max-sm:h-[30rem]"
      >
        <GraphCommunities resolution={resolution} onDetect={onDetect} />
        <GraphLayout defaultType="circlepack" types={["circlepack", "force", "circular"]} duration={6000} />
        <GraphPanel position="top-left" variant="plain">
          <GraphSearch placeholder="Find someone…" />
        </GraphPanel>
        <GraphPanel position="top-right" className="max-h-[50%] overflow-auto max-sm:hidden">
          <GraphLegend title="Communities around" labels={leaders} />
        </GraphPanel>
        <GraphControls />
        <GraphMinimap className="max-sm:hidden" />
        <GraphTooltip />
        <GraphNodeDetails fields={{ city: "City", joined: "Joined" }} side="left" className="top-14 bottom-14" />
      </Graph>
    </section>
  );
}
