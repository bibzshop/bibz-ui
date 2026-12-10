/**
 * useFlowClipboard — copy, cut, paste and duplicate the selected nodes (with
 * the edges between them), plus the editing actions a menu or a shortcut
 * needs: delete, enable/disable (`data.disabled`), select all. Pasted nodes
 * get new ids, keep their relative layout and parent when the parent comes
 * along, and land offset from the originals or at a given flow position.
 * Call it under a `ReactFlowProvider`.
 */
"use client";

import { type Edge, type Node, type XYPosition, useReactFlow } from "@xyflow/react";
import * as React from "react";

import { flowId } from "@/registry/flow/ui/flow/kinds/flow-kinds";

type Clip = { nodes: Node[]; edges: Edge[] };

export interface FlowClipboard {
  /** Copies the selection; `false` when nothing is selected. */
  copy: () => boolean;
  cut: () => boolean;
  /** Pastes the last copy, at `position` (flow coordinates) or offset from the originals. */
  paste: (position?: XYPosition) => boolean;
  duplicate: () => boolean;
  canPaste: boolean;
  remove: () => void;
  /** Turns the selected nodes off, or back on when they all are off. */
  toggleDisabled: () => void;
  selectAll: () => void;
}

const OFFSET = 32;

function useFlowClipboard(): FlowClipboard {
  const { getNodes, getEdges, getInternalNode, setNodes, setEdges, deleteElements, updateNodeData } = useReactFlow();
  const clip = React.useRef<Clip | null>(null);
  const pastes = React.useRef(0);
  const [canPaste, setCanPaste] = React.useState(false);

  const selection = React.useCallback((): Clip | null => {
    const nodes = getNodes().filter((n) => n.selected);
    if (!nodes.length) return null;
    const ids = new Set(nodes.map((n) => n.id));
    const edges = getEdges().filter((e) => ids.has(e.source) && ids.has(e.target));
    // A node whose parent stays behind is copied at its absolute position.
    const placed = nodes.map((n) =>
      n.parentId && !ids.has(n.parentId)
        ? {
            ...n,
            parentId: undefined,
            extent: undefined,
            position: getInternalNode(n.id)?.internals.positionAbsolute ?? n.position,
          }
        : n,
    );
    return { nodes: placed, edges };
  }, [getEdges, getInternalNode, getNodes]);

  const insert = React.useCallback(
    (source: Clip, shift: XYPosition) => {
      const ids = new Map(source.nodes.map((n) => [n.id, flowId(n.type ?? "node")]));
      const nodes = source.nodes.map((n) => ({
        ...n,
        id: ids.get(n.id) ?? n.id,
        parentId: n.parentId ? ids.get(n.parentId) : undefined,
        position: n.parentId ? n.position : { x: n.position.x + shift.x, y: n.position.y + shift.y },
        selected: true,
        dragging: false,
      }));
      const edges = source.edges.map((e) => ({
        ...e,
        id: flowId("edge"),
        source: ids.get(e.source) ?? e.source,
        target: ids.get(e.target) ?? e.target,
        selected: false,
      }));
      setNodes((current) => [...current.map((n) => (n.selected ? { ...n, selected: false } : n)), ...nodes]);
      setEdges((current) => [...current.map((e) => (e.selected ? { ...e, selected: false } : e)), ...edges]);
    },
    [setEdges, setNodes],
  );

  const copy = React.useCallback(() => {
    const picked = selection();
    if (!picked) return false;
    clip.current = picked;
    pastes.current = 0;
    setCanPaste(true);
    return true;
  }, [selection]);

  const remove = React.useCallback(() => {
    void deleteElements({ nodes: getNodes().filter((n) => n.selected), edges: getEdges().filter((e) => e.selected) });
  }, [deleteElements, getEdges, getNodes]);

  const cut = React.useCallback(() => {
    if (!copy()) return false;
    remove();
    return true;
  }, [copy, remove]);

  const paste = React.useCallback(
    (position?: XYPosition) => {
      const source = clip.current;
      if (!source) return false;
      pastes.current += 1;
      let shift = { x: OFFSET * pastes.current, y: OFFSET * pastes.current };
      if (position) {
        const roots = source.nodes.filter((n) => !n.parentId);
        const left = Math.min(...roots.map((n) => n.position.x));
        const top = Math.min(...roots.map((n) => n.position.y));
        shift = { x: position.x - left, y: position.y - top };
      }
      insert(source, shift);
      return true;
    },
    [insert],
  );

  const duplicate = React.useCallback(() => {
    const picked = selection();
    if (!picked) return false;
    insert(picked, { x: OFFSET, y: OFFSET });
    return true;
  }, [insert, selection]);

  const toggleDisabled = React.useCallback(() => {
    const picked = getNodes().filter((n) => n.selected);
    const off = picked.every((n) => n.data.disabled === true);
    for (const n of picked) updateNodeData(n.id, { disabled: !off });
  }, [getNodes, updateNodeData]);

  const selectAll = React.useCallback(() => {
    setNodes((current) => current.map((n) => (n.selected ? n : { ...n, selected: true })));
  }, [setNodes]);

  return React.useMemo(
    () => ({ copy, cut, paste, duplicate, canPaste, remove, toggleDisabled, selectAll }),
    [copy, cut, paste, duplicate, canPaste, remove, toggleDisabled, selectAll],
  );
}

export { useFlowClipboard };
