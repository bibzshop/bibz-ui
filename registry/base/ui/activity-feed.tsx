/**
 * ActivityFeed — a vertical list of events on a rail: a dot, an icon or an avatar per event,
 * joined by a connector line, optionally grouped by day.
 * Props on ActivityFeed: `variant` (default | compact), and for the data-driven form `events`
 * (`{ id, title, time, body?, icon?, avatar?, tone? }[]`), `groupByDay`, `formatDay`, `formatTime`.
 * Parts: ActivityFeed, ActivityFeedGroup (`label`), ActivityFeedItem, ActivityFeedIndicator (`tone`;
 * a dot, or the icon or avatar it holds), ActivityFeedContent, ActivityFeedHeader, ActivityFeedTitle,
 * ActivityFeedTime, ActivityFeedBody.
 * (Not `timeline`: that name is the scroll animation of the motion family.)
 */

import type * as React from "react";
import { Slot } from "@/registry/core/lib/slot";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Tone = "default" | "primary" | "info" | "success" | "warning" | "danger";

export interface ActivityEvent {
  id: string;
  title: React.ReactNode;
  time: Date | string;
  body?: React.ReactNode;
  /** An icon on the rail instead of a dot. */
  icon?: React.ReactNode;
  /** An avatar on the rail instead of a dot (wins over `icon`). */
  avatar?: React.ReactNode;
  tone?: Tone;
}

export interface ActivityFeedProps extends React.ComponentProps<"ol"> {
  variant?: "default" | "compact";
  /** Render these events instead of children. */
  events?: readonly ActivityEvent[];
  /** With `events`: one group per calendar day, newest first as given. */
  groupByDay?: boolean;
  formatDay?: (day: Date) => string;
  formatTime?: (time: Date) => string;
  /** Locale of the default day and time formats. */
  locale?: string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function defaultFormatDay(day: Date, locale?: string) {
  const now = new Date();
  if (sameDay(day, now)) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(day, yesterday)) return "Yesterday";
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: day.getFullYear() === now.getFullYear() ? undefined : "numeric",
  }).format(day);
}

const defaultFormatTime = (time: Date, locale?: string) =>
  new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(time);

function ActivityFeed({
  className,
  variant = "default",
  events,
  groupByDay = false,
  formatDay,
  formatTime,
  locale,
  effect,
  children,
  ...props
}: ActivityFeedProps) {
  let content = children;
  if (events) {
    const item = (event: ActivityEvent, index: number) => {
      const time = new Date(event.time);
      return (
        <ActivityFeedItem
          key={event.id}
          className="animate-enter"
          style={{ "--stagger": index } as React.CSSProperties}
        >
          <ActivityFeedIndicator tone={event.tone}>{event.avatar ?? event.icon}</ActivityFeedIndicator>
          <ActivityFeedContent>
            <ActivityFeedHeader>
              <ActivityFeedTitle>{event.title}</ActivityFeedTitle>
              <ActivityFeedTime dateTime={time.toISOString()}>
                {formatTime ? formatTime(time) : defaultFormatTime(time, locale)}
              </ActivityFeedTime>
            </ActivityFeedHeader>
            {event.body ? <ActivityFeedBody>{event.body}</ActivityFeedBody> : null}
          </ActivityFeedContent>
        </ActivityFeedItem>
      );
    };
    if (groupByDay) {
      const groups: { key: string; day: Date; events: ActivityEvent[] }[] = [];
      for (const event of events) {
        const day = new Date(event.time);
        const last = groups.at(-1);
        if (last && sameDay(last.day, day)) last.events.push(event);
        else groups.push({ key: day.toDateString(), day, events: [event] });
      }
      let index = 0;
      content = groups.map((group) => (
        <ActivityFeedGroup
          key={group.key}
          label={formatDay ? formatDay(group.day) : defaultFormatDay(group.day, locale)}
        >
          {group.events.map((event) => item(event, index++))}
        </ActivityFeedGroup>
      ));
    } else {
      content = events.map(item);
    }
  }
  return (
    <ol
      data-slot="activity-feed"
      data-variant={variant}
      {...effectProps(effect)}
      className={cn(
        "group/feed flex flex-col text-sm [--rail:2rem] data-[variant=compact]:text-xs data-[variant=compact]:[--rail:1.25rem]",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {content}
    </ol>
  );
}

/** A labelled run of items, e.g. one day. */
function ActivityFeedGroup({
  className,
  label,
  children,
  ...props
}: React.ComponentProps<"li"> & { label: React.ReactNode }) {
  return (
    <li
      data-slot="activity-feed-group"
      className={cn("flex flex-col not-first:mt-7 group-data-[variant=compact]/feed:not-first:mt-4", className)}
      {...props}
    >
      <div
        data-slot="activity-feed-group-label"
        className="mb-3 flex items-center gap-3 text-xs font-medium text-muted-foreground after:h-px after:flex-1 after:bg-line-subtle group-data-[variant=compact]/feed:mb-2"
      >
        {label}
      </div>
      <ol className="flex flex-col">{children}</ol>
    </li>
  );
}

function ActivityFeedItem({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"li"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "li";
  return (
    <Comp
      data-slot="activity-feed-item"
      className={cn(
        "relative grid grid-cols-[var(--rail)_minmax(0,1fr)] gap-x-3 pb-6 last:pb-0 group-data-[variant=compact]/feed:gap-x-2 group-data-[variant=compact]/feed:pb-3",
        // The connector: from under this item's mark to above the next one, a small gap at each end.
        // `--mark` is the mark's height: the whole rail for an icon or avatar, less for a dot.
        "[--mark:var(--rail)] has-data-[indicator=dot]:[--mark:0.5rem]",
        "before:absolute before:top-[calc(var(--rail)/2+var(--mark)/2+0.25rem)] before:bottom-[calc(0.25rem-(var(--rail)-var(--mark))/2)] before:left-[calc(var(--rail)/2)] before:w-px before:-translate-x-1/2 before:rounded-full before:bg-line last:before:hidden",
        className,
      )}
      {...props}
    />
  );
}

const TONE: Record<Tone, { dot: string; badge: string }> = {
  default: { dot: "bg-muted-foreground/60", badge: "bg-surface-raised text-muted-foreground ring-line" },
  primary: { dot: "bg-primary", badge: "bg-primary text-primary-foreground ring-transparent" },
  info: { dot: "bg-info", badge: "bg-info/10 text-info ring-info/20" },
  success: { dot: "bg-success", badge: "bg-success/10 text-success ring-success/20" },
  warning: { dot: "bg-warning", badge: "bg-warning/15 text-warning ring-warning/25" },
  danger: { dot: "bg-destructive", badge: "bg-destructive/10 text-destructive ring-destructive/20" },
};

/** The mark on the rail: a dot when empty, else the icon or avatar it holds, in a circle. */
function ActivityFeedIndicator({
  className,
  tone = "default",
  children,
  ...props
}: React.ComponentProps<"span"> & { tone?: Tone }) {
  const empty = children === undefined || children === null || children === false;
  return (
    <span
      data-slot="activity-feed-indicator"
      data-tone={tone}
      data-indicator={empty ? "dot" : "badge"}
      aria-hidden
      className={cn("flex size-(--rail) items-center justify-center", className)}
      {...props}
    >
      {empty ? (
        <span className={cn("size-2 rounded-full", TONE[tone].dot)} />
      ) : (
        <span
          className={cn(
            "flex size-full items-center justify-center overflow-hidden rounded-full ring-1 ring-inset [&_svg:not([class*='size-'])]:size-4 group-data-[variant=compact]/feed:[&_svg:not([class*='size-'])]:size-3 *:data-[slot=avatar]:size-full",
            TONE[tone].badge,
          )}
        >
          {children}
        </span>
      )}
    </span>
  );
}

function ActivityFeedContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="activity-feed-content"
      className={cn(
        "flex min-w-0 flex-col gap-1 pt-[calc((var(--rail)-1.25rem)/2)] group-data-[variant=compact]/feed:gap-0.5 group-data-[variant=compact]/feed:pt-[calc((var(--rail)-1rem)/2)]",
        className,
      )}
      {...props}
    />
  );
}

function ActivityFeedHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="activity-feed-header"
      className={cn("flex min-w-0 items-baseline justify-between gap-x-3", className)}
      {...props}
    />
  );
}

function ActivityFeedTitle({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="activity-feed-title"
      className={cn("min-w-0 flex-1 text-pretty text-foreground [&_strong]:font-medium", className)}
      {...props}
    />
  );
}

function ActivityFeedTime({ className, ...props }: React.ComponentProps<"time">) {
  return (
    <time
      data-slot="activity-feed-time"
      className={cn("shrink-0 text-xs text-muted-foreground tabular-nums", className)}
      {...props}
    />
  );
}

function ActivityFeedBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="activity-feed-body"
      className={cn(
        "min-w-0 text-muted-foreground group-data-[variant=compact]/feed:line-clamp-1 [&:has([data-slot])]:mt-1",
        className,
      )}
      {...props}
    />
  );
}

export {
  ActivityFeed,
  ActivityFeedBody,
  ActivityFeedContent,
  ActivityFeedGroup,
  ActivityFeedHeader,
  ActivityFeedIndicator,
  ActivityFeedItem,
  ActivityFeedTime,
  ActivityFeedTitle,
};
