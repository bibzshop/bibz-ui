"use client";
/**
 * Flow state machine — a finite state machine you can drive: an initial dot,
 * a double ring on final states, transitions labelled with their event. The
 * current state glows; the panel says what it runs on entry and lists the
 * events it accepts, and firing one lights the transition taken. ELK layered,
 * left to right, top to bottom on a phone. The fixtures at the top are the only data (`states`,
 * `transitions`, `initial`).
 *
 *   <FlowStateMachine states={states} transitions={transitions} initial="idle" onTransition={log} />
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
import { Button } from "@/registry/base/ui/button";
import { RotateCcw } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { Flow, FlowControls, FlowPanel } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import { FlowLayout, FlowLayoutControls, type FlowLayoutDirection } from "@/registry/flow/ui/flow/flow-layout";

// ── Data ────────────────────────────────────────────────────────────────────

export type MachineState = {
  id: string;
  label: string;
  /** Action run on entry, shown in the panel while the state is current. */
  entry?: string;
  final?: boolean;
};

export type MachineTransition = {
  from: string;
  to: string;
  event: string;
};

const STATES: MachineState[] = [
  { id: "draft", label: "Draft", entry: "createCart()" },
  { id: "validating", label: "Validating", entry: "checkStock()" },
  { id: "awaiting", label: "Awaiting payment", entry: "openPaymentIntent()" },
  { id: "paid", label: "Paid", entry: "sendReceipt()" },
  { id: "fulfilling", label: "Fulfilling", entry: "reserveStock()" },
  { id: "shipped", label: "Shipped", entry: "notifyCarrier()" },
  { id: "delivered", label: "Delivered", final: true },
  { id: "cancelled", label: "Cancelled", entry: "releaseStock()", final: true },
  { id: "refunded", label: "Refunded", entry: "refundPayment()", final: true },
];

const TRANSITIONS: MachineTransition[] = [
  { from: "draft", to: "validating", event: "SUBMIT" },
  { from: "validating", to: "awaiting", event: "VALID" },
  { from: "validating", to: "draft", event: "OUT_OF_STOCK" },
  { from: "awaiting", to: "paid", event: "PAYMENT_OK" },
  { from: "awaiting", to: "cancelled", event: "TIMEOUT" },
  { from: "paid", to: "fulfilling", event: "PICK" },
  { from: "paid", to: "refunded", event: "CANCEL" },
  { from: "fulfilling", to: "shipped", event: "SHIP" },
  { from: "shipped", to: "delivered", event: "DELIVER" },
  { from: "shipped", to: "refunded", event: "LOST" },
];

// ── Nodes ───────────────────────────────────────────────────────────────────

type StateData = MachineState & { initial: boolean; current: boolean; index: number };
type StateNode = Node<StateData, "state">;

function StateCard({ data, sourcePosition = Position.Right, targetPosition = Position.Left }: NodeProps<StateNode>) {
  const horizontal = sourcePosition === Position.Right || sourcePosition === Position.Left;
  const back = horizontal ? Position.Bottom : Position.Right;
  // Invisible anchors: only the back transitions show where they meet the card.
  const side = (at: number) => ({ opacity: 0, ...(horizontal ? { left: `${at}%` } : { top: `${at}%` }) });
  return (
    <div
      data-slot="state-machine-state"
      data-current={data.current || undefined}
      style={{ "--stagger": data.index } as React.CSSProperties}
      className={cn(
        "relative min-w-28 text-center animate-enter rounded-(--card-radius) border bg-card surface-card px-4 py-2.5 text-card-foreground shadow-(--card-shadow)",
        "transition-[border-color,box-shadow,background-color] duration-base ease-standard",
        data.final && "outline-2 outline-offset-2 outline-line-strong outline-double",
        data.current && "border-primary bg-primary/8 ring-[3px] ring-ring/30",
      )}
    >
      <FlowHandle id="in" type="target" position={targetPosition} isConnectable={false} />
      {/* Back transitions leave and land on the side, so they loop clear of the forward ones. */}
      <FlowHandle id="back-in" type="target" position={back} style={side(30)} isConnectable={false} />
      <FlowHandle id="back-out" type="source" position={back} style={side(70)} isConnectable={false} />
      {data.initial ? (
        <span
          role="img"
          aria-label="Initial state"
          className="absolute -top-1.5 -left-1.5 size-3 rounded-pill bg-foreground"
        />
      ) : null}
      <p className={cn("text-sm font-medium", data.current && "text-primary")}>{data.label}</p>
      <FlowHandle id="out" type="source" position={sourcePosition} isConnectable={false} />
    </div>
  );
}

const NODE_TYPES: NodeTypes = { state: StateCard };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

export interface FlowStateMachineProps {
  states?: MachineState[];
  transitions?: MachineTransition[];
  initial?: string;
  /** Default: left to right, top to bottom on a phone. */
  direction?: FlowLayoutDirection;
  onTransition?: (transition: MachineTransition) => void;
  className?: string;
}

const edgeId = (t: MachineTransition) => `${t.from}-${t.event}-${t.to}`;

export function FlowStateMachine({
  states = STATES,
  transitions = TRANSITIONS,
  initial = "draft",
  direction,
  onTransition,
  className,
}: FlowStateMachineProps) {
  const phone = useIsMobile();
  const flow = direction ?? (phone ? "TB" : "LR");
  const [current, setCurrent] = React.useState(initial);
  const [last, setLast] = React.useState<string | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<StateNode>(
    states.map((s, index) => ({
      id: s.id,
      type: "state",
      position: { x: 0, y: 0 },
      data: { ...s, initial: s.id === initial, current: s.id === initial, index },
    })),
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(
    transitions.map((t) => {
      // A transition to an earlier state goes back against the flow.
      const backward = states.findIndex((s) => s.id === t.to) < states.findIndex((s) => s.id === t.from);
      return {
        id: edgeId(t),
        source: t.from,
        target: t.to,
        sourceHandle: backward ? "back-out" : "out",
        targetHandle: backward ? "back-in" : "in",
        type: "flow",
        data: { label: <span className="font-mono">{t.event}</span>, path: backward ? "smoothstep" : "bezier" },
      };
    }),
  );

  React.useEffect(() => {
    setNodes((ns) => ns.map((n) => ({ ...n, data: { ...n.data, current: n.id === current } })));
    setEdges((es) =>
      es.map((e) => ({
        ...e,
        data: {
          ...e.data,
          status: e.id === last ? "active" : e.source === current ? "idle" : "muted",
          pulse: e.id === last,
          current: e.id === last,
        },
      })),
    );
  }, [current, last, setEdges, setNodes]);

  const state = states.find((s) => s.id === current);
  const available = transitions.filter((t) => t.from === current);
  const fire = (t: MachineTransition) => {
    setCurrent(t.to);
    setLast(edgeId(t));
    onTransition?.(t);
  };

  return (
    <div
      className={cn(
        "h-[clamp(28rem,calc(100dvh-6rem),46rem)] w-full overflow-hidden rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <Flow
        id="flow-state-machine"
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        nodesConnectable={false}
        minZoom={0.2}
        fitView
      >
        <FlowLayout
          key={flow}
          engine="elk"
          direction={flow}
          spacing={40}
          rankSpacing={flow === "LR" ? 88 : 72}
          elkOptions={{ "elk.layered.cycleBreaking.strategy": "MODEL_ORDER" }}
        >
          <FlowLayoutControls engines={[]} algorithms={[]} directions={["LR", "TB"]} className="max-sm:hidden" />
        </FlowLayout>
        <FlowPanel
          position={phone ? "bottom-center" : "top-left"}
          className="flex max-w-sm flex-col gap-2 p-3 max-sm:w-[calc(100%-1.5rem)]"
        >
          <div aria-live="polite" className="flex items-baseline justify-between gap-4">
            <p className="type-display text-base">{state?.label}</p>
            {state?.entry ? <p className="font-mono text-2xs text-muted-foreground">{state.entry}</p> : null}
          </div>
          <div className="flex flex-wrap gap-1">
            {available.length ? (
              available.map((t) => (
                <Button key={edgeId(t)} size="xs" variant="outline" className="font-mono" onClick={() => fire(t)}>
                  {t.event}
                </Button>
              ))
            ) : (
              <span className="text-xs text-muted-foreground">Final state: nothing left to do.</span>
            )}
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                setCurrent(initial);
                setLast(null);
              }}
            >
              <RotateCcw />
              Reset
            </Button>
          </div>
        </FlowPanel>
        <FlowControls showLock={false} className="max-sm:hidden" />
      </Flow>
    </div>
  );
}
