"use client";

/**
 * Editor emoji — type `:` and a name (`:rocket`) to insert an emoji, or pick
 * one from EditorEmojiPicker (a toolbar button with a searchable grid).
 * `emojiExtension()` gives the extension (TipTap Emoji, GitHub shortcodes,
 * emoticons like `:)` converted as you type). Emoji are text, never images
 * from a CDN, unless you pass a set with `fallbackImage`s.
 *
 *   <RichTextEditor extensions={[emojiExtension()]}>
 *     <EditorToolbar><EditorEmojiPicker /></EditorToolbar>
 */
import { Emoji, type EmojiItem, EmojiSuggestionPluginKey, gitHubEmojis } from "@tiptap/extension-emoji";
import * as React from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { SearchInput } from "@/registry/base/ui/search-input";
import { Smile } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import {
  EditorSuggestionList,
  type EditorSuggestionMenuProps,
  suggestionRender,
} from "@/registry/editor/lib/editor-suggestion";
import { EditorToolbarButton } from "@/registry/editor/ui/editor-toolbar";
import { useRichTextEditor } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

/**
 * GitHub's set as plain glyphs: without `fallbackImage`, an emoji the system
 * cannot draw stays text instead of loading a picture from a CDN.
 */
const localEmojis: EmojiItem[] = gitHubEmojis
  .filter((e) => e.emoji)
  .map(({ fallbackImage: _image, ...e }) => e as EmojiItem);

/** Emojis with a glyph: shortcodes that start with the query first, then tags. */
function searchEmojis(list: readonly EmojiItem[], query: string, limit: number): EmojiItem[] {
  const q = query.toLowerCase();
  const byCode: EmojiItem[] = [];
  const byTag: EmojiItem[] = [];
  for (const e of list) {
    if (!e.emoji) continue;
    if (!q || e.shortcodes.some((s) => s.startsWith(q))) byCode.push(e);
    else if (e.tags.some((t) => t.startsWith(q))) byTag.push(e);
    if (byCode.length >= limit) break;
  }
  return [...byCode, ...byTag].slice(0, limit);
}

function EditorEmojiMenu(props: EditorSuggestionMenuProps<EmojiItem>) {
  return (
    <EditorSuggestionList
      {...props}
      className="w-60"
      getKey={(e) => e.name}
      empty="No emoji"
      renderItem={(e) => (
        <>
          <span className="w-5 shrink-0 text-center text-base leading-none">{e.emoji}</span>
          <span className="truncate">{(e.shortcodes[0] ?? e.name).replaceAll("_", " ")}</span>
        </>
      )}
    />
  );
}

export interface EmojiExtensionOptions {
  emojis?: EmojiItem[];
  /** Turns `:)` into 😃 as you type. Default true. */
  enableEmoticons?: boolean;
}

function emojiExtension({ emojis = localEmojis, enableEmoticons = true }: EmojiExtensionOptions = {}) {
  return Emoji.configure({
    emojis,
    enableEmoticons,
    HTMLAttributes: { class: "bibz-emoji" },
    suggestion: {
      pluginKey: EmojiSuggestionPluginKey,
      items: ({ query }: { query: string }) => searchEmojis(emojis, query, 8),
      render: suggestionRender(EditorEmojiMenu),
    },
  });
}

/** A short palette shown before any search. */
const FREQUENT = [
  "+1",
  "heart",
  "joy",
  "tada",
  "rocket",
  "eyes",
  "fire",
  "white_check_mark",
  "pray",
  "thinking",
  "sparkles",
  "wave",
  "100",
  "bulb",
  "warning",
  "hourglass",
  "smile",
  "sweat_smile",
  "sob",
  "clap",
  "raised_hands",
  "point_right",
  "memo",
  "bug",
];

export interface EditorEmojiPickerProps extends Omit<React.ComponentProps<typeof PopoverContent>, "onSelect"> {
  /** Called with the emoji; by default it is inserted at the caret. */
  onSelect?: (emoji: EmojiItem) => void;
  emojis?: readonly EmojiItem[];
  /** The trigger. Default: a smile icon button. */
  trigger?: React.ReactNode;
}

function EditorEmojiPicker({ onSelect, emojis = localEmojis, trigger, className, ...props }: EditorEmojiPickerProps) {
  const editor = useRichTextEditor();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const shown = React.useMemo(() => {
    if (query) return searchEmojis(emojis, query, 64);
    return FREQUENT.map((code) => emojis.find((e) => e.shortcodes.includes(code))).filter((e): e is EmojiItem =>
      Boolean(e?.emoji),
    );
  }, [emojis, query]);
  const pick = (e: EmojiItem) => {
    if (onSelect) onSelect(e);
    else if (editor)
      editor
        .chain()
        .focus()
        .insertContent(e.emoji ?? "")
        .run();
    setOpen(false);
    setQuery("");
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <EditorToolbarButton tooltip="Emoji">
            <Smile />
          </EditorToolbarButton>
        )}
      </PopoverTrigger>
      <PopoverContent
        data-slot="editor-emoji-picker"
        align="start"
        className={cn("w-72 p-2", className)}
        onCloseAutoFocus={(e) => e.preventDefault()}
        {...props}
      >
        <SearchInput
          size="sm"
          value={query}
          onValueChange={setQuery}
          placeholder="Search emoji"
          aria-label="Search emoji"
        />
        <p className="px-1 pt-2.5 pb-1 text-xs text-muted-foreground">
          {query ? `${shown.length === 64 ? "64+" : shown.length} found` : "Frequently used"}
        </p>
        <div
          role="listbox"
          aria-label="Emoji"
          className="grid max-h-56 grid-cols-8 gap-0.5 overflow-y-auto overscroll-contain [scrollbar-width:thin]"
        >
          {shown.map((e) => (
            <button
              key={e.name}
              type="button"
              role="option"
              aria-selected={false}
              aria-label={e.shortcodes[0] ?? e.name}
              title={`:${e.shortcodes[0]}:`}
              onClick={() => pick(e)}
              className="press flex aspect-square cursor-pointer items-center justify-center rounded-[min(var(--button-radius),0.625rem)] text-lg leading-none outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              {e.emoji}
            </button>
          ))}
          {!shown.length && (
            <p className="col-span-8 py-5 text-center text-sm text-muted-foreground">No emoji called “{query}”</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { EditorEmojiMenu, EditorEmojiPicker, emojiExtension, localEmojis, searchEmojis };
