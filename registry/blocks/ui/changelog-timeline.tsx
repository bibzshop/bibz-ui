"use client";

/**
 * ChangelogTimeline — a versioned product release timeline inspired by Hairline UI:
 * sticky version scrubber/index on the side, category filter pills (`All`, `Added`,
 * `Improved`, `Fixed`, `Breaking`), date and version badges, rich release highlights,
 * expandable technical/migration notes, and smooth transitions driven by `motion/react`
 * + `useMotionPreset()`.
 *
 *   <ChangelogTimeline />
 *
 * Props: `releases`, `title`, `description`, `defaultCategory`, `searchable`,
 * `showScrubber`, `className`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import { SearchInput } from "@/registry/base/ui/search-input";
import { Separator } from "@/registry/base/ui/separator";
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  Code,
  GitCommitHorizontal,
  Hash,
  RotateCcw,
  Sparkles,
  Tag,
  Wrench,
  Zap,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

// ── Types ────────────────────────────────────────────────────────────────────

export type ChangelogCategory = "added" | "improved" | "fixed" | "breaking";
export type ChangelogFilter = "all" | ChangelogCategory;

export interface ChangelogChange {
  readonly id: string;
  readonly category: ChangelogCategory;
  readonly title: string;
  readonly detail?: string;
  readonly ref?: string;
}

export interface ChangelogRelease {
  readonly id: string;
  readonly version: string;
  readonly date: string;
  readonly title: string;
  readonly summary: string;
  readonly latest?: boolean;
  readonly author?: string;
  readonly highlight?: {
    readonly label: string;
    readonly metric: string;
    readonly caption: string;
  };
  readonly changes: readonly ChangelogChange[];
  readonly technicalNotes?: readonly string[];
}

export interface ChangelogTimelineProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Ordered list of versioned releases (newest first). */
  readonly releases?: readonly ChangelogRelease[];
  readonly title?: React.ReactNode;
  readonly description?: React.ReactNode;
  /** Initial category filter. Default `"all"`. */
  readonly defaultCategory?: ChangelogFilter;
  /** Show inline search input. Default `true`. */
  readonly searchable?: boolean;
  /** Show the sticky side version scrubber on wide viewports. Default `true`. */
  readonly showScrubber?: boolean;
}

// ── Styling & Metadata ───────────────────────────────────────────────────────

const CATEGORY_META: Record<
  ChangelogCategory,
  {
    readonly label: string;
    readonly badgeClass: string;
    readonly dotClass: string;
    readonly icon: React.ComponentType<{ className?: string }>;
  }
> = {
  added: {
    label: "Added",
    badgeClass: "border-success/25 bg-success/10 text-success",
    dotClass: "bg-success",
    icon: Sparkles,
  },
  improved: {
    label: "Improved",
    badgeClass: "border-info/25 bg-info/10 text-info",
    dotClass: "bg-info",
    icon: Zap,
  },
  fixed: {
    label: "Fixed",
    badgeClass: "border-warning/30 bg-warning/12 text-warning-ink dark:text-warning",
    dotClass: "bg-warning",
    icon: Wrench,
  },
  breaking: {
    label: "Breaking",
    badgeClass: "border-destructive/30 bg-destructive/10 text-destructive",
    dotClass: "bg-destructive",
    icon: AlertTriangle,
  },
};

const FILTER_ORDER: readonly { readonly id: ChangelogFilter; readonly label: string }[] = [
  { id: "all", label: "All" },
  { id: "added", label: "Added" },
  { id: "improved", label: "Improved" },
  { id: "fixed", label: "Fixed" },
  { id: "breaking", label: "Breaking" },
];

// ── Fixtures ─────────────────────────────────────────────────────────────────

const DEFAULT_RELEASES: readonly ChangelogRelease[] = [
  {
    id: "v7-4-0",
    version: "v7.4.0",
    date: "Dec 8, 2026",
    title: "Agentic Message Scroller, Voice Pill & Dot-Matrix Charts",
    summary:
      "Introduces turnkey agentic conversation primitives alongside pattern-aware Recharts modes and hairline telemetry monitors.",
    latest: true,
    author: "Core UI Team",
    highlight: {
      label: "Scroll jitter",
      metric: "0 px",
      caption: "Preserved viewport offset when prepending older conversation history.",
    },
    changes: [
      {
        id: "c1",
        category: "added",
        title: "MessageScroller with turn anchoring and hairline jump rail",
        detail: "Pins new user turns near the top while streaming and provides hover previews on the side rail.",
        ref: "#1482",
      },
      {
        id: "c2",
        category: "added",
        title: "ChartContainer mode switch (default, dot, dither)",
        detail: "Adds ChartPatternDefs, DotBarShape and DotArea with zero custom CSS per skin.",
        ref: "#1479",
      },
      {
        id: "c3",
        category: "improved",
        title: "Reduced initial hydration work in useMotionPreset()",
        detail: "Snapshots CSS motion roles lazily on subscribe and deduplicates style observers.",
        ref: "#1474",
      },
      {
        id: "c4",
        category: "fixed",
        title: "Prevented focus ring clipping inside scrollable CommandList groups",
        ref: "#1468",
      },
    ],
    technicalNotes: [
      "ChartPatternDefs injects SVG <pattern> nodes scoped by series key; ensure ChartContainer wraps the Recharts chart.",
      "VoicePill defaults to mode='live' and falls back cleanly to synthetic levels in SSR or headless test environments.",
      "No peer dependency bumps; compatible with React 19.3+ and Recharts 3.11.",
    ],
  },
  {
    id: "v7-3-0",
    version: "v7.3.0",
    date: "Nov 21, 2026",
    title: "EffectSurface Unification & Optical Dither Veil",
    summary:
      "Unifies every procedural texture engine under one composable EffectSurface wrapper and adds privacy-preserving optical redaction.",
    author: "FX & Motion",
    highlight: {
      label: "Bundle footprint",
      metric: "-28%",
      caption: "Shared Bayer matrix and WebGL2 fallback utilities across all FX surfaces.",
    },
    changes: [
      {
        id: "c5",
        category: "added",
        title: "EffectSurface composable wrapper for dither, grainient, afterglow and liquid-glass",
        detail: "Apply any theme-aware backdrop in a single JSX wrapper while keeping foreground slots interactive.",
        ref: "#1421",
      },
      {
        id: "c6",
        category: "added",
        title: "DitherVeil optical privacy shield with click-or-hold reveal",
        detail: "Supports copy-while-veiled and configurable auto-lock timers for API tokens.",
        ref: "#1418",
      },
      {
        id: "c7",
        category: "improved",
        title: "Smoothed Grainient domain warp cadence on 120 Hz displays",
        ref: "#1410",
      },
      {
        id: "c8",
        category: "fixed",
        title: "Cleared stale Canvas 2D backing store after devicePixelRatio resize",
        ref: "#1404",
      },
    ],
    technicalNotes: [
      "All FX surfaces honor prefers-reduced-motion and data-motion='reduced' automatically.",
      "DitherVeil uses an 8x8 ordered Bayer threshold matrix with pure CSS token colors.",
    ],
  },
  {
    id: "v7-2-0",
    version: "v7.2.0",
    date: "Oct 30, 2026",
    title: "Strict Token Contract & Guarded Approval Cards",
    summary:
      "Hardens destructive agent actions with armed pointer gestures and migrates every remaining surface to semantic Bibz roles.",
    author: "Design Systems",
    changes: [
      {
        id: "c9",
        category: "breaking",
        title: "Removed legacy hardcoded zinc/slate utility fallbacks from overlay primitives",
        detail:
          "Use semantic roles (`bg-surface-floating`, `border-line`, `text-muted-foreground`) across custom skins.",
        ref: "#1355",
      },
      {
        id: "c10",
        category: "added",
        title: "PermissionApproval, PlanApproval and QuestionApproval cards",
        detail: "Includes configurable armDelayMs, trusted-event checks, and hidden Unicode character reveal.",
        ref: "#1349",
      },
      {
        id: "c11",
        category: "improved",
        title: "Elevated WCAG AA contrast on dark tonal and glass skins",
        ref: "#1342",
      },
      {
        id: "c12",
        category: "fixed",
        title: "Resolved double-trigger on Radix Select inside Dialog portals",
        ref: "#1336",
      },
    ],
    technicalNotes: [
      "Migration: replace any custom `--surface-card` overrides with `--card` and `--surface-raised`.",
      "Run `pnpm style:check` after upgrading custom skins to verify contract compliance.",
    ],
  },
];

// ── Component ────────────────────────────────────────────────────────────────

export function ChangelogTimeline({
  releases = DEFAULT_RELEASES,
  title = "Changelog",
  description = "New primitives, performance improvements, and breaking changes shipped across the platform.",
  defaultCategory = "all",
  searchable = true,
  showScrubber = true,
  effect = "inherit",
  className,
  ...props
}: ChangelogTimelineProps) {
  const m = useMotionPreset();
  const [category, setCategory] = React.useState<ChangelogFilter>(defaultCategory);
  const [query, setQuery] = React.useState("");
  const [activeReleaseId, setActiveReleaseId] = React.useState<string>(() => releases[0]?.id ?? "");

  const releaseRefs = React.useRef<Record<string, HTMLElement | null>>({});

  // Total counts per category across all releases
  const categoryCounts = React.useMemo(() => {
    const counts: Record<ChangelogFilter, number> = {
      all: 0,
      added: 0,
      improved: 0,
      fixed: 0,
      breaking: 0,
    };
    for (const rel of releases) {
      for (const ch of rel.changes) {
        counts.all += 1;
        counts[ch.category] += 1;
      }
    }
    return counts;
  }, [releases]);

  const filteredReleases = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return releases
      .map((release) => {
        const matchedChanges = release.changes.filter((change) => {
          if (category !== "all" && change.category !== category) return false;
          if (!q) return true;
          return (
            change.title.toLowerCase().includes(q) ||
            (change.detail?.toLowerCase().includes(q) ?? false) ||
            release.version.toLowerCase().includes(q) ||
            release.title.toLowerCase().includes(q)
          );
        });
        return { ...release, changes: matchedChanges };
      })
      .filter((release) => release.changes.length > 0);
  }, [releases, category, query]);

  const jumpToRelease = (id: string) => {
    setActiveReleaseId(id);
    const el = releaseRefs.current[id];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: m.reduced ? "auto" : "smooth", block: "start" });
    }
  };

  return (
    <section
      data-slot="changelog-timeline"
      {...effectProps(effect)}
      className={cn(
        "@container/changelog mx-auto flex w-full max-w-5xl flex-col gap-6",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {/* ── Header & Filters ──────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 border-b border-line pb-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
              <Tag className="size-3.5" />
              Release notes
            </div>
            <h2 className="type-display m-0 text-2xl font-semibold tracking-tight text-foreground">{title}</h2>
            {description && <p className="m-0 max-w-2xl text-sm text-muted-foreground">{description}</p>}
          </div>

          {searchable && (
            <SearchInput
              aria-label="Search changelog"
              placeholder="Search versions or changes…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full sm:w-64"
            />
          )}
        </div>

        {/* Category Filter Pills */}
        <div role="group" aria-label="Filter by change category" className="flex flex-wrap items-center gap-1.5">
          {FILTER_ORDER.map((item) => {
            const active = category === item.id;
            const count = categoryCounts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(item.id)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-pill border px-2.5 text-xs font-medium transition-colors duration-fast ease-standard outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-foreground/20 bg-foreground text-background"
                    : "border-line bg-surface-raised text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {item.id !== "all" && (
                  <span
                    aria-hidden
                    className={cn("size-1.5 rounded-full", active ? "bg-background" : CATEGORY_META[item.id].dotClass)}
                  />
                )}
                <span>{item.label}</span>
                <span
                  className={cn(
                    "font-mono text-[10px] tabular-nums",
                    active ? "text-background/75" : "text-muted-foreground",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Main Timeline + Sticky Scrubber ────────────────────────────── */}
      <div className={cn("grid gap-8", showScrubber && "@3xl/changelog:grid-cols-[11rem_minmax(0,1fr)]")}>
        {/* Sticky Version Scrubber */}
        {showScrubber && (
          <nav aria-label="Release versions" data-slot="changelog-scrubber" className="hidden @3xl/changelog:block">
            <div className="sticky top-6 flex flex-col gap-1 border-l border-line pl-3">
              <span className="mb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Versions
              </span>
              {filteredReleases.map((rel) => {
                const isActive = rel.id === activeReleaseId;
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => jumpToRelease(rel.id)}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "group relative flex flex-col items-start gap-0.5 rounded-(--nav-radius) px-2.5 py-1.5 text-left transition-colors duration-fast outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "bg-accent text-foreground"
                        : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-2.5 -left-[15px] size-1.5 rounded-full transition-colors",
                        isActive ? "bg-primary ring-4 ring-primary/15" : "bg-line-strong group-hover:bg-foreground",
                      )}
                    />
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold">
                      {rel.version}
                      {rel.latest && (
                        <>
                          <span aria-hidden className="size-1.5 rounded-full bg-success" />
                          <span className="sr-only">Latest release</span>
                        </>
                      )}
                    </span>
                    <span className="text-[11px] text-muted-foreground">{rel.date}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        {/* Releases Stream */}
        <div className="relative min-w-0">
          {filteredReleases.length === 0 ? (
            <Empty className="border border-line bg-surface-raised/50 surface-raised">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Hash />
                </EmptyMedia>
                <EmptyTitle>No release notes match</EmptyTitle>
                <EmptyDescription>
                  No entries matched your current filter or search term. Reset filters to view all releases.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCategory("all");
                    setQuery("");
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  Show all releases
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <div className="relative flex flex-col gap-8 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-line">
              <AnimatePresence initial={false} mode="popLayout">
                {filteredReleases.map((release, index) => (
                  <motion.article
                    key={release.id}
                    ref={(el) => {
                      releaseRefs.current[release.id] = el;
                    }}
                    layout={!m.reduced}
                    initial={m.reduced ? false : { opacity: 0, y: m.distance }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={m.reduced ? undefined : { opacity: 0, y: -m.distance * 0.5 }}
                    transition={{ ...m.transition.enter, delay: m.reduced ? 0 : Math.min(index * 0.04, 0.16) }}
                    onMouseEnter={() => setActiveReleaseId(release.id)}
                    data-slot="changelog-release"
                    className="relative pl-7"
                  >
                    {/* Hairline Rail Node */}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-1.5 left-0 flex size-[15px] items-center justify-center rounded-full border bg-background",
                        release.latest ? "border-primary" : "border-line-strong",
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          release.latest ? "bg-primary" : "bg-muted-foreground/60",
                        )}
                      />
                    </span>

                    {/* Release Card */}
                    <div className="flex flex-col gap-4 rounded-(--card-radius) border border-line bg-card p-5 shadow-(--card-shadow) surface-card">
                      {/* Version & Date Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={release.latest ? "default" : "secondary"} className="font-mono text-xs">
                            {release.version}
                          </Badge>
                          {release.latest && (
                            <Badge variant="outline" className="border-success/30 text-success text-[11px]">
                              Latest
                            </Badge>
                          )}
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="size-3" />
                            {release.date}
                          </span>
                        </div>
                        {release.author && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <GitCommitHorizontal className="size-3.5" />
                            {release.author}
                          </span>
                        )}
                      </div>

                      {/* Title & Summary */}
                      <div className="space-y-1.5">
                        <h3 className="type-display m-0 text-lg font-semibold tracking-tight text-foreground">
                          {release.title}
                        </h3>
                        <p className="m-0 text-sm leading-relaxed text-muted-foreground">{release.summary}</p>
                      </div>

                      {/* Optional Highlight Callout */}
                      {release.highlight && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-(--radius) border border-line bg-surface-sunken surface-sunken px-3.5 py-2.5">
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-mono text-lg font-semibold text-foreground tabular-nums">
                              {release.highlight.metric}
                            </span>
                            <span className="text-xs font-medium text-foreground">{release.highlight.label}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">{release.highlight.caption}</span>
                        </div>
                      )}

                      {/* Itemized Changes */}
                      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                        {release.changes.map((change) => {
                          const meta = CATEGORY_META[change.category];
                          const Icon = meta.icon;
                          return (
                            <li
                              key={change.id}
                              className="flex items-start gap-2.5 rounded-(--radius) border border-transparent px-1 py-0.5 text-sm"
                            >
                              <Badge
                                variant="outline"
                                className={cn("mt-0.5 shrink-0 gap-1 text-[10px] uppercase", meta.badgeClass)}
                              >
                                <Icon className="size-2.5" />
                                {meta.label}
                              </Badge>
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-baseline gap-x-2">
                                  <span className="font-medium text-foreground">{change.title}</span>
                                  {change.ref && (
                                    <span className="font-mono text-[11px] text-muted-foreground">{change.ref}</span>
                                  )}
                                </div>
                                {change.detail && (
                                  <p className="m-0 text-xs leading-relaxed text-muted-foreground">{change.detail}</p>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>

                      {/* Expandable Technical Notes */}
                      {release.technicalNotes && release.technicalNotes.length > 0 && (
                        <>
                          <Separator />
                          <Collapsible className="group/notes">
                            <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 rounded-xs py-0.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                              <span className="inline-flex items-center gap-1.5">
                                <Code className="size-3.5" />
                                Technical &amp; migration notes ({release.technicalNotes.length})
                              </span>
                              <ChevronDown className="size-3.5 transition-transform duration-fast group-data-[state=open]/notes:rotate-180" />
                            </CollapsibleTrigger>
                            <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
                              <ul className="m-0 mt-2.5 flex list-disc flex-col gap-1.5 rounded-(--radius) border border-line bg-surface-sunken surface-sunken py-2.5 pr-3 pl-7 font-mono text-xs leading-relaxed text-muted-foreground">
                                {release.technicalNotes.map((note, idx) => (
                                  <li key={idx}>{note}</li>
                                ))}
                              </ul>
                            </CollapsibleContent>
                          </Collapsible>
                        </>
                      )}
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
