"use client";

/**
 * Sources — the pages a turn read: `SourcesStrip` (overlapping favicons and
 * "N sources", a button), `SourcesSheet` (every source with title, domain and
 * passage, in a side sheet), `SourceFaces`, `SourceIcon`.
 *
 * Favicons come from `faviconUrl(domain)` — point it at your own proxy so the
 * browser never tells a third party which sites a conversation read. Without it,
 * or when the image fails, a lettered tile stands in.
 */
import * as React from "react";

import { domainOf, type Source } from "@/registry/ai/lib/source-utils";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/registry/base/ui/sheet";
import { ExternalLink } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

/** A favicon URL for a domain. */
export type FaviconUrl = ((domain: string) => string) | undefined;

/** How many faces a strip shows before "+N". */
const SHOWN = 3;

export function SourceIcon({
  url,
  faviconUrl,
  className,
}: {
  readonly url: string;
  readonly faviconUrl?: FaviconUrl;
  readonly className?: string | undefined;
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
      />
    );
  return (
    <span aria-hidden className={cn(box, "bg-primary/15 font-semibold text-[9px] text-primary uppercase leading-none")}>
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
        {sources.slice(0, SHOWN).map((s) => (
          <SourceIcon key={s.url} url={s.url} faviconUrl={faviconUrl} />
        ))}
      </span>
      {rest > 0 ? <span className="ml-1 text-[10px] text-muted-foreground tabular-nums">+{rest}</span> : null}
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
}: {
  readonly sources: readonly Source[];
  readonly faviconUrl?: FaviconUrl;
  readonly onOpen: () => void;
  readonly className?: string | undefined;
  /** The visible text; "N sources" by default. */
  readonly label?: ((count: number) => string) | undefined;
}) {
  if (sources.length === 0) return null;
  const text = (label ?? sourcesLabel)(sources.length);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Show ${text}`}
      className={cn(
        "not-prose inline-flex w-fit items-center gap-2 rounded-full bg-muted/60 py-1 pr-2.5 pl-1.5 pointer-coarse:min-h-11 text-muted-foreground text-xs transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <SourceFaces sources={sources} faviconUrl={faviconUrl} />
      <span>{text}</span>
    </button>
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
                className="group flex gap-3 rounded-md p-3 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="mt-0.5 w-4 shrink-0 text-right text-muted-foreground text-xs tabular-nums">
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
