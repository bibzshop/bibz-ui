"use client";

/**
 * Prompt input menu — the listbox of the editor's trigger menus (`@`, `/`, `#`…). The focus stays
 * in the editor, which points at the active row with `aria-activedescendant`; a click picks without
 * taking the focus. Consecutive rows of the same `section` form a titled group; each row has a
 * tinted icon (its `tone`), the matched part of its title in bold, a detail and a hint; a custom
 * `render` replaces the row's content. While an async source answers, skeleton rows stand in; with
 * nothing found, `empty` says so. Rows grow to 44px under a coarse pointer, and the key help hides.
 * Props: `listId`, `label`, `options`, `active`, `query`, `searching`, `empty`, `heading`, `tone`,
 * `effect`, `labels`, `onPick`, `onHover`.
 * Copied from Maestro (`apps/web/src/features/session/chat-next/command-menu.tsx` and the key help
 * of `chat/composer-menu.tsx`).
 */
import type * as React from "react";
import { useEffect, useRef } from "react";

import { type PromptTone, toneColor } from "@/registry/ai/lib/prompt-mentions";
import { Kbd } from "@/registry/base/ui/kbd";
import { Skeleton } from "@/registry/base/ui/skeleton";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CornerDownLeftIcon,
  LoaderCircleIcon,
  SearchIcon,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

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
  /** The icon tile's colour. */
  tone?: PromptTone | undefined;
  /** Replaces the row's content (the row keeps its listbox role, keys and hover). */
  render?: ((state: { active: boolean }) => React.ReactNode) | undefined;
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

/** The title with the query's first match in bold. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().toLowerCase();
  const at = q === "" ? -1 : text.toLowerCase().indexOf(q);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-semibold text-inherit">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

export const promptMenuOptionId = (menuId: string, index: number) => `${menuId}-opt-${index}`;

/** The pattern a tinted layer wears under the `dot` and `dither` effects. */
export function trameClass(effect: string): string {
  if (effect === "dot") return "trame-dot";
  if (effect === "dither") return "dither-mask-50";
  return "";
}

export interface PromptInputMenuProps extends Omit<React.ComponentProps<"div">, "onSelect"> {
  /** The listbox id the editor points at. */
  listId: string;
  label: string;
  options: readonly PromptMenuOption[];
  active: number;
  /** What was typed after the trigger: its match is bolded in titles. */
  query?: string;
  searching?: boolean;
  empty?: React.ReactNode;
  /** A heading above the list (icon and title). */
  heading?: React.ReactNode;
  /** The heading icon's and the row icons' colour. */
  tone?: PromptTone;
  /** Kept for compatibility: the active row wears the style's hover fill. */
  effect?: EffectProp;
  labels?: Partial<PromptMenuLabels>;
  onPick: (index: number) => void;
  onHover: (index: number) => void;
}

function PromptInputMenu({
  listId,
  label,
  options,
  active,
  query = "",
  searching = false,
  empty,
  heading,
  tone = "primary",
  effect: _effect,
  labels: labelsProp,
  onPick,
  onHover,
  className,
  style,
  ...props
}: PromptInputMenuProps) {
  const labels = { ...promptMenuLabels, ...labelsProp };
  void _effect;
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  return (
    <div
      data-slot="prompt-input-menu"
      className={cn(
        // The tile sits in a row four pixels in from the pane's edge, five from the row's.
        "flex flex-col overflow-hidden [--tile-radius:min(var(--shape-md),max(var(--shape-sm),calc(var(--overlay-radius)-9px)))]",
        className,
      )}
      style={{ "--tone": toneColor(tone), ...style } as React.CSSProperties}
      {...props}
    >
      {heading ? (
        <div
          data-slot="prompt-input-menu-heading"
          className="flex items-center gap-2 px-2.5 pt-2.5 pb-1 text-muted-foreground text-xs [&_svg]:size-3.5"
        >
          {heading}
          {searching && options.length > 0 ? (
            <LoaderCircleIcon className="ml-auto animate-spin text-(--tone) motion-reduced:animate-none" />
          ) : null}
        </div>
      ) : null}
      <div
        ref={list}
        id={listId}
        role="listbox"
        aria-label={label}
        aria-busy={searching || undefined}
        className="flex max-h-72 scroll-py-1 flex-col overflow-y-auto overscroll-contain px-1 pb-1 max-sm:max-h-[min(18rem,40dvh)]"
      >
        {options.length === 0 && searching ? (
          <div role="presentation" aria-label={labels.searching} className="flex flex-col gap-1 py-1">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-2.5 px-2 py-1.5">
                <Skeleton className="size-7 shrink-0 rounded-(--tile-radius)" />
                <span className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-2.5" style={{ width: `${62 - row * 14}%` }} />
                  <Skeleton className="h-2" style={{ width: `${40 + row * 9}%` }} />
                </span>
              </div>
            ))}
            <span className="sr-only">{labels.searching}</span>
          </div>
        ) : null}
        {options.length === 0 && !searching ? (
          <div
            role="presentation"
            data-slot="prompt-input-menu-empty"
            className="flex flex-col items-center gap-1.5 px-3 py-5 text-center text-muted-foreground text-xs"
          >
            <span className="flex size-8 items-center justify-center rounded-md bg-muted [&_svg]:size-4">
              <SearchIcon aria-hidden />
            </span>
            {empty}
          </div>
        ) : null}
        {sectionsOf(options).map((section, sectionIndex) => {
          const rows = section.rows.map(({ option, index }) => {
            const isActive = index === active;
            return (
              <div
                key={option.id}
                id={promptMenuOptionId(listId, index)}
                role="option"
                tabIndex={-1}
                data-slot="prompt-input-menu-option"
                data-index={index}
                data-option={option.id}
                data-active={isActive || undefined}
                aria-selected={isActive}
                aria-disabled={option.disabled || undefined}
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => {
                  if (!isActive) onHover(index);
                }}
                onClick={() => onPick(index)}
                style={option.tone ? ({ "--tone": toneColor(option.tone) } as React.CSSProperties) : undefined}
                className={cn(
                  "group/option relative flex min-h-8 min-w-0 cursor-default select-none items-center gap-2.5 rounded-[max(0px,calc(var(--overlay-radius)-4px))] px-1.5 py-1 text-sm",
                  "data-active:bg-accent data-active:text-accent-foreground pointer-coarse:min-h-11",
                  option.disabled && "cursor-not-allowed opacity-50",
                )}
              >
                {option.render ? (
                  option.render({ active: isActive })
                ) : (
                  <>
                    {option.icon !== undefined ? (
                      <span
                        aria-hidden
                        className="flex size-7 shrink-0 items-center justify-center rounded-(--tile-radius) bg-[color-mix(in_oklab,var(--tone)_11%,transparent)] text-(--tone) [&_svg]:size-3.5"
                      >
                        {option.icon}
                      </span>
                    ) : null}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={cn("min-w-0 truncate", option.mono && "font-mono text-[0.8125rem]")}>
                        <Highlight text={option.title} query={query} />
                      </span>
                      {option.detail !== undefined ? (
                        <span className="truncate text-muted-foreground text-xs leading-snug group-data-active/option:[color:color-mix(in_oklab,var(--fill-hover-text)_72%,var(--fill-hover))]">
                          {option.detail}
                        </span>
                      ) : null}
                    </span>
                    {option.hint !== undefined ? (
                      <span className="shrink-0 font-mono text-subtle-foreground text-xs group-data-active/option:text-inherit">
                        {option.hint}
                      </span>
                    ) : null}
                    <CornerDownLeftIcon
                      aria-hidden
                      className={cn("size-3.5 shrink-0 opacity-0 pointer-coarse:hidden", isActive && "opacity-60")}
                    />
                  </>
                )}
              </div>
            );
          });
          if (section.title === undefined) return rows;
          const headingId = `${listId}-section-${sectionIndex}`;
          return (
            <div key={headingId} role="group" aria-labelledby={headingId} className="flex flex-col not-first:mt-1.5">
              <div
                id={headingId}
                role="presentation"
                className="px-1.5 pt-1.5 pb-1 font-medium text-2xs text-subtle-foreground"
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
        className="flex h-9 items-center gap-3 border-line border-t px-2.5 text-muted-foreground text-xs pointer-coarse:hidden"
      >
        <span className="flex items-center gap-1.5">
          <Kbd>
            <ArrowUpIcon />
          </Kbd>
          <Kbd>
            <ArrowDownIcon />
          </Kbd>
          {labels.navigate}
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>
            <CornerDownLeftIcon />
          </Kbd>
          {labels.pick}
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          <Kbd>Esc</Kbd>
          {labels.close}
        </span>
      </div>
    </div>
  );
}

export { PromptInputMenu };
