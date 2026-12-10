"use client";

/**
 * Editor mention — type `@` to pick a person; the mention becomes a chip that
 * serialises as `<span data-type="mention" data-id="…">@Name</span>`.
 * `mentionExtension({ users })` gives the extension; users come from props, or
 * from `onSearch(query)` (sync or async) for a server search.
 *
 *   <RichTextEditor extensions={[mentionExtension({ users: team })]}>
 */
import { Mention } from "@tiptap/extension-mention";
import { PluginKey } from "@tiptap/pm/state";

import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import {
  EditorSuggestionList,
  type EditorSuggestionMenuProps,
  suggestionRender,
} from "@/registry/editor/lib/editor-suggestion";

export interface MentionUser {
  id: string;
  name: string;
  /** A second line: handle, role, email. */
  hint?: string;
  avatar?: string;
}

/** A list, or a getter read at each keystroke (for a list that loads or changes after mount). */
export type MentionUsersSource = readonly MentionUser[] | (() => readonly MentionUser[]);

export interface MentionExtensionOptions {
  users?: MentionUsersSource;
  /** Replaces the local filter: return the matches for a query. */
  onSearch?: (query: string) => MentionUser[] | Promise<MentionUser[]>;
  /** How many users the menu lists. Default 8. */
  limit?: number;
  char?: string;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

function EditorMentionMenu(props: EditorSuggestionMenuProps<MentionUser>) {
  return (
    <EditorSuggestionList
      {...props}
      className="w-64"
      getKey={(u) => u.id}
      empty="No one found"
      renderItem={(u) => (
        <>
          <Avatar className="size-6">
            {u.avatar && <AvatarImage src={u.avatar} alt="" />}
            <AvatarFallback className="text-[0.6rem]">{initials(u.name)}</AvatarFallback>
          </Avatar>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm">{u.name}</span>
            {u.hint && <span className="truncate text-xs text-muted-foreground">{u.hint}</span>}
          </span>
        </>
      )}
    />
  );
}

function mentionExtension({ users = [], onSearch, limit = 8, char = "@" }: MentionExtensionOptions = {}) {
  return Mention.configure({
    HTMLAttributes: { class: "bibz-mention" },
    renderText: ({ node }) => `${char}${node.attrs.label ?? node.attrs.id}`,
    suggestion: {
      char,
      pluginKey: new PluginKey("mentionSuggestion"),
      items: async ({ query }: { query: string }) => {
        if (onSearch) return (await onSearch(query)).slice(0, limit);
        const q = query.toLowerCase();
        const list = typeof users === "function" ? users() : users;
        return list
          .filter((u) => u.name.toLowerCase().includes(q) || u.hint?.toLowerCase().includes(q))
          .slice(0, limit);
      },
      command: ({ editor, range, props }) => {
        const user = props as unknown as MentionUser;
        editor
          .chain()
          .focus()
          .insertContentAt(range, [
            { type: "mention", attrs: { id: user.id, label: user.name } },
            { type: "text", text: " " },
          ])
          .run();
      },
      render: suggestionRender(EditorMentionMenu),
    },
  });
}

export { mentionExtension, EditorMentionMenu };
