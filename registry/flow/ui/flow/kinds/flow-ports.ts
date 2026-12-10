/**
 * Flow ports — the typed connection points of the node kinds. A port has an
 * id (the handle id), a type and a side: `main` ports carry the run from step
 * to step (left → right, or top → bottom), `aux` ports plug a sub-node into
 * its parent (a model, a tool or a memory into an AI agent). The type sets the
 * port's tone and shape and decides what may connect to it
 * (`canConnectFlowPorts`); `max` caps how many edges a target port accepts.
 */
import type { FlowHandleShape, FlowHandleTone } from "@/registry/flow/ui/flow/flow-handle";

export type FlowPortType = "flow" | "data" | "text" | "number" | "boolean" | "model" | "tool" | "memory" | "any";

export interface FlowPortSpec {
  /** The handle id. */
  id: string;
  label?: string;
  /** Default `"flow"`. */
  type?: FlowPortType;
  /** Default `"main"`. */
  side?: "main" | "aux";
  /** Target ports: the most edges it accepts. */
  max?: number;
  /** Overrides the type's tone (a true/false branch). */
  tone?: FlowHandleTone;
}

export const FLOW_PORT_TONE: Record<FlowPortType, FlowHandleTone> = {
  flow: "default",
  data: "info",
  text: "primary",
  number: "warning",
  boolean: "success",
  model: "primary",
  tool: "warning",
  memory: "success",
  any: "muted",
};

export const FLOW_PORT_SHAPE: Record<FlowPortType, FlowHandleShape> = {
  flow: "dot",
  data: "square",
  text: "square",
  number: "square",
  boolean: "square",
  model: "diamond",
  tool: "diamond",
  memory: "diamond",
  any: "dot",
};

const SCALARS: ReadonlySet<FlowPortType> = new Set(["text", "number", "boolean", "data"]);

/** May an output of type `from` feed an input of type `to`? Same type, `any` on either end, or a scalar into `data`. */
function canConnectFlowPorts(from: FlowPortType, to: FlowPortType): boolean {
  if (from === to || from === "any" || to === "any") return true;
  return to === "data" && SCALARS.has(from);
}

export { canConnectFlowPorts };
