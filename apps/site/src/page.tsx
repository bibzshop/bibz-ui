/**
 * The grammar of a page: a title and one line on the page's own ground, then sections a hairline
 * apart. No panel around the content: what is framed on this site is a component.
 */
import type { ComponentProps, ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { SiteLink } from "./link";

/** A framed area: what separates a stage from the page in every style. */
export const PANEL = "border border-line bg-background";

/** The column on the left of a page: it stays while the page scrolls. */
export const RAIL =
  "sticky top-12 hidden h-fit max-h-[calc(100svh-3rem)] w-52 shrink-0 overflow-y-auto overscroll-contain [scrollbar-width:thin] lg:block";

const WIDTHS = { text: "max-w-[52rem]", wide: "max-w-[92rem]", full: "max-w-none" } as const;

export function Page({
  width = "wide",
  className,
  ...props
}: ComponentProps<"main"> & { width?: keyof typeof WIDTHS }) {
  return (
    <main
      tabIndex={-1}
      className={cn(
        "mx-auto flex w-full min-w-0 flex-col gap-8 px-4 pt-6 pb-16 outline-none sm:px-6 sm:pt-10 lg:px-8",
        WIDTHS[width],
        className,
      )}
      {...props}
    />
  );
}

export function PageHeader({
  title,
  lead,
  children,
  className,
}: {
  title: ReactNode;
  lead?: ReactNode;
  /** Beside the title on a wide screen, under it on a phone: actions, a switch. */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-4", className)}>
      <div className="min-w-0">
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance type-display sm:text-4xl">
          {title}
        </h1>
        {lead && <p className="mt-1.5 max-w-[60ch] text-pretty text-muted-foreground">{lead}</p>}
      </div>
      {children && <div className="min-w-0 max-w-full">{children}</div>}
    </header>
  );
}

/** A section of a page, a hairline under the one before. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("min-w-0 border-t border-line bg-background pt-6", className)} {...props} />;
}

interface Neighbour {
  readonly to: string;
  readonly label: string;
}

/** Where to go when the page is read: the one before, the one after. */
export function Neighbours({ previous, next }: { previous?: Neighbour | undefined; next?: Neighbour | undefined }) {
  const link =
    "group flex min-w-0 items-center gap-2 rounded-sm py-2 text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
  return (
    <nav aria-label="Previous and next" className="mt-16 flex justify-between gap-6 border-t border-line pt-4 text-sm">
      {previous ? (
        <SiteLink to={previous.to} rel="prev" className={link}>
          <ArrowLeft className="size-4 shrink-0" />
          <span className="truncate">{previous.label}</span>
        </SiteLink>
      ) : (
        <span />
      )}
      {next && (
        <SiteLink to={next.to} rel="next" className={cn(link, "text-right")}>
          <span className="truncate">{next.label}</span>
          <ArrowRight className="size-4 shrink-0" />
        </SiteLink>
      )}
    </nav>
  );
}
