"use client";

/**
 * Editor slash command — type `/` to open a menu of blocks to insert, filtered
 * as you type. An extension: pass `SlashCommand.configure({ items })` to the
 * editor's `extensions`. `items` are `EditorAction`s (default: the basic
 * blocks); the menu shows only those the editor can run, grouped by `group`.
 *
 *   <RichTextEditor extensions={[SlashCommand.configure({ items: [...insertActions, ...tableActions] })]}>
 */
import { Extension } from "@tiptap/react";
import { PluginKey } from "@tiptap/pm/state";
import { Suggestion } from "@tiptap/suggestion";

import { type EditorAction, insertActions, isActionAvailable } from "@/registry/editor/ui/rich-text-editor/actions";
import {
  EditorSuggestionList,
  type EditorSuggestionMenuProps,
  suggestionRender,
} from "@/registry/editor/lib/editor-suggestion";

export interface SlashCommandOptions {
  items: EditorAction[];
  /** The trigger. Default `/`. */
  char: string;
  /** Opens only at the start of a line. Default false. */
  startOfLine: boolean;
}

/** Ranks the actions against a query: label first, then keywords and description. */
function filterActions(actions: readonly EditorAction[], query: string): EditorAction[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...actions];
  const score = (a: EditorAction) => {
    const label = a.label.toLowerCase();
    if (label.startsWith(q)) return 0;
    if (label.includes(q)) return 1;
    if (a.keywords?.some((k) => k.toLowerCase().startsWith(q))) return 2;
    if (a.description?.toLowerCase().includes(q)) return 3;
    return -1;
  };
  return actions
    .map((a) => ({ a, s: score(a) }))
    .filter((x) => x.s >= 0)
    .sort((x, y) => x.s - y.s)
    .map((x) => x.a);
}

function EditorSlashMenu(props: EditorSuggestionMenuProps<EditorAction>) {
  return (
    <EditorSuggestionList
      {...props}
      getKey={(a) => a.id}
      getGroup={(a) => (props.query ? undefined : a.group)}
      empty="No matching block"
      renderItem={(a) => (
        <>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-sm border border-line-subtle bg-surface-raised surface-raised [&_svg]:size-4">
            <a.icon />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm">{a.label}</span>
            {a.description && <span className="truncate text-xs text-muted-foreground">{a.description}</span>}
          </span>
        </>
      )}
    />
  );
}

const SlashCommandPluginKey = new PluginKey("slashCommand");

const SlashCommand = Extension.create<SlashCommandOptions>({
  name: "slashCommand",

  addOptions() {
    return { items: insertActions, char: "/", startOfLine: false };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion<EditorAction, EditorAction>({
        editor: this.editor,
        pluginKey: SlashCommandPluginKey,
        char: this.options.char,
        startOfLine: this.options.startOfLine,
        allow: ({ editor }) => !editor.isActive("codeBlock"),
        items: ({ query, editor }) =>
          filterActions(
            this.options.items.filter((a) => isActionAvailable(editor, a)),
            query,
          ),
        command: ({ editor, range, props: action }) => {
          editor.chain().focus().deleteRange(range).run();
          action.run(editor);
        },
        render: suggestionRender(EditorSlashMenu),
      }),
    ];
  },
});

export { SlashCommand, SlashCommandPluginKey, EditorSlashMenu, filterActions };
