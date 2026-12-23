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
import { NodeSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import * as React from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
  "press relative flex h-6 items-center justify-center rounded-[min(var(--button-radius),0.5rem)] text-muted-foreground outline-none before:absolute before:-inset-y-1 before:inset-x-0 hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground pointer-coarse:h-8 [&_svg]:size-4";

/**
 * How far the handle goes down to sit on the first line of the block, whatever its size: a title, a
 * callout with its padding, the first cell of a table. A block without text (a picture) keeps the top.
 */
function firstLineOffset(editor: Editor, node: PMNode, pos: number, height: number): number {
  let line = node.isTextblock ? pos + 1 : -1;
  if (line < 0)
    node.descendants((child, at) => {
      if (line < 0 && child.isTextblock) line = pos + at + 2;
      return line < 0;
    });
  const dom = editor.view.nodeDOM(pos);
  if (line < 0 || !(dom instanceof HTMLElement)) return 0;
  const { top, bottom } = editor.view.coordsAtPos(line);
  return Math.max(-4, (top + bottom) / 2 - dom.getBoundingClientRect().top - height / 2);
}

export interface EditorDragHandleProps extends React.ComponentProps<"div"> {
  actions?: readonly EditorAction[];
  /** Show the `+` button. Default true. */
  showAdd?: boolean;
}

function EditorDragHandle({ actions = blockActions, showAdd = true, className, ...props }: EditorDragHandleProps) {
  const editor = useRichTextEditor();
  const target = React.useRef<{ node: PMNode; pos: number } | null>(null);
  const bar = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);

  if (!editor?.isEditable) return null;

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    // The React handle is a bare plugin, without the extension's lock command: this is what that sends.
    editor.commands.setMeta("lockDragHandle", next);
    // The block the menu is about lights up.
    const t = target.current;
    if (next && t && NodeSelection.isSelectable(t.node)) editor.commands.setNodeSelection(t.pos);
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
      className="z-30"
      onNodeChange={({ node, pos }) => {
        target.current = node ? { node, pos } : null;
        const el = bar.current;
        if (node && el) el.style.top = `${Math.round(firstLineOffset(editor, node, pos, el.offsetHeight))}px`;
      }}
    >
      <div
        ref={bar}
        data-slot="editor-drag-handle"
        className={cn("relative flex items-center pr-1.5", className)}
        {...props}
      >
        {showAdd && (
          <button
            type="button"
            aria-label="Add a block below"
            className={cn(handleButton, "w-6 cursor-pointer")}
            onClick={add}
          >
            <Plus />
          </button>
        )}
        <DropdownMenu open={open} onOpenChange={onOpenChange} modal={false}>
          <DropdownMenuTrigger
            aria-label="Drag to move, click for block options"
            className={cn(handleButton, "w-5 cursor-grab active:cursor-grabbing")}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => onOpenChange(!open)}
          >
            <GripVertical />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="bottom"
            align="start"
            className="w-52"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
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
