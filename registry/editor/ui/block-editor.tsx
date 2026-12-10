"use client";

/**
 * Block editor — a Notion-like document editor: `/` for blocks, a drag handle
 * and block menu on every block, a bubble menu on selections, mentions, emoji,
 * callouts, to-dos, tables, highlighted code, images and embeds.
 * Props: everything of RichTextEditor, plus `users` (for `@`), `actions` (the
 * slash menu), `extensions` (added to the kit), `dragHandle`, `bubbleMenu`.
 * `blockEditorExtensions()` is the same kit, for a RichTextViewer that shows
 * what the block editor wrote. Children render inside the editor root (a title, a footer).
 *
 *   <BlockEditor defaultValue={doc} users={team} onValueChange={save} />
 */
import type { AnyExtension } from "@tiptap/react";
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { EditorBubbleMenu } from "@/registry/editor/ui/editor-bubble-menu";
import { Callout, calloutActions } from "@/registry/editor/ui/editor-callout";
import { codeBlockExtension } from "@/registry/editor/ui/editor-code-block";
import { EditorDragHandle } from "@/registry/editor/ui/editor-drag-handle";
import { emojiExtension } from "@/registry/editor/ui/editor-emoji";
import { mediaActions, mediaExtensions } from "@/registry/editor/ui/editor-media";
import { type MentionUser, type MentionUsersSource, mentionExtension } from "@/registry/editor/ui/editor-mention";
import { SlashCommand } from "@/registry/editor/ui/editor-slash-command";
import { EditorTableMenu, tableActions, tableExtensions } from "@/registry/editor/ui/editor-table";
import { taskListActions, taskListExtensions } from "@/registry/editor/ui/editor-task-list";
import { blockActions, dividerAction, type EditorAction } from "@/registry/editor/ui/rich-text-editor/actions";
import {
  RichTextEditor,
  RichTextEditorContent,
  type RichTextEditorProps,
} from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

/** Every block the block editor's slash menu offers. */
export const blockEditorActions: EditorAction[] = [
  ...blockActions,
  ...taskListActions,
  dividerAction,
  ...calloutActions,
  ...tableActions,
  ...mediaActions,
];

export interface BlockEditorExtensionsOptions {
  users?: MentionUsersSource;
  actions?: EditorAction[];
}

/** Code, to-dos, tables, media, callouts, emoji, mentions and the slash menu. */
function blockEditorExtensions({ users, actions = blockEditorActions }: BlockEditorExtensionsOptions = {}) {
  return [
    codeBlockExtension(),
    ...taskListExtensions(),
    ...tableExtensions(),
    ...mediaExtensions(),
    Callout,
    emojiExtension(),
    mentionExtension({ users }),
    SlashCommand.configure({ items: actions }),
  ] as AnyExtension[];
}

const blockPlaceholder: NonNullable<RichTextEditorProps["placeholder"]> = ({ node }) =>
  node.type.name === "heading" ? `Heading ${node.attrs.level}` : "Write, or press / for blocks";

export interface BlockEditorProps extends Omit<RichTextEditorProps, "variant"> {
  users?: readonly MentionUser[];
  actions?: EditorAction[];
  /** The drag handle and block menu. Default true. */
  dragHandle?: boolean;
  /** The formatting bar on selections. Default true. */
  bubbleMenu?: boolean;
  contentClassName?: string;
}

function BlockEditor({
  users,
  actions,
  extensions = [],
  placeholder = blockPlaceholder,
  dragHandle = true,
  bubbleMenu = true,
  className,
  contentClassName,
  children,
  ...props
}: BlockEditorProps) {
  // The kit is built once; the mention menu reads the latest `users` (they may load later).
  const usersRef = React.useRef(users);
  usersRef.current = users;
  return (
    <RichTextEditor
      variant="ghost"
      data-slot="block-editor"
      placeholder={placeholder}
      extensions={[...blockEditorExtensions({ users: () => usersRef.current ?? [], actions }), ...extensions]}
      className={cn("w-full", className)}
      {...props}
    >
      {children}
      <RichTextEditorContent className={cn("min-h-64 py-2 pl-14", contentClassName)} />
      {dragHandle && <EditorDragHandle />}
      {bubbleMenu && <EditorBubbleMenu />}
      <EditorTableMenu />
    </RichTextEditor>
  );
}

export { BlockEditor, blockEditorExtensions };
