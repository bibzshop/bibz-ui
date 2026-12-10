/**
 * The editor's keyboard: undo, redo, copy, cut, paste, duplicate, select all,
 * disable, run. Keys only count while the editor holds the pointer or the
 * focus (several editors on a page stay apart), and never while typing in a
 * field. Delete and Backspace are React Flow's own (`deleteKeyCode`).
 * `FLOW_EDITOR_SHORTCUTS` lists them for a help panel (`KbdShortcut` keys).
 */
"use client";

import * as React from "react";

export type FlowEditorCommand =
  | "undo"
  | "redo"
  | "copy"
  | "cut"
  | "paste"
  | "duplicate"
  | "selectAll"
  | "toggleDisabled"
  | "delete"
  | "run";

export const FLOW_EDITOR_SHORTCUTS: readonly { command: FlowEditorCommand; keys: string[]; label: string }[] = [
  { command: "undo", keys: ["mod", "z"], label: "Undo" },
  { command: "redo", keys: ["mod", "shift", "z"], label: "Redo" },
  { command: "copy", keys: ["mod", "c"], label: "Copy" },
  { command: "cut", keys: ["mod", "x"], label: "Cut" },
  { command: "paste", keys: ["mod", "v"], label: "Paste" },
  { command: "duplicate", keys: ["mod", "d"], label: "Duplicate" },
  { command: "selectAll", keys: ["mod", "a"], label: "Select all" },
  { command: "toggleDisabled", keys: ["d"], label: "Disable / enable" },
  { command: "delete", keys: ["backspace"], label: "Delete" },
  { command: "run", keys: ["mod", "enter"], label: "Run" },
];

const editable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) ||
    target.closest("[role=menu]") !== null);

const TEXT_COMMANDS: ReadonlySet<FlowEditorCommand> = new Set(["copy", "cut", "selectAll"]);

function commandOf(event: KeyboardEvent): FlowEditorCommand | undefined {
  const mod = event.metaKey || event.ctrlKey;
  const key = event.key.toLowerCase();
  if (mod && key === "z") return event.shiftKey ? "redo" : "undo";
  if (mod && key === "y") return "redo";
  if (mod && key === "c") return "copy";
  if (mod && key === "x") return "cut";
  if (mod && key === "v") return "paste";
  if (mod && key === "d") return "duplicate";
  if (mod && key === "a") return "selectAll";
  if (mod && key === "enter") return "run";
  if (!mod && !event.altKey && key === "d") return "toggleDisabled";
  return undefined;
}

/**
 * Calls `handle(command)` for the editor's shortcuts while `root` is active.
 * `handle` returns `false` to let the key through (copy with nothing selected).
 */
function useFlowShortcuts(
  root: React.RefObject<HTMLElement | null>,
  handle: (command: FlowEditorCommand) => boolean | undefined,
  enabled = true,
) {
  const latest = React.useRef(handle);
  latest.current = handle;
  React.useEffect(() => {
    if (!enabled) return;
    let active = false;
    const track = (event: Event) => {
      active = root.current?.contains(event.target as globalThis.Node) ?? false;
    };
    const onKey = (event: KeyboardEvent) => {
      if (!active || event.defaultPrevented || editable(event.target)) return;
      const command = commandOf(event);
      if (!command) return;
      // With text selected on the page, copy, cut and select all stay the browser's.
      if (TEXT_COMMANDS.has(command) && !(document.getSelection()?.isCollapsed ?? true)) return;
      if (latest.current(command) !== false) event.preventDefault();
    };
    document.addEventListener("pointerdown", track, true);
    document.addEventListener("focusin", track);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", track, true);
      document.removeEventListener("focusin", track);
      document.removeEventListener("keydown", onKey);
    };
  }, [enabled, root]);
}

export { useFlowShortcuts };
