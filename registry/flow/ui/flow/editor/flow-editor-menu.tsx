/**
 * Flow editor menu — the right-click menu of the canvas, on the base
 * `ContextMenu`. On a node (it becomes the selection if it was not in it):
 * duplicate, copy, cut, disable or enable, delete. On the ground: paste where
 * you clicked, add any kind there (one submenu per category), select all,
 * undo, redo. Wrap the canvas with it; `FlowEditorCanvas` does by default.
 */
"use client";

import { useReactFlow } from "@xyflow/react";
import * as React from "react";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/registry/base/ui/context-menu";
import { detectPlatform } from "@/registry/base/ui/kbd";
import {
  ClipboardPaste,
  Copy,
  CopyPlus,
  Plus,
  Power,
  Redo2,
  Scissors,
  SquareDashedMousePointer,
  Trash2,
  Undo2,
} from "@/registry/core/lib/icons";
import { useFlowEditor } from "@/registry/flow/ui/flow/editor/flow-editor-context";
import {
  FLOW_KIND_CATEGORIES,
  type FlowKindCategory,
  type FlowKindSpec,
  useFlowKinds,
} from "@/registry/flow/ui/flow/kinds/flow-kinds";

const keys = (combo: string) => {
  const mac = detectPlatform() === "mac";
  return combo
    .replace("mod+", mac ? "⌘" : "Ctrl+")
    .replace("shift+", mac ? "⇧" : "Shift+")
    .toUpperCase();
};

type Target = { kind: "node"; id: string } | { kind: "pane"; x: number; y: number };

function FlowEditorMenu({ children }: { children: React.ReactElement }) {
  const { history, clipboard, addNode } = useFlowEditor();
  const { kinds } = useFlowKinds();
  const { getNode, setNodes, screenToFlowPosition } = useReactFlow();
  const [target, setTarget] = React.useState<Target | null>(null);

  const onContextMenu = (event: React.MouseEvent) => {
    const el = event.target as Element;
    const nodeId = el.closest(".react-flow__node")?.getAttribute("data-id");
    if (nodeId) {
      if (!getNode(nodeId)?.selected) {
        setNodes((ns) => ns.map((n) => (n.selected !== (n.id === nodeId) ? { ...n, selected: n.id === nodeId } : n)));
      }
      setTarget({ kind: "node", id: nodeId });
    } else {
      setTarget({ kind: "pane", ...screenToFlowPosition({ x: event.clientX, y: event.clientY }) });
    }
  };

  const disabled = target?.kind === "node" && getNode(target.id)?.data.disabled === true;
  const groups: Partial<Record<FlowKindCategory, FlowKindSpec[]>> = {};
  for (const spec of Object.values(kinds)) groups[spec.category] = [...(groups[spec.category] ?? []), spec];

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild onContextMenu={onContextMenu}>
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent data-slot="flow-editor-menu" className="w-56">
        {target?.kind === "node" ? (
          <>
            <ContextMenuItem onSelect={() => clipboard.duplicate()}>
              <CopyPlus />
              Duplicate
              <ContextMenuShortcut>{keys("mod+D")}</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem onSelect={() => clipboard.copy()}>
              <Copy />
              Copy
              <ContextMenuShortcut>{keys("mod+C")}</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem onSelect={() => clipboard.cut()}>
              <Scissors />
              Cut
              <ContextMenuShortcut>{keys("mod+X")}</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem onSelect={() => clipboard.toggleDisabled()}>
              <Power />
              {disabled ? "Enable" : "Disable"}
              <ContextMenuShortcut>D</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem variant="destructive" onSelect={() => clipboard.remove()}>
              <Trash2 />
              Delete
              <ContextMenuShortcut>⌫</ContextMenuShortcut>
            </ContextMenuItem>
          </>
        ) : (
          <>
            <ContextMenuItem
              disabled={!clipboard.canPaste}
              onSelect={() => clipboard.paste(target?.kind === "pane" ? target : undefined)}
            >
              <ClipboardPaste />
              Paste here
              <ContextMenuShortcut>{keys("mod+V")}</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuSub>
              <ContextMenuSubTrigger className="gap-2">
                <Plus />
                Add node
              </ContextMenuSubTrigger>
              <ContextMenuSubContent className="w-52">
                {(Object.keys(FLOW_KIND_CATEGORIES) as FlowKindCategory[])
                  .filter((c) => groups[c]?.length)
                  .map((category) => (
                    <ContextMenuSub key={category}>
                      <ContextMenuSubTrigger>{FLOW_KIND_CATEGORIES[category]}</ContextMenuSubTrigger>
                      <ContextMenuSubContent className="w-48">
                        {groups[category]?.map((spec) => (
                          <ContextMenuItem
                            key={spec.kind}
                            onSelect={() => addNode(spec.kind, target?.kind === "pane" ? target : undefined)}
                          >
                            <spec.icon />
                            {spec.label}
                          </ContextMenuItem>
                        ))}
                      </ContextMenuSubContent>
                    </ContextMenuSub>
                  ))}
              </ContextMenuSubContent>
            </ContextMenuSub>
            <ContextMenuItem onSelect={() => clipboard.selectAll()}>
              <SquareDashedMousePointer />
              Select all
              <ContextMenuShortcut>{keys("mod+A")}</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem disabled={!history.canUndo} onSelect={history.undo}>
              <Undo2 />
              Undo
              <ContextMenuShortcut>{keys("mod+Z")}</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem disabled={!history.canRedo} onSelect={history.redo}>
              <Redo2 />
              Redo
              <ContextMenuShortcut>{keys("mod+shift+Z")}</ContextMenuShortcut>
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}

export { FlowEditorMenu };
