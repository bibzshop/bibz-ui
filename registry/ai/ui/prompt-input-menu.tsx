"use client";

/**
 * Prompt input menu — the listbox of the editor's `@` and `/` menus. The focus stays in the editor,
 * which points at the active row with `aria-activedescendant`; a click picks without taking the
 * focus. Consecutive rows of the same `section` form a titled group; a disabled row says why.
 * Copied from Maestro (`apps/web/src/features/session/chat-next/command-menu.tsx` and the key help
 * of `chat/composer-menu.tsx`).
 */
import type * as React from "react";
import { useEffect, useRef } from "react";

import { Kbd } from "@/registry/base/ui/kbd";
import { ArrowDownIcon, ArrowUpIcon, CornerDownLeftIcon, LoaderCircleIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface PromptMenuOption {
  id: string;
  title: string;
  detail?: string | undefined;
  /** At the right of the row. */
  hint?: string | undefined;
  icon?: React.ReactNode;
  section?: string | undefined;
  disabled?: boolean | undefined;
  /** Title in the code face (a command, a path). */
  mono?: boolean | undefined;
}

export interface PromptMenuLabels {
  navigate: string;
  pick: string;
  close: string;
  searching: string;
}

export const promptMenuLabels: PromptMenuLabels = {
  navigate: "Move",
  pick: "Pick",
  close: "Close",
  searching: "Searching…",
};

interface Section {
  title: string | undefined;
  rows: { option: PromptMenuOption; index: number }[];
}

function sectionsOf(options: readonly PromptMenuOption[]): Section[] {
  const out: Section[] = [];
  options.forEach((option, index) => {
    const last = out.at(-1);
    if (last !== undefined && last.title === option.section) last.rows.push({ option, index });
    else out.push({ title: option.section, rows: [{ option, index }] });
  });
  return out;
}

export const promptMenuOptionId = (menuId: string, index: number) => `${menuId}-opt-${index}`;

export interface PromptInputMenuProps extends Omit<React.ComponentProps<"div">, "onSelect"> {
  /** The listbox id the editor points at. */
  listId: string;
  label: string;
  options: readonly PromptMenuOption[];
  active: number;
  searching?: boolean;
  empty?: React.ReactNode;
  /** A heading above the list (icon and title). */
  heading?: React.ReactNode;
  labels?: Partial<PromptMenuLabels>;
  onPick: (index: number) => void;
  onHover: (index: number) => void;
}

function PromptInputMenu({
  listId,
  label,
  options,
  active,
  searching = false,
  empty,
  heading,
  labels: labelsProp,
  onPick,
  onHover,
  className,
  ...props
}: PromptInputMenuProps) {
  const labels = { ...promptMenuLabels, ...labelsProp };
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  return (
    <div data-slot="prompt-input-menu" className={cn("flex flex-col overflow-hidden", className)} {...props}>
      {heading ? (
        <div
          data-slot="prompt-input-menu-heading"
          className="flex items-center gap-2 border-line border-b px-3 py-1.5 text-muted-foreground text-xs [&_svg]:size-3.5"
        >
          {heading}
          {searching ? <LoaderCircleIcon className="ml-auto animate-spin motion-reduced:animate-none" /> : null}
        </div>
      ) : null}
      <div
        ref={list}
        id={listId}
        role="listbox"
        aria-label={label}
        className="flex max-h-72 scroll-py-1 flex-col overflow-y-auto overscroll-contain p-1"
      >
        {options.length === 0 ? (
          <div role="presentation" className="flex items-center gap-2 px-2.5 py-3 text-muted-foreground text-xs">
            {searching ? <LoaderCircleIcon className="size-3.5 animate-spin motion-reduced:animate-none" /> : null}
            {searching ? labels.searching : empty}
          </div>
        ) : null}
        {sectionsOf(options).map((section, sectionIndex) => {
          const rows = section.rows.map(({ option, index }) => (
            <div
              key={option.id}
              id={promptMenuOptionId(listId, index)}
              role="option"
              tabIndex={-1}
              data-slot="prompt-input-menu-option"
              data-index={index}
              data-option={option.id}
              data-active={index === active || undefined}
              aria-selected={index === active}
              aria-disabled={option.disabled || undefined}
              onPointerDown={(event) => event.preventDefault()}
              onPointerMove={() => {
                if (index !== active) onHover(index);
              }}
              onClick={() => onPick(index)}
              className={cn(
                "flex min-w-0 cursor-default select-none items-center gap-2.5 rounded-(--nav-radius) px-2 py-1.5 text-sm",
                "data-active:bg-accent data-active:text-accent-foreground",
                option.disabled && "cursor-not-allowed opacity-50",
              )}
            >
              {option.icon !== undefined ? (
                <span
                  aria-hidden
                  className="flex size-5 shrink-0 items-center justify-center rounded-(--badge-radius) bg-muted text-muted-foreground [&_svg]:size-3.5"
                >
                  {option.icon}
                </span>
              ) : null}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={cn("min-w-0 truncate", option.mono && "font-mono text-xs")}>{option.title}</span>
                {option.detail !== undefined ? (
                  <span className="truncate text-muted-foreground text-xs leading-snug">{option.detail}</span>
                ) : null}
              </span>
              {option.hint !== undefined ? (
                <span className="shrink-0 font-mono text-subtle-foreground text-xs">{option.hint}</span>
              ) : null}
            </div>
          ));
          if (section.title === undefined) return rows;
          const headingId = `${listId}-section-${sectionIndex}`;
          return (
            <div key={headingId} role="group" aria-labelledby={headingId} className="flex flex-col not-first:mt-1">
              <div
                id={headingId}
                role="presentation"
                className="px-2 pt-1.5 pb-1 font-medium text-subtle-foreground text-xs"
              >
                {section.title}
              </div>
              {rows}
            </div>
          );
        })}
      </div>
      <div
        aria-hidden
        data-slot="prompt-input-menu-keys"
        className="flex items-center gap-3 border-line border-t px-3 py-1.5 text-subtle-foreground text-xs"
      >
        <span className="flex items-center gap-1">
          <Kbd className="h-4 min-w-4 px-0.5">
            <ArrowUpIcon className="size-2.5" />
          </Kbd>
          <Kbd className="h-4 min-w-4 px-0.5">
            <ArrowDownIcon className="size-2.5" />
          </Kbd>
          {labels.navigate}
        </span>
        <span className="flex items-center gap-1">
          <Kbd className="h-4 min-w-4 px-0.5">
            <CornerDownLeftIcon className="size-2.5" />
          </Kbd>
          {labels.pick}
        </span>
        <span className="ml-auto flex items-center gap-1">
          <Kbd className="h-4 px-1">Esc</Kbd>
          {labels.close}
        </span>
      </div>
    </div>
  );
}

export { PromptInputMenu };
