"use client";

/**
 * Editor table — tables with header rows, resizable columns, merged cells.
 * `tableExtensions()` gives the extensions; `tableActions` inserts a table
 * (slash menu, toolbar). Parts: EditorTableControls (row, column, header,
 * merge and delete buttons for the cell under the caret), EditorTableMenu (the
 * same controls floating under the table while the caret is in it).
 *
 *   <RichTextEditor extensions={[...tableExtensions()]}>
 *     <RichTextEditorContent />
 *     <EditorTableMenu />
 */
import { TableKit } from "@tiptap/extension-table";
import type { Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import type * as React from "react";

import {
  BetweenHorizontalEnd,
  BetweenHorizontalStart,
  BetweenVerticalEnd,
  BetweenVerticalStart,
  Columns2,
  Merge,
  Rows2,
  Split,
  Table,
  Trash2,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { EditorToolbarActions, EditorToolbarSeparator, editorFloatingBar } from "@/registry/editor/ui/editor-toolbar";
import { type EditorAction, hasExtension } from "@/registry/editor/ui/rich-text-editor/actions";
import { useRichTextEditor } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export interface TableExtensionsOptions {
  /** Drag column borders to resize. Default true. */
  resizable?: boolean;
}

function tableExtensions({ resizable = true }: TableExtensionsOptions = {}) {
  // Narrower than this a column breaks its words: on a phone the table scrolls instead.
  return [TableKit.configure({ table: { resizable, cellMinWidth: 96, HTMLAttributes: { class: "bibz-table" } } })];
}

const inTable = (e: Editor) => hasExtension(e, "table");

export const tableActions: EditorAction[] = [
  {
    id: "table",
    label: "Table",
    description: "Rows and columns",
    icon: Table,
    keywords: ["grid", "rows", "columns"],
    group: "Advanced",
    isAvailable: inTable,
    run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
];

const cell = (
  id: string,
  label: string,
  icon: EditorAction["icon"],
  run: (e: Editor) => boolean,
  can: (e: Editor) => boolean,
): EditorAction => ({ id, label, icon, isAvailable: inTable, canRun: can, run: (e) => void run(e) });

export const tableRowActions: EditorAction[] = [
  cell(
    "addRowBefore",
    "Insert row above",
    BetweenHorizontalStart,
    (e) => e.chain().focus().addRowBefore().run(),
    (e) => e.can().addRowBefore(),
  ),
  cell(
    "addRowAfter",
    "Insert row below",
    BetweenHorizontalEnd,
    (e) => e.chain().focus().addRowAfter().run(),
    (e) => e.can().addRowAfter(),
  ),
  cell(
    "deleteRow",
    "Delete row",
    Rows2,
    (e) => e.chain().focus().deleteRow().run(),
    (e) => e.can().deleteRow(),
  ),
];

export const tableColumnActions: EditorAction[] = [
  cell(
    "addColumnBefore",
    "Insert column left",
    BetweenVerticalStart,
    (e) => e.chain().focus().addColumnBefore().run(),
    (e) => e.can().addColumnBefore(),
  ),
  cell(
    "addColumnAfter",
    "Insert column right",
    BetweenVerticalEnd,
    (e) => e.chain().focus().addColumnAfter().run(),
    (e) => e.can().addColumnAfter(),
  ),
  cell(
    "deleteColumn",
    "Delete column",
    Columns2,
    (e) => e.chain().focus().deleteColumn().run(),
    (e) => e.can().deleteColumn(),
  ),
];

export const tableCellActions: EditorAction[] = [
  {
    ...cell(
      "toggleHeaderRow",
      "Header row",
      Table,
      (e) => e.chain().focus().toggleHeaderRow().run(),
      (e) => e.can().toggleHeaderRow(),
    ),
    isActive: (e) => e.isActive("tableHeader"),
  },
  cell(
    "mergeCells",
    "Merge cells",
    Merge,
    (e) => e.chain().focus().mergeCells().run(),
    (e) => e.can().mergeCells(),
  ),
  cell(
    "splitCell",
    "Split cell",
    Split,
    (e) => e.chain().focus().splitCell().run(),
    (e) => e.can().splitCell(),
  ),
  cell(
    "deleteTable",
    "Delete table",
    Trash2,
    (e) => e.chain().focus().deleteTable().run(),
    (e) => e.can().deleteTable(),
  ),
];

function EditorTableControls({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="editor-table-controls" className={cn("flex items-center gap-0.5", className)} {...props}>
      <EditorToolbarActions actions={tableRowActions} />
      <EditorToolbarSeparator />
      <EditorToolbarActions actions={tableColumnActions} />
      <EditorToolbarSeparator />
      <EditorToolbarActions actions={tableCellActions} />
    </div>
  );
}

/** The DOM of the table around the selection, for anchoring the menu. */
function tableElement(editor: Editor): HTMLElement | null {
  const { $from } = editor.state.selection;
  for (let d = $from.depth; d > 0; d--) {
    if ($from.node(d).type.name === "table") {
      const dom = editor.view.nodeDOM($from.before(d));
      return dom instanceof HTMLElement ? dom : null;
    }
  }
  return null;
}

function EditorTableMenu({ className, children, ...props }: Omit<React.ComponentProps<"div">, "ref">) {
  const editor = useRichTextEditor();
  if (!editor) return null;
  return (
    <BubbleMenu
      editor={editor}
      pluginKey="tableMenu"
      shouldShow={({ editor: e }) => e.isEditable && e.isActive("table")}
      getReferencedVirtualElement={() => {
        const el = tableElement(editor);
        return el ? { getBoundingClientRect: () => el.getBoundingClientRect() } : null;
      }}
      options={{ placement: "bottom-start", offset: 6, flip: true, shift: { padding: 8 } }}
      className="z-40"
    >
      <div
        data-slot="editor-table-menu"
        className={cn(editorFloatingBar, "origin-top-left [--pop-y:calc(var(--nerve-pop-y)*-1)]", className)}
        {...props}
      >
        {children ?? <EditorTableControls />}
      </div>
    </BubbleMenu>
  );
}

export { EditorTableControls, EditorTableMenu, tableExtensions };
