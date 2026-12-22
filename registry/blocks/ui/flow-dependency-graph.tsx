"use client";
/**
 * Flow dependency graph — the packages of a monorepo and what they import:
 * apps, libraries and tooling as chips with their version, a cycle flagged in
 * red. Select a package to see what it depends on (forward) and what depends
 * on it (back); the rest fades. ELK layered, stress or force from the toolbar.
 * The fixtures at the top are the only data (`packages`, `imports`).
 *
 *   <FlowDependencyGraph packages={workspace} imports={edges} />
 */
import {
  type EdgeTypes,
  type Node,
  type NodeProps,
  type NodeTypes,
  Position,
  useEdgesState,
  useNodesState,
} from "@xyflow/react";
import * as React from "react";

import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { AppWindow, Package, Wrench } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { Flow, FlowControls, FlowPanel } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import { FlowLayout, FlowLayoutControls } from "@/registry/flow/ui/flow/flow-layout";

// ── Data ────────────────────────────────────────────────────────────────────

export type PackageKind = "app" | "lib" | "tool";

export type WorkspacePackage = {
  id: string;
  name: string;
  version: string;
  kind: PackageKind;
};

/** `[dependent, dependency]`. */
export type PackageImport = [from: string, to: string];

const PACKAGES: WorkspacePackage[] = [
  { id: "web", name: "apps/web", version: "4.12.0", kind: "app" },
  { id: "admin", name: "apps/admin", version: "1.8.3", kind: "app" },
  { id: "api", name: "apps/api", version: "3.2.1", kind: "app" },
  { id: "ui", name: "@acme/ui", version: "2.6.0", kind: "lib" },
  { id: "auth", name: "@acme/auth", version: "1.4.2", kind: "lib" },
  { id: "db", name: "@acme/db", version: "0.19.0", kind: "lib" },
  { id: "sdk", name: "@acme/sdk", version: "3.0.0", kind: "lib" },
  { id: "billing", name: "@acme/billing", version: "0.7.1", kind: "lib" },
  { id: "utils", name: "@acme/utils", version: "1.11.0", kind: "lib" },
  { id: "config", name: "@acme/config", version: "1.0.4", kind: "tool" },
  { id: "tsconfig", name: "@acme/tsconfig", version: "1.2.0", kind: "tool" },
];

const IMPORTS: PackageImport[] = [
  ["web", "ui"],
  ["web", "sdk"],
  ["web", "auth"],
  ["admin", "ui"],
  ["admin", "sdk"],
  ["admin", "billing"],
  ["api", "db"],
  ["api", "auth"],
  ["api", "billing"],
  ["sdk", "utils"],
  ["ui", "utils"],
  ["auth", "db"],
  ["billing", "db"],
  ["billing", "sdk"],
  ["db", "utils"],
  ["utils", "config"],
  ["config", "tsconfig"],
  ["sdk", "billing"],
];

// ── Nodes ───────────────────────────────────────────────────────────────────

const KIND = {
  app: { icon: AppWindow, className: "bg-primary/12 text-primary" },
  lib: { icon: Package, className: "bg-info/15 text-info" },
  tool: { icon: Wrench, className: "bg-muted text-muted-foreground" },
} as const;

type PackageData = WorkspacePackage & {
  state: "idle" | "focus" | "linked" | "faded";
  index: number;
  /** Something imports it / it imports something: only then does it get that handle. */
  dependents: boolean;
  dependencies: boolean;
};
type PackageNode = Node<PackageData, "package">;

function PackageChip({
  data,
  sourcePosition = Position.Bottom,
  targetPosition = Position.Top,
}: NodeProps<PackageNode>) {
  const kind = KIND[data.kind];
  return (
    <div
      data-slot="dependency-package"
      data-state={data.state}
      style={{ "--stagger": data.index } as React.CSSProperties}
      className={cn(
        "flex animate-enter items-center gap-2 rounded-(--card-radius) border bg-card surface-card py-1.5 pr-3 pl-1.5 text-card-foreground shadow-(--card-shadow)",
        "transition-[opacity,border-color,box-shadow] duration-base ease-standard",
        data.state === "focus" && "border-primary ring-[3px] ring-ring/30",
        data.state === "linked" && "border-line-strong",
        data.state === "faded" && "opacity-35",
      )}
    >
      {data.dependents ? <FlowHandle type="target" position={targetPosition} isConnectable={false} /> : null}
      <span className={cn("grid size-7 place-items-center rounded-(--button-radius) [&_svg]:size-3.5", kind.className)}>
        <kind.icon aria-hidden />
      </span>
      <span className="font-mono text-xs font-medium whitespace-nowrap">{data.name}</span>
      <span className="font-mono text-2xs text-muted-foreground">{data.version}</span>
      {data.dependencies ? <FlowHandle type="source" position={sourcePosition} isConnectable={false} /> : null}
    </div>
  );
}

const NODE_TYPES: NodeTypes = { package: PackageChip };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

/** Edges on a cycle: `a → b` where `b` reaches `a` again. */
function cyclic(imports: PackageImport[]) {
  const out = new Map<string, string[]>();
  for (const [a, b] of imports) out.set(a, [...(out.get(a) ?? []), b]);
  const reaches = (from: string, to: string, seen = new Set<string>()): boolean => {
    if (from === to) return true;
    if (seen.has(from)) return false;
    seen.add(from);
    return (out.get(from) ?? []).some((n) => reaches(n, to, seen));
  };
  return new Set(imports.filter(([a, b]) => reaches(b, a)).map(([a, b]) => `${a}->${b}`));
}

export interface FlowDependencyGraphProps {
  packages?: WorkspacePackage[];
  imports?: PackageImport[];
  className?: string;
}

export function FlowDependencyGraph({ packages = PACKAGES, imports = IMPORTS, className }: FlowDependencyGraphProps) {
  const cycles = React.useMemo(() => cyclic(imports), [imports]);
  const [nodes, setNodes, onNodesChange] = useNodesState<PackageNode>(
    packages.map((p, index) => ({
      id: p.id,
      type: "package",
      position: { x: 0, y: 0 },
      data: {
        ...p,
        state: "idle",
        index,
        dependents: imports.some(([, b]) => b === p.id),
        dependencies: imports.some(([a]) => a === p.id),
      },
    })),
  );
  const initialEdges = imports.map(([a, b]): FlowEdgeType => {
    const id = `${a}->${b}`;
    return {
      id,
      source: a,
      target: b,
      type: "flow",
      data: { status: cycles.has(id) ? "error" : "idle", label: cycles.has(id) ? "cycle" : undefined },
    };
  });
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(initialEdges);
  const [focus, setFocus] = React.useState<string | null>(null);

  const deps = focus ? imports.filter(([a]) => a === focus).length : 0;
  const dependents = focus ? imports.filter(([, b]) => b === focus).length : 0;

  const phone = useIsMobile();
  const select = (id: string | null) => {
    setFocus(id);
    const linked = new Set(imports.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])));
    setNodes((ns) =>
      ns.map((n) => ({
        ...n,
        data: {
          ...n.data,
          state: id === null ? "idle" : n.id === id ? "focus" : linked.has(n.id) ? "linked" : "faded",
        },
      })),
    );
    setEdges((es) =>
      es.map((e) => {
        const cycle = cycles.has(e.id);
        const forward = e.source === id;
        const back = e.target === id;
        return {
          ...e,
          data: {
            ...e.data,
            status: cycle ? "error" : id === null ? "idle" : forward ? "active" : back ? "success" : "muted",
            pulse: forward || back,
            direction: back ? "reverse" : "forward",
          },
        };
      }),
    );
  };

  return (
    <div
      className={cn(
        "h-[clamp(28rem,calc(100dvh-6rem),46rem)] w-full overflow-hidden rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <Flow
        id="flow-dependency-graph"
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={(_, node) => select(node.id === focus ? null : node.id)}
        onPaneClick={() => select(null)}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        nodesConnectable={false}
        minZoom={0.2}
        fitView
        // On a phone it opens legible, on its first nodes, and pans.
        fitViewOptions={phone ? { minZoom: 0.75 } : undefined}
      >
        <FlowLayout engine="elk" direction="TB" spacing={32} rankSpacing={64}>
          <FlowLayoutControls
            engines={[]}
            algorithms={["layered", "stress", "force"]}
            directions={["TB", "LR"]}
            className="max-sm:hidden"
          />
        </FlowLayout>
        <FlowPanel position="top-left" className="flex flex-col gap-1 px-3 py-2 text-xs">
          {focus ? (
            <>
              <span className="font-mono font-medium">{packages.find((p) => p.id === focus)?.name}</span>
              <span className="text-muted-foreground">
                <span className="text-primary">{deps} dependencies</span> ·{" "}
                <span className="text-success">{dependents} dependents</span>
              </span>
            </>
          ) : (
            <>
              <span className="font-medium">{packages.length} packages</span>
              <span className="text-muted-foreground">
                {imports.length} imports · <span className="text-destructive">{cycles.size} on a cycle</span>
              </span>
            </>
          )}
        </FlowPanel>
        <FlowControls showLock={false} />
      </Flow>
    </div>
  );
}
