/**
 * Knowledge graph — a map of concepts across seven fields: search, a legend
 * that filters fields, a details panel with the concept's links, tooltips,
 * controls and a ForceAtlas2 layout you can run again. The data is built
 * from a seed (about 250 concepts), so it is the same on every render; pass
 * `nodes` and `edges` for your own.
 *
 * Main props: `nodes`, `edges` (`{ id, label, category, kind?, summary? }`,
 * `{ source, target, weight? }`), `title`, `className`.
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
import { applyLayout, GraphLayout } from "@/registry/graph/ui/graph/graph-layout";
import { GraphLegend } from "@/registry/graph/ui/graph/graph-legend";
import { GraphNodeDetails } from "@/registry/graph/ui/graph/graph-node-details";
import { GraphSearch } from "@/registry/graph/ui/graph/graph-search";
import { GraphTooltip } from "@/registry/graph/ui/graph/graph-tooltip";

const FIELDS: Record<string, string[]> = {
  "Computer science": [
    "Algorithms",
    "Compilers",
    "Operating systems",
    "Databases",
    "Machine learning",
    "Cryptography",
    "Networks",
    "Type systems",
    "Distributed systems",
    "Computer graphics",
    "Complexity theory",
    "Information retrieval",
  ],
  Mathematics: [
    "Linear algebra",
    "Topology",
    "Graph theory",
    "Probability",
    "Number theory",
    "Calculus",
    "Group theory",
    "Statistics",
    "Optimization",
    "Category theory",
    "Combinatorics",
    "Differential equations",
  ],
  Physics: [
    "Thermodynamics",
    "Quantum mechanics",
    "Relativity",
    "Electromagnetism",
    "Statistical mechanics",
    "Optics",
    "Particle physics",
    "Cosmology",
    "Condensed matter",
    "Fluid dynamics",
    "Acoustics",
    "Nuclear physics",
  ],
  Biology: [
    "Genetics",
    "Evolution",
    "Ecology",
    "Neuroscience",
    "Cell biology",
    "Immunology",
    "Bioinformatics",
    "Microbiology",
    "Physiology",
    "Botany",
    "Epigenetics",
    "Proteomics",
  ],
  Philosophy: [
    "Logic",
    "Epistemology",
    "Ethics",
    "Philosophy of mind",
    "Metaphysics",
    "Aesthetics",
    "Philosophy of science",
    "Phenomenology",
    "Pragmatism",
    "Political philosophy",
    "Philosophy of language",
    "Existentialism",
  ],
  Linguistics: [
    "Syntax",
    "Semantics",
    "Phonology",
    "Morphology",
    "Pragmatics",
    "Sociolinguistics",
    "Psycholinguistics",
    "Historical linguistics",
    "Computational linguistics",
    "Typology",
    "Language acquisition",
    "Discourse analysis",
  ],
  Economics: [
    "Game theory",
    "Macroeconomics",
    "Microeconomics",
    "Econometrics",
    "Behavioral economics",
    "Market design",
    "Public finance",
    "Labor economics",
    "Development economics",
    "Monetary policy",
    "Auction theory",
    "Mechanism design",
  ],
};
const ASPECTS = ["history", "methods", "open problems"];
const BRIDGES: [string, string][] = [
  ["Machine learning", "Statistics"],
  ["Machine learning", "Optimization"],
  ["Cryptography", "Number theory"],
  ["Thermodynamics", "Statistical mechanics"],
  ["Statistical mechanics", "Probability"],
  ["Neuroscience", "Philosophy of mind"],
  ["Bioinformatics", "Algorithms"],
  ["Computational linguistics", "Machine learning"],
  ["Logic", "Type systems"],
  ["Logic", "Category theory"],
  ["Game theory", "Mechanism design"],
  ["Game theory", "Evolution"],
  ["Semantics", "Philosophy of language"],
  ["Complexity theory", "Combinatorics"],
  ["Econometrics", "Statistics"],
  ["Graph theory", "Networks"],
  ["Quantum mechanics", "Linear algebra"],
  ["Relativity", "Differential equations"],
  ["Language acquisition", "Psycholinguistics"],
  ["Auction theory", "Market design"],
];

function knowledgeData(): { nodes: GraphNodeInput[]; edges: GraphEdgeInput[] } {
  const rand = seededRandom(11);
  const nodes: GraphNodeInput[] = [];
  const edges: GraphEdgeInput[] = [];
  const cores: { id: string; field: string }[] = [];
  const idOf = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  for (const [field, concepts] of Object.entries(FIELDS)) {
    for (const concept of concepts) {
      const id = idOf(concept);
      cores.push({ id, field });
      nodes.push({
        id,
        label: concept,
        category: field,
        kind: "Concept",
        summary: `A core topic of ${field.toLowerCase()}.`,
      });
      for (const aspect of ASPECTS) {
        if (rand() < 0.25) continue;
        const sub = `${id}--${idOf(aspect)}`;
        nodes.push({
          id: sub,
          label: `${concept}: ${aspect}`,
          category: field,
          kind: "Aspect",
          summary: `The ${aspect} of ${concept.toLowerCase()}.`,
        });
        edges.push({ source: sub, target: id, weight: 3 });
      }
    }
  }
  for (const a of cores) {
    const mates = cores.filter((c) => c.field === a.field && c.id !== a.id);
    for (let k = 0; k < 2; k++) {
      const b = mates[Math.floor(rand() * mates.length)];
      if (b) edges.push({ source: a.id, target: b.id, weight: 2 });
    }
    if (rand() < 0.2) {
      const b = cores[Math.floor(rand() * cores.length)];
      if (b && b.field !== a.field) edges.push({ source: a.id, target: b.id, weight: 1 });
    }
  }
  for (const [a, b] of BRIDGES) edges.push({ source: idOf(a), target: idOf(b), weight: 2 });
  return { nodes, edges };
}

export interface GraphKnowledgeProps extends Omit<React.ComponentProps<"section">, "title"> {
  nodes?: GraphNodeInput[];
  edges?: GraphEdgeInput[];
  title?: React.ReactNode;
}

export function GraphKnowledge({ nodes, edges, title = "Knowledge map", className, ...props }: GraphKnowledgeProps) {
  const graph = React.useMemo(() => {
    const data = nodes ? { nodes, edges: edges ?? [] } : knowledgeData();
    const g = toGraph(data.nodes, data.edges, { seed: 5 });
    applyLayout(g, "force", { iterations: 180 });
    return g;
  }, [nodes, edges]);

  const phone = useIsMobile();

  return (
    <section data-slot="graph-knowledge" className={cn("flex flex-col gap-3", className)} {...props}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display font-semibold text-lg">{title}</h2>
        <p className="text-muted-foreground text-sm">
          {graph.order} concepts · {graph.size} links
        </p>
      </header>
      <Graph
        graph={graph}
        nodeSize={{ by: "degree", range: phone ? [1.5, 9] : [3, 14] }}
        edgeSize={{ by: "weight", range: [0.5, 2] }}
        className="h-[clamp(28rem,calc(100dvh-9rem),52rem)] max-sm:h-[30rem]"
      >
        <GraphLayout autoStart={false} types={["force", "circlepack", "circular"]} iterations={180} />
        <GraphPanel position="top-left" variant="plain">
          <GraphSearch placeholder="Find a concept…" />
        </GraphPanel>
        <GraphPanel position="top-right" className="max-h-[45%] overflow-auto max-sm:hidden">
          <GraphLegend title="Fields" />
        </GraphPanel>
        <GraphControls />
        <GraphTooltip />
        <GraphNodeDetails fields={{ kind: "Kind", summary: "Summary" }} className="top-auto max-h-[50%]" />
      </Graph>
    </section>
  );
}
