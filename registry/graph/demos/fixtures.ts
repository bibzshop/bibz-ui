// Demo data for the graph family: a company's collaboration network, built
// from a seed so every render (and every test run) draws the same graph.
import forceAtlas2 from "graphology-layout-forceatlas2";

import { type GraphEdgeInput, type GraphNodeInput, seededRandom, toGraph } from "@/registry/graph/ui/graph/graph";

const TEAMS = ["Engineering", "Design", "Product", "Sales", "Support"] as const;
const FIRST = [
  "Ada",
  "Ben",
  "Chloé",
  "Dev",
  "Emma",
  "Farid",
  "Gaël",
  "Hana",
  "Ines",
  "Jon",
  "Kai",
  "Léa",
  "Malo",
  "Nora",
  "Omar",
  "Paz",
  "Quinn",
  "Rosa",
  "Sami",
  "Tess",
  "Ugo",
  "Vera",
  "Wen",
  "Yann",
  "Zoé",
];
const LAST = [
  "Martin",
  "Bernard",
  "Dubois",
  "Kim",
  "Moreau",
  "Lopez",
  "Nguyen",
  "Garcia",
  "Rossi",
  "Silva",
  "Haddad",
  "Novak",
];
const ROLES = ["Lead", "Senior", "Staff", "Associate", "Manager"];

export interface TeamNetwork {
  nodes: GraphNodeInput[];
  edges: GraphEdgeInput[];
  teams: readonly string[];
}

let cached: TeamNetwork | undefined;

/** 144 people in five teams, so the graph wears the style's own series: dense inside a team, a few bridges across; positions laid out once. */
export function teamNetwork(): TeamNetwork {
  if (cached) return cached;
  const rand = seededRandom(7);
  const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)] as T;
  const nodes: GraphNodeInput[] = [];
  const sizes = [44, 18, 22, 34, 26];
  TEAMS.forEach((team, t) => {
    for (let i = 0; i < (sizes[t] ?? 20); i++) {
      nodes.push({
        id: `p${nodes.length}`,
        label: `${pick(FIRST)} ${pick(LAST)}`,
        category: team,
        role: pick(ROLES),
        tenure: 1 + Math.floor(rand() * 9),
      });
    }
  });
  const edges: GraphEdgeInput[] = [];
  const seen = new Set<string>();
  const link = (a: GraphNodeInput, b: GraphNodeInput, weight: number) => {
    const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (a.id === b.id || seen.has(key)) return;
    seen.add(key);
    edges.push({ source: a.id, target: b.id, weight });
  };
  for (const a of nodes) {
    const mates = nodes.filter((n) => n.category === a.category);
    for (let k = 0; k < 3; k++) link(a, pick(mates), 1 + Math.floor(rand() * 5));
    if (rand() < 0.18) link(a, pick(nodes), 1);
  }
  const graph = toGraph(nodes, edges, { seed: 3 });
  forceAtlas2.assign(graph, {
    iterations: 300,
    settings: { ...forceAtlas2.inferSettings(graph), barnesHutOptimize: false, scalingRatio: 40, gravity: 0.6 },
  });
  for (const n of nodes) {
    n.x = graph.getNodeAttribute(n.id, "x");
    n.y = graph.getNodeAttribute(n.id, "y");
  }
  cached = { nodes, edges, teams: TEAMS };
  return cached;
}
