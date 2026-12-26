"use client";

/**
 * ChangelogTimeline — what changed, release after release, as a page to read: the version and its
 * date stay beside the text while you scroll, changes are grouped by kind, and each one opens on its
 * detail. A row of filters and a search narrow the list.
 *
 *   <ChangelogTimeline releases={releases} />
 *
 * Props: `releases` (newest first; an ISO `date` is written in `locale`), `title`, `description`,
 * `defaultCategory`, `searchable`, `loading`, `locale`, `labels` (the block's own words). A release takes `media` (a picture, a small
 * demo), `changes` and `technicalNotes` (folded under "Upgrade notes").
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/base/ui/empty";
import { SearchInput } from "@/registry/base/ui/search-input";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { ChevronDown } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type ChangelogCategory = "added" | "improved" | "fixed" | "breaking";
export type ChangelogFilter = "all" | ChangelogCategory;

export interface ChangelogChange {
  readonly id: string;
  readonly category: ChangelogCategory;
  readonly title: string;
  /** Opened by a click on the change. */
  readonly detail?: string;
  /** A pull request or a ticket, shown with the detail. */
  readonly ref?: string;
}

export interface ChangelogRelease {
  readonly id: string;
  readonly version: string;
  /** An ISO date, written in `locale`; any other text is shown as it is. */
  readonly date: string;
  readonly title: string;
  readonly summary?: string;
  readonly latest?: boolean;
  /** A picture or a small demo under the summary. */
  readonly media?: React.ReactNode;
  readonly changes: readonly ChangelogChange[];
  /** What to do when upgrading, folded under the changes. */
  readonly technicalNotes?: readonly string[];
}

/** The words the block writes itself, to show it in another language. */
export interface ChangelogLabels extends Record<ChangelogCategory, string> {
  readonly latest: string;
  readonly kinds: string;
  readonly search: string;
  readonly searchLabel: string;
  readonly loading: string;
  readonly emptyTitle: string;
  readonly emptyDescription: string;
  readonly noMatchTitle: string;
  readonly noMatchDescription: string;
  readonly showAll: string;
  readonly technicalNotes: string;
}

const DEFAULT_LABELS: ChangelogLabels = {
  breaking: "Breaking",
  added: "New",
  improved: "Better",
  fixed: "Fixed",
  latest: "Latest",
  kinds: "Kind of change",
  search: "Search",
  searchLabel: "Search the releases",
  loading: "Loading the releases",
  emptyTitle: "Nothing released yet",
  emptyDescription: "The first release will show here.",
  noMatchTitle: "No change matches",
  noMatchDescription: "Try another word or another kind.",
  showAll: "Show everything",
  technicalNotes: "Upgrade notes",
};

export interface ChangelogTimelineProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Releases, newest first. */
  readonly releases?: readonly ChangelogRelease[];
  readonly title?: React.ReactNode;
  readonly description?: React.ReactNode;
  /** Filter chosen at the start. Default `"all"`. */
  readonly defaultCategory?: ChangelogFilter;
  /** Shows the search field. Default `true`. */
  readonly searchable?: boolean;
  readonly loading?: boolean;
  /** Language of the dates. Default `"en-US"`. */
  readonly locale?: string;
  /** Replaces the block's own words, one by one. Default: English. */
  readonly labels?: Partial<ChangelogLabels>;
}

/** Breaking changes come first: they are the ones that cost something. */
const CATEGORIES: readonly { readonly id: ChangelogCategory; readonly dot: string }[] = [
  { id: "breaking", dot: "bg-destructive" },
  { id: "added", dot: "bg-success" },
  { id: "improved", dot: "bg-info" },
  { id: "fixed", dot: "bg-muted-foreground" },
];

export const DEFAULT_RELEASES: readonly ChangelogRelease[] = [
  {
    id: "v7-4",
    version: "7.4",
    date: "2026-12-08",
    title: "Decisions, linked to the work",
    summary: "A decision written in a note now follows the tickets, pages and people it touches.",
    latest: true,
    changes: [
      {
        id: "c1",
        category: "added",
        title: "Link a decision to any ticket or page",
        detail: "Type @ in a note and pick the work it settles. The other side shows the decision and who took it.",
        ref: "#1482",
      },
      {
        id: "c2",
        category: "added",
        title: "Weekly digest of the decisions you missed",
        detail: "Sent on Monday at 9:00 in your time zone. Turn it off in Settings, Notifications.",
        ref: "#1479",
      },
      {
        id: "c3",
        category: "improved",
        title: "Search answers twice as fast in large spaces",
        detail: "Spaces with more than 50,000 notes went from 900 ms to 380 ms on a typical search.",
        ref: "#1474",
      },
      { id: "c4", category: "fixed", title: "The cursor no longer jumps when someone else edits the same line" },
    ],
  },
  {
    id: "v7-3",
    version: "7.3",
    date: "2026-11-21",
    title: "Meetings write their own first draft",
    summary: "Record or import a call, and start from a note with the topics, the decisions and the open questions.",
    changes: [
      {
        id: "c5",
        category: "added",
        title: "Import a recording or a transcript",
        detail: "Audio, video and text up to 2 GB. The recording is deleted after 30 days unless you keep it.",
        ref: "#1421",
      },
      {
        id: "c6",
        category: "added",
        title: "Hide a passage until it is clicked",
        detail: "For passwords, salaries and names. Readers see that something is hidden, and you see who opened it.",
        ref: "#1418",
      },
      { id: "c7", category: "fixed", title: "Tables keep their column widths when pasted from a spreadsheet" },
    ],
  },
  {
    id: "v7-2",
    version: "7.2",
    date: "2026-10-30",
    title: "One place for access",
    summary: "Who can read, write and share is now set once per space.",
    changes: [
      {
        id: "c8",
        category: "breaking",
        title: "Page permissions are read from the space",
        detail: "Exceptions set on a single page were kept and are listed in Settings, Access.",
        ref: "#1355",
      },
      {
        id: "c9",
        category: "improved",
        title: "Guests see only what they were invited to",
        detail: "Search, mentions and the sidebar now leave out everything else.",
        ref: "#1349",
      },
      { id: "c10", category: "fixed", title: "Sign-in links open in the desktop app again" },
    ],
    technicalNotes: [
      "The API field page.permissions is read-only. Write to space.permissions instead.",
      "Tokens made before June 2026 lose the share scope: create a new one from Settings, API keys.",
    ],
  },
];

function formatDate(date: string, locale: string): string {
  if (!/^\d{4}-\d{2}-\d{2}/.test(date)) return date;
  const parsed = new Date(date.length === 10 ? `${date}T00:00:00Z` : date);
  return Number.isNaN(parsed.getTime())
    ? date
    : new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(parsed);
}

/** Text with its `code` between backticks set as code. */
function withCode(text: string): React.ReactNode {
  if (!text.includes("`")) return text;
  return text.split(/`([^`]+)`/).map((part, i) =>
    i % 2 ? (
      <code key={i} className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em] text-foreground">
        {part}
      </code>
    ) : (
      part
    ),
  );
}

function Change({ change }: { change: ChangelogChange }) {
  if (!change.detail) return <li className="py-1.5 text-sm text-pretty">{withCode(change.title)}</li>;
  return (
    <li>
      <Collapsible>
        <CollapsibleTrigger className="group/change flex w-full cursor-pointer items-start justify-between gap-3 rounded-sm py-1.5 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="text-pretty">{withCode(change.title)}</span>
          <ChevronDown
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-subtle-foreground transition-transform duration-fast ease-standard group-hover/change:text-foreground group-data-[state=open]/change:rotate-180 motion-reduced:transition-none"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <p className="max-w-prose pe-7 pb-3 text-sm text-pretty text-muted-foreground">
            {change.detail}
            {change.ref ? <span className="ms-2 text-xs whitespace-nowrap tabular-nums">{change.ref}</span> : null}
          </p>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

function Release({
  release,
  locale,
  labels,
}: {
  release: ChangelogRelease;
  locale: string;
  labels: ChangelogLabels;
}) {
  const headingId = React.useId();
  return (
    <article
      aria-labelledby={headingId}
      data-slot="changelog-release"
      className="grid gap-x-10 gap-y-4 @3xl/changelog:grid-cols-[9rem_minmax(0,1fr)]"
    >
      <div>
        <div className="flex items-baseline gap-x-3 gap-y-1 @3xl/changelog:sticky @3xl/changelog:top-6 @3xl/changelog:flex-col">
          <span className="type-display flex items-center gap-2 text-2xl leading-tight font-heading tabular-nums">
            {release.version}
            {release.latest ? (
              <Badge variant="soft" size="sm">
                {labels.latest}
              </Badge>
            ) : null}
          </span>
          <time dateTime={release.date} className="text-xs text-muted-foreground tabular-nums">
            {formatDate(release.date, locale)}
          </time>
        </div>
      </div>
      <div className="min-w-0 space-y-6">
        <div className="space-y-2">
          <h3 id={headingId} className="type-display text-2xl leading-tight font-heading text-balance">
            {release.title}
          </h3>
          {release.summary ? (
            <p className="max-w-prose text-base text-pretty text-muted-foreground">{withCode(release.summary)}</p>
          ) : null}
        </div>
        {release.media}
        <div className="space-y-5">
          {CATEGORIES.map((category) => {
            const changes = release.changes.filter((change) => change.category === category.id);
            if (changes.length === 0) return null;
            return (
              <div
                key={category.id}
                className="grid gap-x-6 gap-y-1 @lg/changelog:grid-cols-[5.5rem_minmax(0,1fr)]"
                data-category={category.id}
              >
                <h4 className="flex items-center gap-2 self-start py-1.5 text-sm font-medium text-muted-foreground">
                  <span aria-hidden className={cn("size-1.5 rounded-pill", category.dot)} />
                  {labels[category.id]}
                </h4>
                <ul>
                  {changes.map((change) => (
                    <Change key={change.id} change={change} />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        {release.technicalNotes?.length ? (
          <Collapsible>
            <CollapsibleTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="group/notes">
                {labels.technicalNotes}
                <ChevronDown
                  aria-hidden
                  className="transition-transform duration-fast ease-standard group-data-[state=open]/notes:rotate-180 motion-reduced:transition-none"
                />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="max-w-prose list-disc space-y-2 ps-5 pt-4 text-sm text-pretty text-muted-foreground">
                {release.technicalNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        ) : null}
      </div>
    </article>
  );
}

export function ChangelogTimeline({
  releases = DEFAULT_RELEASES,
  title = "What’s new",
  description,
  defaultCategory = "all",
  searchable = true,
  loading = false,
  locale = "en-US",
  labels: ownLabels,
  effect = "inherit",
  className,
  ...props
}: ChangelogTimelineProps) {
  const m = useMotionPreset();
  const labels = { ...DEFAULT_LABELS, ...ownLabels };
  const [category, setCategory] = React.useState<ChangelogFilter>(defaultCategory);
  const [query, setQuery] = React.useState("");

  const shown = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return releases
      .map((release) => {
        const whole = `${release.version} ${release.title}`.toLowerCase().includes(needle);
        const changes = release.changes.filter(
          (change) =>
            (category === "all" || change.category === category) &&
            (whole || `${change.title} ${change.detail ?? ""}`.toLowerCase().includes(needle)),
        );
        return { ...release, changes };
      })
      .filter((release) => release.changes.length > 0);
  }, [releases, category, query]);
  const present = CATEGORIES.filter((item) =>
    releases.some((release) => release.changes.some((change) => change.category === item.id)),
  );

  return (
    <section
      data-slot="changelog-timeline"
      aria-busy={loading || undefined}
      {...effectProps(effect)}
      className={cn("@container/changelog mx-auto w-full max-w-4xl", effectClass(effect), className)}
      {...props}
    >
      <header className="space-y-5 pb-10">
        <div className="space-y-2">
          <h2 className="type-display text-4xl leading-tight font-heading text-balance">{title}</h2>
          {description ? <p className="max-w-prose text-pretty text-muted-foreground">{description}</p> : null}
        </div>
        <div className="flex flex-col gap-3 @lg/changelog:flex-row @lg/changelog:items-center @lg/changelog:justify-between">
          <div role="group" aria-label={labels.kinds} className="flex flex-wrap gap-1.5">
            {present.map((item) => (
              <ToggleChip
                key={item.id}
                size="md"
                pressed={category === item.id}
                onClick={() => setCategory(category === item.id ? "all" : item.id)}
              >
                {labels[item.id]}
              </ToggleChip>
            ))}
          </div>
          {searchable ? (
            <SearchInput
              aria-label={labels.searchLabel}
              placeholder={labels.search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="@lg/changelog:w-56"
            />
          ) : null}
        </div>
      </header>

      {loading ? (
        <div role="status" className="space-y-12">
          <span className="sr-only">{labels.loading}</span>
          {[0, 1].map((index) => (
            <div key={index} className="grid gap-x-10 gap-y-4 @3xl/changelog:grid-cols-[9rem_minmax(0,1fr)]">
              <Skeleton className="h-4 w-20" />
              <div className="space-y-3">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            </div>
          ))}
        </div>
      ) : shown.length === 0 ? (
        <Empty className="border-t border-line py-16">
          <EmptyHeader>
            <EmptyTitle>{releases.length === 0 ? labels.emptyTitle : labels.noMatchTitle}</EmptyTitle>
            <EmptyDescription>
              {releases.length === 0 ? labels.emptyDescription : labels.noMatchDescription}
            </EmptyDescription>
          </EmptyHeader>
          {releases.length > 0 ? (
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
                {labels.showAll}
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      ) : (
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((release) => (
            <motion.div
              key={release.id}
              layout={m.reduced ? false : "position"}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={m.transition.base}
              className="border-t border-line py-10"
            >
              <Release release={release} locale={locale} labels={labels} />
            </motion.div>
          ))}
        </AnimatePresence>
      )}
    </section>
  );
}
