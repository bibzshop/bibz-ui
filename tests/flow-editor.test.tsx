/**
 * The editor's hooks: undo inside the debounce, a run that stops cleanly and
 * writes nothing afterwards, and shortcuts that leave a text selection's copy
 * to the browser.
 */
import { act, cleanup, render } from "@testing-library/react";
import { type Node, ReactFlowProvider, useReactFlow } from "@xyflow/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type FlowHistory, useFlowHistory } from "@/registry/flow/ui/flow/editor/use-flow-history";
import { type FlowExecutor, type FlowRun, useFlowRun } from "@/registry/flow/ui/flow/editor/use-flow-run";
import { useFlowShortcuts } from "@/registry/flow/ui/flow/editor/use-flow-shortcuts";
import { FLOW_KINDS } from "@/registry/flow/ui/flow/kinds/flow-kinds";

afterEach(cleanup);

const pause = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));
const node = (id: string, type = "code"): Node => ({ id, type, position: { x: 0, y: 0 }, data: {} });

type Out<T> = { current: T; flow: ReturnType<typeof useReactFlow> };

function Probe<T>({ use, out }: { use: () => T; out: Out<T> }) {
  out.current = use();
  out.flow = useReactFlow();
  return null;
}

function mount<T>(use: () => T, nodes: Node[], edges = [] as { id: string; source: string; target: string }[]) {
  const out = {} as Out<T>;
  render(
    <ReactFlowProvider defaultNodes={nodes} defaultEdges={edges}>
      <Probe use={use} out={out} />
    </ReactFlowProvider>,
  );
  return out;
}

describe("useFlowHistory", () => {
  it("undoes a change made inside the debounce", async () => {
    const h = mount<FlowHistory>(() => useFlowHistory({ debounce: 300 }), [node("a")]);
    await pause(350);
    act(() => h.flow.addNodes(node("b")));
    await pause(10);
    expect(h.flow.getNodes()).toHaveLength(2);
    act(() => h.current.undo());
    await pause(10);
    expect(h.flow.getNodes().map((n) => n.id)).toEqual(["a"]);
    act(() => h.current.redo());
    await pause(10);
    expect(h.flow.getNodes()).toHaveLength(2);
  });
});

describe("useFlowRun", () => {
  const graph = { nodes: [node("t", "trigger"), node("c")], edges: [{ id: "e", source: "t", target: "c" }] };

  it("stops during an edge's travel without an unhandled rejection", async () => {
    const execute: FlowExecutor = async ({ wait }) => {
      await wait(20);
      return {};
    };
    const r = mount<FlowRun>(() => useFlowRun({ kinds: FLOW_KINDS, execute, travel: 200 }), graph.nodes, graph.edges);
    act(() => r.current.start());
    await pause(60); // the trigger is done, the run travels along the edge
    expect(r.current.edgeStore.get("e")?.status).toBe("active");
    act(() => r.current.stop());
    await pause(250);
    expect(r.current.outcome).toBe("stopped");
    expect(r.current.nodeStore.get("c")?.status).toBe("idle");
  });

  it("ignores stream and report calls once the run is stopped", async () => {
    let late: (() => void) | undefined;
    const execute: FlowExecutor = ({ stream, report }) =>
      new Promise((resolve) => {
        late = () => {
          stream("too late");
          report({ note: "too late" });
          resolve({ note: "done" });
        };
      });
    const r = mount<FlowRun>(() => useFlowRun({ kinds: FLOW_KINDS, execute }), [node("t", "trigger")]);
    act(() => r.current.start());
    await pause(10);
    act(() => r.current.stop());
    act(() => late?.());
    await pause(10);
    expect(r.current.nodeStore.get("t")?.stream).toBeUndefined();
    expect(r.current.nodeStore.get("t")?.note).toBeUndefined();
    expect(r.current.log).toHaveLength(0);
  });
});

function ShortcutEditor({ onCommand }: { onCommand: (c: string) => boolean }) {
  const root = React.useRef<HTMLDivElement>(null);
  useFlowShortcuts(root, onCommand);
  return (
    <div ref={root} data-testid="root">
      <p data-testid="text">Some selectable text</p>
    </div>
  );
}

describe("useFlowShortcuts", () => {
  it("leaves copy to the browser while text is selected", () => {
    const onCommand = vi.fn(() => true);
    const { getByTestId } = render(<ShortcutEditor onCommand={onCommand} />);
    const root = getByTestId("root");
    root.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));

    const range = document.createRange();
    range.selectNodeContents(getByTestId("text"));
    document.getSelection()?.removeAllRanges();
    document.getSelection()?.addRange(range);
    root.dispatchEvent(new KeyboardEvent("keydown", { key: "c", metaKey: true, bubbles: true }));
    expect(onCommand).not.toHaveBeenCalled();

    document.getSelection()?.removeAllRanges();
    root.dispatchEvent(new KeyboardEvent("keydown", { key: "c", metaKey: true, bubbles: true }));
    expect(onCommand).toHaveBeenCalledWith("copy");
  });
});
