"use client";

/**
 * Sources — the pages a turn read: `SourcesStrip` (overlapping favicons and
 * "N sources", a button), `SourceCards` (a row of numbered cards — favicon, domain,
 * title — that scrolls sideways on a phone, ending on a "+N" card that opens the
 * sheet), `SourcesSheet` (every source with title, domain and passage, in a side
 * sheet), `SourceFaces`, `SourceIcon`. Favicons pop in one after the other as
 * sources arrive.
 *
 * Favicons come from `faviconUrl(domain)` — point it at your own proxy so the
 * browser never tells a third party which sites a conversation read. Without it,
 * or when the image fails, a lettered tile stands in. Each domain keeps one accent
 * (`sourceTintClass`): its tile, its number, its citation pill.
 * `SourcesStrip` and `SourceCards` take `effect` (inherits the global effect).
 */
import * as React from "react";

import { domainOf, type Source, sourceTint } from "@/registry/ai/lib/source-utils";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/registry/base/ui/sheet";
import { ExternalLink } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

/** The accent classes a source wears, by `sourceTint`: tokens only. */
const SOURCE_TINTS = [
  "bg-chart-1/15 text-chart-1 hover:bg-chart-1/25 hover:text-chart-1",
  "bg-info/15 text-info hover:bg-info/25 hover:text-info",
  "bg-chart-2/15 text-chart-2 hover:bg-chart-2/25 hover:text-chart-2",
  "bg-chart-3/18 text-chart-3 hover:bg-chart-3/28 hover:text-chart-3",
  "bg-chart-5/18 text-chart-5 hover:bg-chart-5/28 hover:text-chart-5",
] as const;

/** A domain's accent (tinted background and ink), stable across every source surface. */
export const sourceTintClass = (url: string): string => SOURCE_TINTS[sourceTint(url)] ?? SOURCE_TINTS[0];

/** A favicon URL for a domain. */
export type FaviconUrl = ((domain: string) => string) | undefined;

/** How many faces a strip shows before "+N". */
const SHOWN = 3;

export function SourceIcon({
  url,
  faviconUrl,
  className,
  style,
}: {
  readonly url: string;
  readonly faviconUrl?: FaviconUrl;
  readonly className?: string | undefined;
  readonly style?: React.CSSProperties | undefined;
}) {
  const domain = domainOf(url);
  const [failed, setFailed] = React.useState(false);
  const src = faviconUrl && !failed ? faviconUrl(domain) : undefined;
  const box = cn(
    "inline-flex size-4 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-background",
    className,
  );
  if (src)
    return (
      <img
        src={src}
        alt=""
        aria-hidden
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn(box, "bg-muted object-cover")}
        style={style}
      />
    );
  return (
    <span
      aria-hidden
      className={cn(box, "font-semibold text-[9px] uppercase leading-none", sourceTintClass(url))}
      style={style}
    >
      {domain.charAt(0)}
    </span>
  );
}

/** Overlapping faces: the first few sources, then "+N". */
export function SourceFaces({
  sources,
  faviconUrl,
  className,
}: {
  readonly sources: readonly Source[];
  readonly faviconUrl?: FaviconUrl;
  readonly className?: string | undefined;
}) {
  const rest = sources.length - SHOWN;
  return (
    <span className={cn("inline-flex items-center", className)}>
      <span className="flex -space-x-1">
        {sources.slice(0, SHOWN).map((s, i) => (
          <SourceIcon
            key={s.url}
            url={s.url}
            faviconUrl={faviconUrl}
            className="animate-pop-in"
            style={{ "--stagger": i } as React.CSSProperties}
          />
        ))}
      </span>
      {rest > 0 ? (
        <span key={rest} className="ml-1 animate-enter text-[10px] text-muted-foreground tabular-nums">
          +{rest}
        </span>
      ) : null}
    </span>
  );
}

/** "1 source", "4 sources". */
export const sourcesLabel = (n: number) => (n === 1 ? "1 source" : `${n} sources`);

/** The strip under a turn's activity; opens the turn's sources sheet. */
export function SourcesStrip({
  sources,
  faviconUrl,
  onOpen,
  className,
  label,
  effect,
}: {
  readonly sources: readonly Source[];
  readonly faviconUrl?: FaviconUrl;
  readonly onOpen: () => void;
  readonly className?: string | undefined;
  /** The visible text; "N sources" by default. */
  readonly label?: ((count: number) => string) | undefined;
  /** The pill's material; inherits the global effect. */
  readonly effect?: EffectProp | undefined;
}) {
  const fx = useActiveEffect(effect);
  if (sources.length === 0) return null;
  const text = (label ?? sourcesLabel)(sources.length);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Show ${text}`}
      {...effectProps(effect)}
      className={cn(
        "not-prose inline-flex w-fit items-center gap-2 rounded-full border border-transparent bg-muted/60 py-1 pr-2.5 pl-1.5 pointer-coarse:min-h-11 text-muted-foreground text-xs transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        effectClass(fx),
        className,
      )}
    >
      <SourceFaces sources={sources} faviconUrl={faviconUrl} />
      <span>{text}</span>
    </button>
  );
}

/** How many cards the row shows before the "+N" card. */
const CARDS = 4;

/**
 * The sources as a row of numbered cards, the way a search answer opens: each a
 * real link to its page; past `max`, a last card with the remaining faces opens
 * the sheet (`onOpen`). Cards arrive one after the other; on a narrow screen the
 * row scrolls sideways and snaps to each card.
 */
export function SourceCards({
  sources,
  faviconUrl,
  onOpen,
  max = CARDS,
  moreLabel = (n: number) => `+${n} more`,
  className,
  effect,
}: {
  readonly sources: readonly Source[];
  readonly faviconUrl?: FaviconUrl;
  /** Open every source (your sheet); absent, no "+N" card. */
  readonly onOpen?: (() => void) | undefined;
  readonly max?: number | undefined;
  readonly moreLabel?: ((n: number) => string) | undefined;
  readonly className?: string | undefined;
  /** Each card's material; inherits the global effect. */
  readonly effect?: EffectProp | undefined;
}) {
  const fx = useActiveEffect(effect);
  if (sources.length === 0) return null;
  const shown = onOpen && sources.length > max ? sources.slice(0, max - 1) : sources.slice(0, max);
  const rest = sources.slice(shown.length);
  const card = cn(
    "flex min-h-[5.25rem] w-40 shrink-0 snap-start flex-col justify-between gap-1 rounded-(--card-radius) border border-transparent bg-surface-raised surface-raised p-2.5 text-left shadow-[0_0_0_1px_var(--color-line)] transition-[background-color,box-shadow,translate] duration-fast hover:-translate-y-px hover:bg-accent hover:shadow-[0_0_0_1px_var(--color-line-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring @lg/sources:w-auto @lg/sources:min-w-0 @lg/sources:flex-1",
    effectClass(fx),
  );
  return (
    <div data-slot="source-cards" className={cn("not-prose @container/sources w-full min-w-0", className)}>
      <ol className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-1 py-1 [scrollbar-width:none] @max-lg/sources:[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)]">
        {shown.map((s, i) => (
          <li
            key={s.url}
            className="flex animate-enter @lg/sources:min-w-0 @lg/sources:flex-1"
            style={{ "--stagger": i } as React.CSSProperties}
          >
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              {...effectProps(effect)}
              className={card}
              title={s.title ?? s.url}
            >
              <span className="line-clamp-2 text-foreground text-xs leading-snug">{s.title ?? domainOf(s.url)}</span>
              <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                <SourceIcon url={s.url} faviconUrl={faviconUrl} className="size-3.5 ring-0" />
                <span className="truncate">{domainOf(s.url)}</span>
                <span
                  className={cn(
                    "ml-auto flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full px-1 font-medium text-[10px] tabular-nums",
                    sourceTintClass(s.url),
                  )}
                >
                  {i + 1}
                </span>
              </span>
            </a>
          </li>
        ))}
        {onOpen && rest.length > 0 ? (
          <li
            className="flex animate-enter @lg/sources:min-w-0 @lg/sources:flex-1"
            style={{ "--stagger": shown.length } as React.CSSProperties}
          >
            <button type="button" onClick={onOpen} {...effectProps(effect)} className={card}>
              <SourceFaces sources={rest} faviconUrl={faviconUrl} />
              <span className="text-[11px] text-muted-foreground">{moreLabel(rest.length)}</span>
            </button>
          </li>
        ) : null}
      </ol>
    </div>
  );
}

/** Every source of a turn: face, title, domain, the highlighted passage, a link. */
export function SourcesSheet({
  sources,
  faviconUrl,
  open,
  onOpenChange,
  title = "Sources",
  description,
}: {
  readonly sources: readonly Source[];
  readonly faviconUrl?: FaviconUrl;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title?: string | undefined;
  /** Under the title; "N sources read for this answer." by default. */
  readonly description?: string | undefined;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description ?? `${sourcesLabel(sources.length)} read for this answer.`}</SheetDescription>
        </SheetHeader>
        <ol className="flex-1 space-y-1 overflow-y-auto p-2">
          {sources.map((s, i) => (
            <li key={s.url}>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-w-0 gap-3 rounded-md p-3 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 font-medium text-[11px] tabular-nums",
                    sourceTintClass(s.url),
                  )}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                    <SourceIcon url={s.url} faviconUrl={faviconUrl} className="ring-0" />
                    <span className="truncate">{domainOf(s.url)}</span>
                    <ExternalLink className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                  <span className="line-clamp-2 block font-medium text-foreground text-sm">
                    {s.title ?? domainOf(s.url)}
                  </span>
                  {s.snippet ? (
                    <span className="line-clamp-3 block text-muted-foreground text-xs leading-relaxed">
                      {s.snippet}
                    </span>
                  ) : null}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </SheetContent>
    </Sheet>
  );
}
