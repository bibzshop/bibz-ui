"use client";

/**
 * Landing hero — the top of a marketing page: a navigation bar, a headline that takes the full width,
 * what the product does beside the two calls to action, then the product itself, standing in a landscape
 * that rises out of the page. The landscape is drawn in the page's render and the product wears its
 * surface: the same screen is a photograph under glass, a dot matrix, or an engraving. The default stage
 * is a page of a field notebook: each paragraph has, in its margin, what became of it.
 *
 *   <LandingHero title="Meetings end. The notes keep working." description="…"
 *     primaryAction={{ label: "Start free", href: "/signup" }}
 *     backdrop={<LandingBackdrop src={SCENES.valley} darkSrc={SCENES.dusk} />}>
 *     <LandingNotebook title="Pricing sync">…</LandingNotebook>
 *   </LandingHero>
 *
 * Props: `brand`, `links`, `signIn`, `announcement`, `title`, `description`, `primaryAction`,
 * `secondaryAction`, `footnote`, `backdrop`; `children` is the stage (a screenshot, a video, your own UI).
 * An action is `{ label, href?, onClick?, icon? }`. The sizes follow the container, not the window.
 * Parts: LandingHero, LandingNav, LandingBackdrop (`src`, `darkSrc`, `alt`, `tone`), LandingNotebook, LandingNotebookLine (`note`: the margin).
 * Stacks with `landing-features`, `pricing` and `landing-footer`: same column, same rhythm.
 */
import type * as React from "react";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Picture, type PictureProps } from "@/registry/base/ui/picture";
import { ArrowRight, Menu, NotebookPen } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface LandingAction {
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: React.ReactNode;
}
export interface LandingBrand {
  name: string;
  logo?: React.ReactNode;
  href?: string;
}

const BRAND: LandingBrand = { name: "Fieldnote", logo: <NotebookPen />, href: "#" };
const LINKS: LandingAction[] = [
  { label: "Product", href: "#product" },
  { label: "Pricing", href: "#pricing" },
  { label: "Customers", href: "#customers" },
  { label: "Docs", href: "#docs" },
];

function ActionButton({ action, ...props }: { action: LandingAction } & React.ComponentProps<typeof Button>) {
  const content = (
    <>
      {action.label}
      {action.icon}
    </>
  );
  return action.href ? (
    <Button asChild {...props}>
      <a href={action.href} onClick={action.onClick}>
        {content}
      </a>
    </Button>
  ) : (
    <Button onClick={action.onClick} {...props}>
      {content}
    </Button>
  );
}

export interface LandingNavProps extends React.ComponentProps<"header"> {
  brand?: LandingBrand;
  links?: LandingAction[];
  signIn?: LandingAction | null;
  action?: LandingAction | null;
}

/** The bar on top: the links fold into a menu when the page is narrow. */
export function LandingNav({
  brand = BRAND,
  links = LINKS,
  signIn = { label: "Sign in", href: "#sign-in" },
  action,
  className,
  ...props
}: LandingNavProps) {
  return (
    <header data-slot="landing-nav" className={cn("flex h-16 items-center gap-6", className)} {...props}>
      <a
        href={brand.href ?? "#"}
        className="flex h-10 items-center gap-2 rounded-md text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-5"
      >
        {brand.logo}
        {brand.name}
      </a>
      <nav aria-label="Main" className="hidden items-center gap-1 text-sm @3xl/landing:flex">
        {links.map((link) => (
          <a
            key={link.label}
            href={link.href}
            onClick={link.onClick}
            className="flex h-9 items-center rounded-md px-3 text-muted-foreground outline-none transition-colors duration-fast hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {link.label}
          </a>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        {signIn ? (
          <ActionButton action={signIn} variant="ghost" size="sm" className="hidden @3xl/landing:inline-flex" />
        ) : null}
        {action ? <ActionButton action={{ ...action, icon: null }} variant="outline" size="sm" /> : null}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Menu" className="-mr-2 @3xl/landing:hidden">
              <Menu />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {links.map((link) => (
              <DropdownMenuItem key={link.label} asChild>
                <a href={link.href} onClick={link.onClick}>
                  {link.label}
                </a>
              </DropdownMenuItem>
            ))}
            {signIn ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <a href={signIn.href} onClick={signIn.onClick}>
                    {signIn.label}
                  </a>
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

/** A ruled page. Its lines are `LandingNotebookLine`s; everything sits on a 28px grid. */
export function LandingNotebook({
  title,
  date,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"article">, "title"> & { title?: React.ReactNode; date?: React.ReactNode }) {
  return (
    <article
      data-slot="landing-notebook"
      className={cn(
        "relative isolate overflow-hidden rounded-(--card-radius) border border-line bg-surface-floating px-5 pt-7 text-left shadow-floating surface-floating @3xl/landing:pl-16 @3xl/landing:pr-8",
        // The ruling is its own layer: the surface underneath keeps the style's sheen.
        "before:pointer-events-none before:absolute before:inset-x-0 before:top-14 before:bottom-7 before:-z-1 before:bg-[repeating-linear-gradient(to_bottom,transparent_0_27px,var(--line-subtle)_27px_28px)]",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-10 hidden w-px bg-destructive/40 @3xl/landing:block dark:bg-destructive/60"
      />
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 leading-7">
        <h2 className="type-display text-lg leading-7 font-heading">{title}</h2>
        <p className="text-xs leading-7 text-muted-foreground">{date}</p>
      </header>
      <div className="pt-7">{children}</div>
    </article>
  );
}

export interface LandingNotebookLineProps extends React.ComponentProps<"div"> {
  /** What became of the paragraph, written in the margin. */
  note?: React.ReactNode;
  /** An icon or an avatar before it. */
  noteIcon?: React.ReactNode;
  /** The order it arrives in. */
  index?: number;
}

/** A paragraph and its margin. Wrap in `<mark>` the words the note is about. */
export function LandingNotebookLine({
  note,
  noteIcon,
  index = 0,
  className,
  children,
  ...props
}: LandingNotebookLineProps) {
  return (
    <div
      data-slot="landing-notebook-line"
      className={cn(
        "group/line grid gap-x-10 pb-7 text-[15px] leading-7 @3xl/landing:grid-cols-[minmax(0,1fr)_17rem]",
        "[&_mark]:rounded-xs [&_mark]:bg-primary/10 [&_mark]:px-0.5 [&_mark]:text-foreground [&_mark]:transition-colors [&_mark]:duration-fast hover:[&_mark]:bg-primary/25",
        className,
      )}
      {...props}
    >
      <p className="max-w-[62ch] text-pretty">{children}</p>
      {note ? (
        <p
          className="flex animate-enter items-start gap-2 text-[13px] text-muted-foreground transition-colors duration-fast group-hover/line:text-foreground [&_svg]:mt-1.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-primary"
          style={{ animationDelay: `${250 + index * 90}ms` }}
        >
          {noteIcon}
          <span className="min-w-0">{note}</span>
        </p>
      ) : null}
    </div>
  );
}

export interface LandingBackdropProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** A wide picture whose sky is pale: it fades into the page. `SCENES.valley`, or your own. */
  src: string;
  /** The same place at night, for a dark page. Without it, `src` is dimmed. */
  darkSrc?: string;
  /** Empty when it is only scenery. */
  alt?: string;
  tone?: PictureProps["tone"];
}

/**
 * The landscape behind the stage. Its horizon sits just above the product, whatever the width: the box
 * starts a third of its height higher, where the sky is still the page.
 */
export function LandingBackdrop({ src, darkSrc, alt = "", tone, className, ...props }: LandingBackdropProps) {
  return (
    <div
      data-slot="landing-backdrop"
      className={cn(
        "pointer-events-none absolute inset-x-0 top-[calc(var(--scene)*-0.34)] -z-1 h-(--scene) animate-enter [--scene:max(62.5cqi,42rem)]",
        "[mask-image:linear-gradient(transparent_24%,#000_48%,#000_78%,transparent)] @3xl/landing:bottom-0 @3xl/landing:h-auto @3xl/landing:[mask-image:linear-gradient(transparent_24%,#000_46%)]",
        className,
      )}
      {...props}
    >
      {[src, darkSrc].map((picture, night) =>
        picture ? (
          <Picture
            key={picture}
            src={picture}
            alt={alt}
            tone={tone}
            radius="none"
            // The marks stand on the page itself, not on a card's paper.
            className={cn(
              "size-full after:hidden [&_[data-slot=picture-marks]]:[--picture-paper:transparent]",
              night ? "hidden dark:block" : darkSrc && "dark:hidden",
            )}
            imageClassName={cn("h-full", !darkSrc && "dark:brightness-[.72]")}
          />
        ) : null,
      )}
    </div>
  );
}

export interface LandingHeroProps extends Omit<React.ComponentProps<"section">, "title"> {
  brand?: LandingBrand;
  /** The links of the bar; `[]` keeps the logo and the button. */
  links?: LandingAction[];
  signIn?: LandingAction | null;
  /** One line of news under the description, as a link. */
  announcement?: LandingAction | null;
  title: React.ReactNode;
  description?: React.ReactNode;
  primaryAction: LandingAction;
  secondaryAction?: LandingAction | null;
  /** The small print under the buttons. */
  footnote?: React.ReactNode;
  /** What stands behind the stage, from one edge of the page to the other: a `LandingBackdrop`. */
  backdrop?: React.ReactNode;
  /** The stage under the headline. */
  children?: React.ReactNode;
}

export function LandingHero({
  brand,
  links,
  signIn,
  announcement,
  title,
  description,
  primaryAction,
  secondaryAction,
  footnote,
  backdrop,
  className,
  children,
  ...props
}: LandingHeroProps) {
  return (
    <section
      data-slot="landing-hero"
      data-render-role="hero"
      className={cn("@container/landing isolate w-full overflow-hidden text-foreground", className)}
      {...props}
    >
      <div className="relative z-1 mx-auto w-full max-w-6xl px-4 @3xl/landing:px-8">
        <LandingNav brand={brand} links={links} signIn={signIn} action={primaryAction} />

        <div className="flex flex-col gap-6 pt-12 pb-12 @3xl/landing:gap-9 @3xl/landing:pt-20 @3xl/landing:pb-14">
          <h1 className="type-display text-[clamp(2.5rem,7.9cqi,6rem)] leading-[1] font-heading text-balance">
            {title}
          </h1>
          <div className="grid gap-6 @3xl/landing:grid-cols-[minmax(0,1fr)_auto] @3xl/landing:items-end @3xl/landing:gap-12">
            <div className="flex flex-col items-start gap-3">
              <p className="max-w-[46ch] text-base text-pretty text-muted-foreground @3xl/landing:text-lg">
                {description}
              </p>
              {announcement ? (
                <a
                  href={announcement.href}
                  onClick={announcement.onClick}
                  className="group/news -mb-2 flex w-fit items-center gap-1.5 rounded-md py-2 text-sm font-medium text-foreground underline-offset-4 outline-none transition-colors duration-fast hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {announcement.label}
                  <ArrowRight className="size-3.5 transition-transform duration-fast group-hover/news:translate-x-0.5 motion-reduced:transform-none" />
                </a>
              ) : null}
            </div>
            <div className="flex flex-col items-start gap-3">
              <div className="flex flex-wrap gap-2">
                <ActionButton action={{ icon: <ArrowRight />, ...primaryAction }} size="xl" />
                {secondaryAction ? <ActionButton action={secondaryAction} variant="outline" size="xl" /> : null}
              </div>
              {footnote ? <p className="text-xs text-muted-foreground">{footnote}</p> : null}
            </div>
          </div>
        </div>
      </div>
      {children || backdrop ? (
        <div
          data-slot="landing-hero-stage"
          className={cn(
            "relative isolate",
            backdrop
              ? "min-h-[32cqi] pt-28 pb-20 @3xl/landing:pt-[11cqi] @3xl/landing:pb-24"
              : "pb-10 @3xl/landing:pb-16",
          )}
        >
          {backdrop}
          <div className="mx-auto w-full max-w-6xl px-4 @3xl/landing:px-8">{children}</div>
        </div>
      ) : null}
    </section>
  );
}
