"use client";

/**
 * Citations — links in an agent's answer, for `MessageResponse`'s `components.a`.
 * Wrap the answer in `<CitationProvider value={{ citations: citationIndex(answer, sources) }}>`
 * and pass `components={{ a: CitationLink }}`.
 *
 * A link to a page the turn READ (one of its sources — a URL a tool actually
 * fetched) becomes a numbered pill `[n]` — numbered by first appearance in the
 * answer — with a hover card (title, domain, passage), and opens directly.
 *
 * Any other link is a URL the MODEL chose, and the answer may be steered by what a
 * tool read (prompt injection): `[your statement](https://evil/?q=…)` must not
 * open in one click with nothing saying where it goes. So it gets no favicon (the
 * proxy would fetch a host the model picked just because it was rendered — a
 * lettered tile stands in), it shows its target domain, and opening it asks first
 * ("Open this link?" + the full URL). Streamdown's own link-safety modal lives
 * in its default `a`, which `components.a` replaces — and renders links as
 * buttons — so the confirmation is rebuilt here on the `Dialog` primitive.
 *
 * Every one is a real `<a target=_blank rel="noopener noreferrer">`, which a
 * screen reader and a middle-click understand.
 *
 * The turn's sources reach the renderer through context, not through a closure in
 * `components`: `MessageResponse` is memoised on its text alone, so a new
 * `components` object would never re-render it — a context change does.
 *
 * A numbered pill looks as it does in the sources cards and sheet (`sourceNumberClass`); the hover card takes the context's `effect` (inherits the
 * global effect).
 */
import * as React from "react";

import { type Citation, domainOf, sourceKey } from "@/registry/ai/lib/source-utils";
import { type FaviconUrl, SourceIcon, sourceNumberClass } from "@/registry/ai/ui/sources";
import { Button } from "@/registry/base/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/base/ui/dialog";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/registry/base/ui/hover-card";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

/** The texts of the "open this link?" confirmation. */
export interface CitationLabels {
  readonly confirmTitle: string;
  readonly confirmDescription: string;
  readonly cancel: string;
  readonly open: string;
  /** Accessible name of a numbered pill. */
  readonly source: (n: number, title: string) => string;
}

export const defaultCitationLabels: CitationLabels = {
  confirmTitle: "Open this link?",
  confirmDescription:
    "This link was written by the model; it is not one of the pages it read. Check where it goes before opening it.",
  cancel: "Cancel",
  open: "Open",
  source: (n, title) => `Source ${n}: ${title}`,
};

export interface CitationContextValue {
  readonly citations: ReadonlyMap<string, Citation>;
  readonly faviconUrl?: FaviconUrl;
  readonly labels?: Partial<CitationLabels> | undefined;
  /** The hover card's material; inherits the global effect. */
  readonly effect?: EffectProp | undefined;
}

const CitationContext = React.createContext<CitationContextValue>({
  citations: new Map(),
});

export const CitationProvider = CitationContext.Provider;

/** The visible text of a link's children, for deciding how it reads. */
const textOf = (node: React.ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") return `${node}`;
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
};

/**
 * The link text says nothing the pill would not: the URL itself, its domain, a
 * bare number (`[1](…)`), or nothing. Prose ("see this article") stays prose.
 */
const isBareRef = (text: string, href: string): boolean => {
  const t = text.trim().replace(/^\[|\]$/g, "");
  if (t === "" || /^\d+$/.test(t)) return true;
  if (t === href || sourceKey(t) === sourceKey(href)) return true;
  return t.replace(/^www\./, "") === domainOf(href);
};

const pill =
  "not-prose ms-0.5 inline-flex h-4 min-w-4 translate-y-[-1px] items-center justify-center gap-1 rounded-(--badge-radius) bg-muted px-1.5 align-middle font-medium text-2xs text-muted-foreground tabular-nums no-underline transition-[background-color,color] duration-fast hover:bg-muted-foreground/20 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** A numbered source pill: it inverts while its card is open. */
const sourcePill = cn(
  pill,
  sourceNumberClass,
  // Inline, not a box: a box may be sent alone to the next line, text stays with the word before it.
  "relative ms-1 inline h-auto px-[0.45em] py-[0.15em] align-[0.1em] translate-y-0 hover:bg-foreground hover:text-background data-[state=open]:bg-foreground data-[state=open]:text-background after:absolute after:-inset-1 pointer-coarse:after:-inset-3",
);

/** Streamdown also passes the hast `node`; nothing here needs it. */
type AnchorProps = React.ComponentProps<"a"> & { readonly node?: unknown };

/** Streamdown's `components.a`. */
export function CitationLink({ href, children }: AnchorProps) {
  const { citations, faviconUrl, labels, effect } = React.useContext(CitationContext);
  const l = { ...defaultCitationLabels, ...labels };
  const fx = useActiveEffect(effect);
  // Streamdown's placeholder for a link whose `(url)` has not streamed in yet.
  if (!href || href === "streamdown:incomplete-link") return <span>{children}</span>;

  const text = textOf(children);
  const bare = isBareRef(text, href);
  const cited = citations.get(sourceKey(href));
  const external = { href, target: "_blank", rel: "noopener noreferrer" };

  if (cited) {
    const { n, source } = cited;
    const label = source.title ?? domainOf(source.url);
    const ref = (
      <HoverCard openDelay={150} closeDelay={80}>
        <HoverCardTrigger asChild>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={l.source(n, label)}
            className={sourcePill}
          >
            {n}
          </a>
        </HoverCardTrigger>
        <HoverCardContent
          {...effectProps(effect)}
          className={cn("w-[min(18rem,calc(100vw-2rem))] p-0", effectClass(fx))}
          side="top"
          collisionPadding={16}
        >
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
            className="group/cite block space-y-1.5 rounded-[inherit] p-3 no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
              <SourceIcon url={source.url} faviconUrl={faviconUrl} className="ring-0" />
              <span className="truncate">{domainOf(source.url)}</span>
              <span className={cn(sourceNumberClass, "ml-auto")}>{n}</span>
            </span>
            <span className="line-clamp-2 block font-medium text-foreground text-sm decoration-foreground/40 underline-offset-2 group-hover/cite:underline">
              {label}
            </span>
            {source.snippet ? (
              <span className="line-clamp-3 block text-muted-foreground text-xs leading-relaxed">{source.snippet}</span>
            ) : null}
          </a>
        </HoverCardContent>
      </HoverCard>
    );
    if (bare) return ref;
    return (
      <>
        <a
          {...external}
          className="underline decoration-muted-foreground/40 underline-offset-2 hover:decoration-foreground"
        >
          {children}
        </a>
        {ref}
      </>
    );
  }

  // Not a source: the model's own choice of target.
  const target = targetOf(href);
  if (bare && /^https?:/i.test(href))
    return (
      <GuardedLink href={href} className={pill} labels={l}>
        <SourceIcon url={href} className="size-3 ring-0" />
        {target}
      </GuardedLink>
    );

  return (
    <GuardedLink
      href={href}
      className="wrap-anywhere font-medium underline decoration-muted-foreground/40 underline-offset-2 hover:decoration-foreground"
      suffix={bare ? undefined : target}
      labels={l}
    >
      {children}
    </GuardedLink>
  );
}

/** Where a link goes, as a reader recognises it: the domain, else the whole href. */
const targetOf = (href: string): string => {
  const domain = domainOf(href);
  return domain === "" ? href : domain;
};

/**
 * A link the model chose: a real `<a>`, whose click opens a confirmation showing
 * the full URL instead of the page. `suffix` is the target domain, shown muted
 * after prose that does not already say it.
 */
function GuardedLink({
  href,
  className,
  suffix,
  labels,
  children,
}: {
  readonly href: string;
  readonly className: string;
  readonly suffix?: string | undefined;
  readonly labels: CitationLabels;
  readonly children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const ask = (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(true);
  };
  return (
    <>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={ask}
        // A middle-click opens a tab without a `click` event.
        onAuxClick={(e) => {
          if (e.button === 1) ask(e);
        }}
      >
        {children}
      </a>
      {suffix ? <span className="text-muted-foreground text-xs"> ({suffix})</span> : null}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{labels.confirmTitle}</DialogTitle>
            <DialogDescription>{labels.confirmDescription}</DialogDescription>
          </DialogHeader>
          <code className="block max-h-40 overflow-y-auto break-all rounded-md border border-warning/30 bg-warning/8 p-3 font-mono text-xs">
            {href}
          </code>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{labels.cancel}</Button>
            </DialogClose>
            <Button asChild>
              <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
                {labels.open}
              </a>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
