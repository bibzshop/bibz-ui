/**
 * The calm side of the Signal design: a content page is a column of solid,
 * outlined panels on the still sunken ground the frame lays off the home page
 * (the animated field is the home page's alone). Text always sits on a panel.
 */
import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "@/registry/core/lib/utils";
import { NAV } from "./nav";

/** A panel's ground and outline: what separates it from the page ground in every style. */
export const PANEL = "border border-line bg-background";

const WIDTHS = { text: "max-w-4xl", wide: "max-w-[92rem]", full: "max-w-none" } as const;

export function Page({
  width = "wide",
  className,
  ...props
}: ComponentProps<"main"> & { width?: keyof typeof WIDTHS }) {
  return (
    <main
      className={cn(
        "mx-auto flex w-full flex-col gap-2 px-2 pt-2 pb-2 sm:gap-3 sm:px-6 sm:pt-6 sm:pb-6 lg:px-8",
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
  /** What sits under the lead: actions, counts, a switch. */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn(PANEL, "p-6 sm:p-10", className)}>
      <h1 className="max-w-[18ch] text-[clamp(2.2rem,5vw,4.25rem)] leading-[0.95] font-semibold text-balance type-display">
        {title}
      </h1>
      {lead && <p className="mt-4 max-w-[62ch] text-pretty text-muted-foreground">{lead}</p>}
      {children && <div className="mt-6">{children}</div>}
    </header>
  );
}

export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn(PANEL, "p-6 sm:p-8", className)} {...props} />;
}

export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        "relative mt-auto flex flex-wrap gap-x-6 gap-y-2 border-t border-line bg-background px-4 py-5 font-mono text-xs text-muted-foreground sm:px-8",
        className,
      )}
    >
      <span className="text-foreground">Bibz UI</span>
      {NAV.map((n) => (
        <Link key={n.to} to={n.to} className="hover:text-foreground">
          {n.label}
        </Link>
      ))}
      <a href="/llms.txt" className="hover:text-foreground sm:ml-auto">
        llms.txt
      </a>
    </footer>
  );
}
