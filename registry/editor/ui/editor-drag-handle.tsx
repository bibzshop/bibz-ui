"use client";

/**
 * Editor drag handle — the grip beside the hovered block (TipTap's
 * DragHandle): drag it to move the block, click it for a block menu (turn
 * into, duplicate, delete). The `+` adds a block below and opens the slash
 * menu when SlashCommand is installed.
 * Props: `actions` (the "Turn into" list, default the basic blocks), `showAdd`.
 *
 *   <RichTextEditor variant="ghost" extensions={[SlashCommand]}>
 *     <RichTextEditorContent className="pl-12" />
 *     <EditorDragHandle />
 */
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import type { Node as PMNode } from "@tiptap/pm/model";
import * as React from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Copy, GripVertical, Plus, RefreshCw, Trash2 } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { blockActions, type EditorAction, isActionAvailable } from "@/registry/editor/ui/rich-text-editor/actions";
import { useRichTextEditor } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

const handleButton =
  "flex size-6 items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors duration-fast hover:bg-fill-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4";

export interface EditorDragHandleProps extends React.ComponentProps<"div"> {
  actions?: readonly EditorAction[];
  /** Show the `+` button. Default true. */
  showAdd?: boolean;
}

function EditorDragHandle({ actions = blockActions, showAdd = true, className, ...props }: EditorDragHandleProps) {
  const editor = useRichTextEditor();
  const target = React.useRef<{ node: PMNode; pos: number } | null>(null);
  const [open, setOpen] = React.useState(false);

  if (!editor?.isEditable) return null;

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    editor.commands[next ? "lockDragHandle" : "unlockDragHandle"]();
  };

  const add = () => {
    const t = target.current;
    if (!t) return;
    const end = t.pos + t.node.nodeSize;
    const chain = editor.chain().focus();
    if (t.node.type.name === "paragraph" && t.node.content.size === 0) chain.insertContentAt(t.pos + 1, "/").run();
    else chain.insertContentAt(end, { type: "paragraph", content: [{ type: "text", text: "/" }] }).run();
  };

  const turnInto = (action: EditorAction) => {
    const t = target.current;
    if (!t) return;
    editor
      .chain()
      .focus()
      .setTextSelection(t.pos + 1)
      .run();
    action.run(editor);
  };

  const duplicate = () => {
    const t = target.current;
    if (t)
      editor
        .chain()
        .focus()
        .insertContentAt(t.pos + t.node.nodeSize, t.node.toJSON())
        .run();
  };

  const remove = () => {
    const t = target.current;
    if (t)
      editor
        .chain()
        .focus()
        .deleteRange({ from: t.pos, to: t.pos + t.node.nodeSize })
        .run();
  };

  return (
    <DragHandle
      editor={editor}
      className="z-30 transition-[top,left] duration-fast ease-standard"
      onNodeChange={({ node, pos }) => {
        target.current = node ? { node, pos } : null;
      }}
    >
      <div data-slot="editor-drag-handle" className={cn("flex items-center gap-0.5 pr-1", className)} {...props}>
        {showAdd && (
          <button type="button" aria-label="Add a block below" className={handleButton} onClick={add}>
            <Plus />
          </button>
        )}
        <DropdownMenu open={open} onOpenChange={onOpenChange} modal={false}>
          <DropdownMenuTrigger
            aria-label="Drag to move, click for block options"
            className={cn(handleButton, "cursor-grab active:cursor-grabbing")}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => onOpenChange(!open)}
          >
            <GripVertical />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="left" align="start" className="w-52" onCloseAutoFocus={(e) => e.preventDefault()}>
            <DropdownMenuLabel className="text-xs text-muted-foreground">Block</DropdownMenuLabel>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <RefreshCw />
                Turn into
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-48">
                {actions
                  .filter((a) => isActionAvailable(editor, a))
                  .map((a) => (
                    <DropdownMenuItem key={a.id} onSelect={() => turnInto(a)}>
                      <a.icon />
                      {a.label}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem onSelect={duplicate}>
              <Copy />
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={remove}>
              <Trash2 />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </DragHandle>
  );
}

export { EditorDragHandle };
