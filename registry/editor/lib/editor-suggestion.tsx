"use client";

import { type Editor, ReactRenderer } from "@tiptap/react";
/**
 * Editor suggestion — what the slash, mention and emoji menus share: a
 * `render` for TipTap's suggestion utility (mounted and positioned by the
 * plugin, next to the caret) and a keyboard-driven list built on Command.
 *
 *   Suggestion({ char: "/", items, command, render: suggestionRender(MyMenu) })
 *   function MyMenu(props) { return <EditorSuggestionList {...props} getKey={(i) => i.id} renderItem={…} /> }
 */
import type { SuggestionKeyDownProps, SuggestionProps } from "@tiptap/suggestion";
import * as React from "react";

import {
  Command,
  CommandEmpty,
  CommandFooter,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/registry/base/ui/command";
import { Kbd } from "@/registry/base/ui/kbd";
import { cn } from "@/registry/core/lib/utils";

export interface EditorSuggestionHandle {
  onKeyDown: (props: SuggestionKeyDownProps) => boolean;
}

export type EditorSuggestionMenuProps<I> = SuggestionProps<I, I> & {
  ref?: React.Ref<EditorSuggestionHandle>;
};

/** A `render` for `Suggestion({ … })`: mounts `Menu` at the caret while the suggestion is active. */
function suggestionRender<I>(Menu: React.ComponentType<EditorSuggestionMenuProps<I>>) {
  return () => {
    let renderer: ReactRenderer<EditorSuggestionHandle, EditorSuggestionMenuProps<I>> | null = null;
    let unmount: (() => void) | null = null;
    return {
      onStart: (props: SuggestionProps<I, I>) => {
        renderer = new ReactRenderer(Menu, { props, editor: props.editor as Editor });
        renderer.element.setAttribute("data-slot", "editor-suggestion");
        renderer.element.style.zIndex = "50";
        unmount = props.mount(renderer.element);
      },
      onUpdate: (props: SuggestionProps<I, I>) => renderer?.updateProps(props),
      onKeyDown: (props: SuggestionKeyDownProps) => renderer?.ref?.onKeyDown(props) ?? false,
      onExit: () => {
        unmount?.();
        renderer?.destroy();
        renderer = null;
        unmount = null;
      },
    };
  };
}

export interface EditorSuggestionListProps<I> extends EditorSuggestionMenuProps<I> {
  getKey: (item: I) => string;
  renderItem: (item: I, selected: boolean) => React.ReactNode;
  /** Groups consecutive items under a heading. */
  getGroup?: (item: I) => string | undefined;
  empty?: React.ReactNode;
  /** A line under the list about the lit row. */
  renderFooter?: (item: I) => React.ReactNode;
  className?: string;
  /** Lay the items out in a grid of this many columns (emoji). */
  columns?: number;
}

function EditorSuggestionList<I>({
  items,
  command,
  loading,
  getKey,
  renderItem,
  getGroup,
  empty = "No results",
  renderFooter,
  className,
  columns,
  ref,
}: EditorSuggestionListProps<I>) {
  const [index, setIndex] = React.useState(0);
  const listRef = React.useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new query starts at the top
  React.useEffect(() => setIndex(0), [items]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: follow the keyboard
  React.useEffect(() => {
    listRef.current?.querySelector("[data-selected=true]")?.scrollIntoView?.({ block: "nearest" });
  }, [index]);

  const select = (i: number) => {
    const item = items[i];
    if (item !== undefined) command(item);
  };

  React.useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (!items.length) return false;
      const step = columns ?? 1;
      const move = (delta: number) => {
        setIndex((i) => (i + delta + items.length) % items.length);
        return true;
      };
      if (event.key === "ArrowDown") return move(step);
      if (event.key === "ArrowUp") return move(-step);
      if (columns && event.key === "ArrowRight") return move(1);
      if (columns && event.key === "ArrowLeft") return move(-1);
      if (event.key === "Enter" || event.key === "Tab") {
        select(index);
        return true;
      }
      return false;
    },
  }));

  const groups: { heading?: string; entries: { item: I; i: number }[] }[] = [];
  items.forEach((item, i) => {
    const heading = getGroup?.(item);
    const last = groups.at(-1);
    if (last && last.heading === heading) last.entries.push({ item, i });
    else groups.push({ heading, entries: [{ item, i }] });
  });

  const current = items[index];
  const selectedKey = current !== undefined ? getKey(current) : "";
  return (
    <Command
      shouldFilter={false}
      value={selectedKey}
      loop
      data-slot="editor-suggestion-list"
      className={cn(
        "h-auto w-72 max-w-[calc(100vw-1rem)] rounded-(--overlay-radius) border bg-popover text-popover-foreground shadow-(--overlay-shadow) surface-overlay",
        // TipTap mounts it at the caret: it grows from there, with the nerves of the style.
        "origin-top-left [transition:opacity_calc(var(--nerve-pop)*0.6)_var(--nerve-ease-pop),scale_var(--nerve-pop)_var(--nerve-ease-pop),translate_var(--nerve-pop)_var(--nerve-ease-pop)] starting:-translate-y-(--nerve-pop-y) starting:scale-(--nerve-pop-scale) starting:opacity-0",
        className,
      )}
      onMouseDown={(e) => e.preventDefault()}
    >
      <CommandList ref={listRef} className="max-h-76">
        {!items.length && <CommandEmpty className="py-5">{loading ? "Searching…" : empty}</CommandEmpty>}
        {groups.map((g, gi) => (
          <CommandGroup key={`${g.heading ?? ""}-${gi}`} heading={g.heading}>
            <div
              className={cn(columns && "grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-0.5")}
              style={columns ? ({ "--cols": columns } as React.CSSProperties) : undefined}
            >
              {g.entries.map(({ item, i }) => (
                <CommandItem
                  key={getKey(item)}
                  value={getKey(item)}
                  onSelect={() => select(i)}
                  onMouseMove={() => setIndex(i)}
                  className={cn(columns && "justify-center px-0")}
                >
                  {renderItem(item, i === index)}
                </CommandItem>
              ))}
            </div>
          </CommandGroup>
        ))}
      </CommandList>
      {renderFooter && current !== undefined && (
        <CommandFooter className="h-9 gap-2 bg-[color-mix(in_oklab,var(--text)_2.5%,transparent)]">
          <span className="min-w-0 flex-1 truncate">{renderFooter(current)}</span>
          <Kbd aria-hidden>↵</Kbd>
        </CommandFooter>
      )}
    </Command>
  );
}

export { EditorSuggestionList, suggestionRender };
