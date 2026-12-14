/**
 * Citation graph — about 320 papers from 1996 to 2025 in six fields, each
 * citing earlier ones (preferential attachment: the cited get cited), with
 * arrows from citing to cited and nodes as large as their citation count.
 * Search by title, filter fields in the legend, open a paper's year, venue,
 * authors and references, and find your way with the minimap. Built from a
 * seed; pass `nodes` and `edges` for your own.
 *
 * Main props: `nodes`, `edges` (`{ id, label (title), category (field),
 * year?, venue?, authors?, citations? }`, `{ source (citing), target
 * (cited) }`), `title`, `className`.
 */
"use client";

import * as React from "react";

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
import { applyLayout, GraphLayout } from "@/registry/graph/ui/graph/graph-layout";
import { GraphLegend } from "@/registry/graph/ui/graph/graph-legend";
import { GraphMinimap } from "@/registry/graph/ui/graph/graph-minimap";
import { GraphNodeDetails } from "@/registry/graph/ui/graph/graph-node-details";
import { GraphSearch } from "@/registry/graph/ui/graph/graph-search";
import { GraphTooltip } from "@/registry/graph/ui/graph/graph-tooltip";

const FIELDS: Record<string, { venues: string[]; topics: string[] }> = {
  "Machine learning": {
    venues: ["NeurIPS", "ICML", "ICLR"],
    topics: [
      "gradient descent",
      "kernel methods",
      "attention",
      "generalization",
      "representation learning",
      "meta-learning",
    ],
  },
  "Computer vision": {
    venues: ["CVPR", "ICCV", "ECCV"],
    topics: [
      "object detection",
      "segmentation",
      "optical flow",
      "image synthesis",
      "3D reconstruction",
      "visual tracking",
    ],
  },
  Language: {
    venues: ["ACL", "EMNLP", "NAACL"],
    topics: [
      "parsing",
      "machine translation",
      "language models",
      "question answering",
      "summarization",
      "word embeddings",
    ],
  },
  Robotics: {
    venues: ["ICRA", "RSS", "IROS"],
    topics: ["motion planning", "grasping", "SLAM", "legged locomotion", "imitation learning", "control"],
  },
  Theory: {
    venues: ["STOC", "FOCS", "COLT"],
    topics: ["sample complexity", "online learning", "approximation", "lower bounds", "bandits", "PAC learning"],
  },
  Systems: {
    venues: ["OSDI", "SOSP", "MLSys"],
    topics: ["distributed training", "compilers", "scheduling", "storage", "inference serving", "fault tolerance"],
  },
};
const OPENERS = [
  "Towards",
  "Revisiting",
  "Scalable",
  "On the limits of",
  "Learning",
  "Efficient",
  "A theory of",
  "Robust",
  "Rethinking",
  "Beyond",
];
const CLOSERS = [
  "at scale",
  "without labels",
  "in practice",
  "with guarantees",
  "for the long tail",
  "from scratch",
  "under shift",
  "revisited",
];
const AUTHORS = [
  "Bengio",
  "Hinton",
  "Li",
  "Wang",
  "Chen",
  "Müller",
  "Kowalski",
  "Okafor",
  "Sato",
  "Dubois",
  "Haddad",
  "Ivanova",
  "Park",
  "Rossi",
  "Santos",
  "Nakamura",
];

function citationData(): { nodes: GraphNodeInput[]; edges: GraphEdgeInput[] } {
  const rand = seededRandom(47);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)] as T;
  const fields = Object.keys(FIELDS);
  const nodes: GraphNodeInput[] = [];
  const edges: GraphEdgeInput[] = [];
  const cited: number[] = [];
  const total = 320;
  for (let i = 0; i < total; i++) {
    const year = 1996 + Math.floor((i / total) * 30);
    const field = rand() < 0.5 && i > 0 ? String(nodes[Math.floor(rand() * i)]?.category) : pick(fields);
    const { venues, topics } = FIELDS[field] ?? { venues: ["arXiv"], topics: ["methods"] };
    const label = `${pick(OPENERS)} ${pick(topics)} ${pick(CLOSERS)}`;
    const id = `paper-${i}`;
    nodes.push({
      id,
      label: label.charAt(0).toUpperCase() + label.slice(1),
      category: field,
      year,
      venue: `${pick(venues)} ${year}`,
      authors: `${pick(AUTHORS)}, ${pick(AUTHORS)}${rand() < 0.5 ? " et al." : ""}`,
    });
    cited.push(0);
    if (i === 0) continue;
    // Cite 2–7 earlier papers, mostly in the same field, the cited more often.
    const want = Math.min(i, 2 + Math.floor(rand() * 6));
    const refs = new Set<number>();
    for (let tries = 0; refs.size < want && tries < want * 12; tries++) {
      const j = Math.floor(rand() * i);
      const sameField = nodes[j]?.category === field;
      const p = (((cited[j] ?? 0) + 1) / (Math.sqrt(i) + 1)) * (sameField ? 1 : 0.25);
      if (rand() < p) refs.add(j);
    }
    for (const j of refs) {
      edges.push({ source: id, target: `paper-${j}` });
      cited[j] = (cited[j] ?? 0) + 1;
    }
  }
  nodes.forEach((n, i) => {
    n.citations = cited[i] ?? 0;
  });
  return { nodes, edges };
}

export interface GraphCitationsProps extends Omit<React.ComponentProps<"section">, "title"> {
  nodes?: GraphNodeInput[];
  edges?: GraphEdgeInput[];
  title?: React.ReactNode;
}

export function GraphCitations({ nodes, edges, title = "Citation graph", className, ...props }: GraphCitationsProps) {
  const graph = React.useMemo(() => {
    const data = nodes ? { nodes, edges: edges ?? [] } : citationData();
    const g = toGraph(data.nodes, data.edges, { directed: true, seed: 8 });
    applyLayout(g, "force", { iterations: 160 });
    return g;
  }, [nodes, edges]);
  const fields = React.useMemo(() => Object.keys(FIELDS), []);

  return (
    <section data-slot="graph-citations" className={cn("flex flex-col gap-3", className)} {...props}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display font-semibold text-lg">{title}</h2>
        <p className="text-muted-foreground text-sm tabular-nums">
          {graph.order} papers · {graph.size} citations
        </p>
      </header>
      <Graph
        graph={graph}
        categories={fields}
        nodeSize={{ by: "citations", range: [2.5, 18] }}
        labels="auto"
        className="h-[clamp(28rem,calc(100dvh-9rem),52rem)]"
      >
        <GraphLayout autoStart={false} types={["force", "circlepack"]} iterations={160} />
        <GraphPanel position="top-left" variant="plain">
          <GraphSearch placeholder="Search titles…" />
        </GraphPanel>
        <GraphPanel position="top-right" className="max-sm:hidden">
          <GraphLegend title="Fields" />
        </GraphPanel>
        <GraphControls />
        <GraphMinimap className="max-sm:hidden" />
        <GraphTooltip />
        <GraphNodeDetails
          side="left"
          fields={{ year: "Year", venue: "Venue", authors: "Authors", citations: "Cited by" }}
          className="top-14 bottom-14"
        />
      </Graph>
    </section>
  );
}
