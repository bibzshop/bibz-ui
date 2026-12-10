/**
 * Typed connections for the node kinds. `useFlowConnectionValidator` returns
 * an `isValidConnection` for the canvas: the two ports' types must fit
 * (`canConnectFlowPorts`: a model into a model port, a tool into tools, any
 * flow into a flow), a port with `max` refuses one edge too many, a node never
 * links to itself, and cycles may be refused. `useFlowConnect` is the
 * matching `onConnect`: it adds a `flow` edge, dashed when it plugs a
 * sub-node into an aux port.
 */
"use client";

import { addEdge, type Connection, type Edge, type IsValidConnection, useReactFlow } from "@xyflow/react";
import * as React from "react";

import type { FlowEdgeData } from "@/registry/flow/ui/flow/flow-edge";
import { getFlowPort, useFlowKinds } from "@/registry/flow/ui/flow/kinds/flow-kinds";
import { canConnectFlowPorts } from "@/registry/flow/ui/flow/kinds/flow-ports";

export interface UseFlowConnectionValidatorOptions {
  /** Allow an edge that closes a loop. Default `true` (loops are how a Loop node works). */
  allowCycles?: boolean;
}

function useFlowConnectionValidator({ allowCycles = true }: UseFlowConnectionValidatorOptions = {}): IsValidConnection {
  const { kinds } = useFlowKinds();
  const { getNode, getEdges } = useReactFlow();
  return React.useCallback(
    (connection: Edge | Connection) => {
      const { source, target, sourceHandle = null, targetHandle = null } = connection;
      if (source === target) return false;
      const from = getNode(source);
      const to = getNode(target);
      if (!from || !to) return false;
      const out = getFlowPort(from, sourceHandle, "source", kinds);
      const into = getFlowPort(to, targetHandle, "target", kinds);
      if (out && into && !canConnectFlowPorts(out.type ?? "flow", into.type ?? "flow")) return false;
      const edges = getEdges();
      if (into?.max !== undefined) {
        const used = edges.filter((e) => e.target === target && (e.targetHandle ?? into.id) === into.id).length;
        if (used >= into.max) return false;
      }
      if (!allowCycles) {
        const seen = new Set<string>();
        const stack = [target];
        while (stack.length) {
          const id = stack.pop() as string;
          if (id === source) return false;
          if (seen.has(id)) continue;
          seen.add(id);
          for (const e of edges) if (e.source === id) stack.push(e.target);
        }
      }
      return true;
    },
    [allowCycles, getEdges, getNode, kinds],
  );
}

function useFlowConnect() {
  const { kinds } = useFlowKinds();
  const { getNode, setEdges } = useReactFlow();
  return React.useCallback(
    (connection: Connection) => {
      const to = getNode(connection.target);
      const port = to ? getFlowPort(to, connection.targetHandle, "target", kinds) : undefined;
      const data: FlowEdgeData = port?.side === "aux" ? { dash: "dashed" } : {};
      setEdges((edges) => addEdge({ ...connection, type: "flow", data }, edges));
    },
    [getNode, kinds, setEdges],
  );
}

export { useFlowConnect, useFlowConnectionValidator };
