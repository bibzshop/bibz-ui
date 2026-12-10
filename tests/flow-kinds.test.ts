/**
 * The node kinds' ports: derived from params, looked up by handle id, and the
 * type rules that decide what may connect.
 */
import { describe, expect, it } from "vitest";

import { createFlowKindNode, getFlowNodePorts, getFlowPort } from "@/registry/flow/ui/flow/kinds/flow-kinds";
import { canConnectFlowPorts } from "@/registry/flow/ui/flow/kinds/flow-ports";

describe("flow kinds", () => {
  it("creates a node with the kind's default params", () => {
    const node = createFlowKindNode("http", { x: 10, y: 20 }, { label: "Call" });
    expect(node.type).toBe("http");
    expect(node.position).toEqual({ x: 10, y: 20 });
    expect(node.data.label).toBe("Call");
    expect(node.data.params?.method).toBe("GET");
  });

  it("derives ports from params", () => {
    const sw = { type: "switch", data: { params: { cases: ["a", "b"], fallback: true } } };
    expect(getFlowNodePorts(sw).outputs.map((p) => p.id)).toEqual(["case:a", "case:b", "default"]);
    const http = { type: "http", data: { params: { onError: true } } };
    expect(getFlowNodePorts(http).outputs.map((p) => p.id)).toEqual(["out", "error"]);
    const merge = { type: "merge", data: { params: { inputs: 9 } } };
    expect(getFlowNodePorts(merge).inputs).toHaveLength(6);
  });

  it("finds a port by handle id, or the first main one", () => {
    const agent = { type: "agent", data: {} };
    expect(getFlowPort(agent, "tools", "target")?.type).toBe("tool");
    expect(getFlowPort(agent, null, "target")?.id).toBe("in");
    expect(getFlowPort({ type: "nope", data: {} }, null, "source")).toBeUndefined();
  });

  it("connects matching types only", () => {
    expect(canConnectFlowPorts("flow", "flow")).toBe(true);
    expect(canConnectFlowPorts("model", "model")).toBe(true);
    expect(canConnectFlowPorts("model", "tool")).toBe(false);
    expect(canConnectFlowPorts("flow", "model")).toBe(false);
    expect(canConnectFlowPorts("number", "data")).toBe(true);
    expect(canConnectFlowPorts("data", "number")).toBe(false);
    expect(canConnectFlowPorts("any", "memory")).toBe(true);
  });
});
