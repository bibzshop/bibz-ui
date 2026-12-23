"use client";

/**
 * LogViewSearch — the search field of a LogView: matches highlighted in the lines, "2 / 7", Enter
 * for the next match, Shift+Enter for the previous one, Escape clears. Mod+F inside the log focuses
 * it. Copied from Maestro (`apps/web/src/features/terminals/terminal-search.tsx`), detached from
 * its i18n and terminal addon.
 */
import type * as React from "react";
import { useEffect, useRef } from "react";

import { useLogView } from "@/registry/ai/ui/log-view/log-view";
import { Button } from "@/registry/base/ui/button";
import { ChevronDownIcon, ChevronUpIcon, SearchIcon, XIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

function LogViewSearch({ className, ...props }: React.ComponentProps<"div">) {
  const { query, setQuery, matches, activeMatch, setActiveMatch, labels, scrollRef } = useLogView();
  const input = useRef<HTMLInputElement>(null);
  const noMatch = query !== "" && matches.length === 0;

  const go = (step: 1 | -1) => {
    if (matches.length === 0) return;
    const next = (activeMatch + step + matches.length) % matches.length;
    setActiveMatch(next);
    const line = matches[next];
    if (line !== undefined) scrollRef.current?.toLine(line);
  };

  // A new query scrolls to its first match.
  const first = matches[0];
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the query changes.
  useEffect(() => {
    if (first !== undefined) scrollRef.current?.toLine(first);
  }, [query]);

  // Mod+F within the log focuses the field.
  useEffect(() => {
    const root = input.current?.closest('[data-slot="log-view"]');
    if (!root) return;
    const onKey = (event: Event) => {
      const e = event as KeyboardEvent;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    root.addEventListener("keydown", onKey);
    return () => root.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      role="search"
      data-slot="log-view-search"
      className={cn("mr-auto flex min-w-0 flex-1 items-center gap-1", className)}
      {...props}
    >
      <div className="relative flex min-w-0 max-w-64 flex-1 items-center @max-md/log-view:max-w-none">
        <SearchIcon aria-hidden className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground" />
        <input
          ref={input}
          type="search"
          value={query}
          placeholder={labels.search}
          aria-label={labels.search}
          aria-invalid={noMatch || undefined}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              go(event.shiftKey ? -1 : 1);
            } else if (event.key === "Escape" && query !== "") {
              event.preventDefault();
              setQuery("");
            }
          }}
          className="h-7 w-full min-w-0 rounded-(--field-radius) border border-transparent bg-transparent pr-2 pl-7 hover:bg-field focus-visible:bg-field text-xs pointer-coarse:h-10 pointer-coarse:text-base outline-none placeholder:text-muted-foreground focus-visible:border-line-strong focus-visible:ring-[3px] focus-visible:ring-ring/25 aria-invalid:border-destructive [&::-webkit-search-cancel-button]:hidden"
        />
      </div>
      {query !== "" ? (
        <span
          role="status"
          className={cn("shrink-0 text-xs tabular-nums", noMatch ? "text-destructive" : "text-muted-foreground")}
        >
          {noMatch ? labels.noMatch : labels.matches(activeMatch + 1, matches.length)}
        </span>
      ) : null}
      {query !== "" ? (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="pointer-coarse:size-10"
            aria-label={labels.previous}
            title={labels.previous}
            disabled={matches.length === 0}
            onClick={() => go(-1)}
          >
            <ChevronUpIcon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="pointer-coarse:size-10"
            aria-label={labels.next}
            title={labels.next}
            disabled={matches.length === 0}
            onClick={() => go(1)}
          >
            <ChevronDownIcon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="pointer-coarse:size-10"
            aria-label={labels.close}
            title={labels.close}
            onClick={() => setQuery("")}
          >
            <XIcon />
          </Button>
        </>
      ) : null}
    </div>
  );
}

export { LogViewSearch };
