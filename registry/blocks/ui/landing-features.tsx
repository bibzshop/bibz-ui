"use client";

/**
 * Landing features — a tour, not a grid of cards: the claims are a list of large lines, one is open,
 * and its proof (a live piece of the product) stands beside it. In a narrow page the proof opens under
 * its line. Below, a ledger of the smaller facts.
 *
 *   <LandingFeatures title="…" features={[{ id: "ask", title: "Ask the notebook", description: "…", stage: <Answer /> }]}
 *     facts={[{ term: "Works offline", detail: "Edits merge when you are back." }]} />
 *
 * Props: `title`, `description`, `features` (`{ id, title, description, stage }[]`), `value` /
 * `defaultValue` / `onValueChange` (the open one), `facts` (`{ term, detail }[]`).
 * Parts: LandingFeatures, LandingFeature, LandingFacts. Up and down arrows move between the lines.
 * Stacks with `landing-hero`, `pricing` and `landing-footer`.
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { cn } from "@/registry/core/lib/utils";

export interface LandingFeatureItem {
  id: string;
  title: React.ReactNode;
  description: React.ReactNode;
  /** The proof: a live piece of interface, a picture, a clip. */
  stage: React.ReactNode;
}
export interface LandingFact {
  term: React.ReactNode;
  detail: React.ReactNode;
}

export interface LandingFeatureProps extends Omit<React.ComponentProps<"div">, "title" | "onSelect"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  stage: React.ReactNode;
  open: boolean;
  onSelect: () => void;
}

/** One line of the tour and its stage: two cells of the same grid. */
export function LandingFeature({
  title,
  description,
  stage,
  open,
  onSelect,
  className,
  ...props
}: LandingFeatureProps) {
  const id = React.useId();
  return (
    <div data-slot="landing-feature" data-state={open ? "open" : "closed"} className="contents">
      <div
        className={cn(
          // The bar in the margin grows from the middle of the line it marks.
          "relative border-t border-line before:absolute before:inset-y-5 before:-start-5 before:hidden before:w-(--underline-size) before:origin-center before:rounded-(--underline-radius) before:bg-(--underline-fill) before:transition-[scale] before:duration-base before:ease-enter motion-reduced:before:transition-none @4xl/landing:col-start-1 @4xl/landing:before:block",
          open ? "before:scale-y-100" : "before:scale-y-0",
          className,
        )}
        {...props}
      >
        <h3>
          <button
            type="button"
            id={`${id}-title`}
            data-landing-feature
            aria-expanded={open}
            aria-controls={`${id}-stage`}
            onClick={onSelect}
            className={cn(
              "type-display w-full cursor-pointer rounded-md py-5 text-left text-xl leading-snug font-heading text-balance outline-none transition-colors duration-base focus-visible:ring-2 focus-visible:ring-ring @3xl/landing:text-[2rem] @3xl/landing:leading-[1.15]",
              open ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {title}
          </button>
        </h3>
        <div
          inert={!open}
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-base ease-enter motion-reduced:transition-none",
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <p className="min-h-0 overflow-hidden text-pretty text-muted-foreground @3xl/landing:text-lg">
            <span className="block max-w-[42ch] pb-7">{description}</span>
          </p>
        </div>
      </div>
      <section
        id={`${id}-stage`}
        aria-labelledby={`${id}-title`}
        hidden={!open}
        data-slot="landing-feature-stage"
        className={cn(
          "relative isolate mb-6 min-w-0 items-center justify-center overflow-hidden rounded-(--card-radius) border border-line bg-surface-sunken p-4 surface-sunken not-[[hidden]]:flex @3xl/landing:p-10 @4xl/landing:col-start-2 @4xl/landing:row-[1/-1] @4xl/landing:mb-0 @4xl/landing:min-h-[34rem]",
          // On a drawn page the marks rise from the floor of the stage, behind the proof.
          "before:pointer-events-none before:absolute before:inset-x-0 before:bottom-0 before:-z-1 before:hidden before:h-[7.5rem] before:bg-foreground before:opacity-45 before:[mask:var(--render-rise)_left_bottom/auto_repeat-x] [[data-render]:not([data-render=plain])_&]:before:block",
        )}
      >
        <div className="w-full max-w-lg animate-enter">{stage}</div>
      </section>
    </div>
  );
}

/** The facts that need no picture, as a ledger. */
export function LandingFacts({ facts, className, ...props }: React.ComponentProps<"dl"> & { facts: LandingFact[] }) {
  return (
    <dl
      data-slot="landing-facts"
      className={cn("grid gap-x-10 border-b border-line @2xl/landing:grid-cols-2 @5xl/landing:grid-cols-3", className)}
      {...props}
    >
      {facts.map((fact, i) => (
        <div key={i} className="border-t border-line py-4 text-sm">
          <dt className="font-medium">{fact.term}</dt>
          <dd className="mt-0.5 text-pretty text-muted-foreground">{fact.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface LandingFeaturesProps extends Omit<React.ComponentProps<"section">, "title" | "defaultValue"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  features: LandingFeatureItem[];
  /** The open feature; the first one by default. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  facts?: LandingFact[];
}

export function LandingFeatures({
  title,
  description,
  features,
  value,
  defaultValue,
  onValueChange,
  facts = [],
  className,
  ...props
}: LandingFeaturesProps) {
  const [open, setOpen] = useControllableState({
    value,
    defaultValue: defaultValue ?? features[0]?.id ?? "",
    onChange: onValueChange,
  });
  const move = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-landing-feature]")];
    const at = buttons.indexOf(event.target as HTMLButtonElement);
    if (!step || at < 0) return;
    event.preventDefault();
    buttons[(at + step + buttons.length) % buttons.length]?.focus();
  };
  return (
    <section
      data-slot="landing-features"
      className={cn("@container/landing w-full text-foreground", className)}
      {...props}
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-16 @3xl/landing:px-8 @3xl/landing:py-24">
        <header className="mb-10 grid gap-5 @3xl/landing:mb-16">
          <h2 className="type-display max-w-[18ch] text-[clamp(2.125rem,6cqi,4.5rem)] leading-[1.04] font-heading text-balance">
            {title}
          </h2>
          {description ? (
            <p className="max-w-[46ch] text-pretty text-muted-foreground @3xl/landing:text-lg">{description}</p>
          ) : null}
        </header>
        <div
          onKeyDown={move}
          className="grid border-b border-line @4xl/landing:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @4xl/landing:grid-rows-[repeat(var(--features),auto)_1fr] @4xl/landing:gap-x-16 @4xl/landing:border-b-0"
          style={{ "--features": features.length } as React.CSSProperties}
        >
          {features.map((feature) => (
            <LandingFeature
              key={feature.id}
              title={feature.title}
              description={feature.description}
              stage={feature.stage}
              open={feature.id === open}
              onSelect={() => setOpen(feature.id)}
            />
          ))}
        </div>
        {facts.length ? <LandingFacts facts={facts} className="mt-16 @3xl/landing:mt-24" /> : null}
      </div>
    </section>
  );
}
