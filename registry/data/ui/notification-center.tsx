"use client";
/**
 * Notification center — a bell with the unread count that opens a panel (a
 * popover, or a sheet on small screens): All / Unread tabs, the list grouped by
 * day (or any key), read and unread rows, a menu per row (mark read or unread,
 * dismiss, your own actions), "Mark all as read" and an empty state.
 *
 * Presentational: it owns no fetching. Rows and callbacks come in; the tab and
 * the open state are controlled or not. The parts compose on their own:
 * `NotificationBell` (a trigger), `NotificationPanel` (the content, e.g. on a
 * page), `NotificationRow`.
 *
 *   <NotificationCenter notifications={items} onMarkRead={(ids) => api.read(ids)} onMarkAllRead={api.readAll} />
 */
import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/registry/base/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { Bell, BellOff, CheckCheck, MoreHorizontal } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/* ── data ──────────────────────────────────────────────────────────────── */

export type NotificationLevel = "info" | "success" | "warning" | "urgent";

export interface NotificationAction {
  label: string;
  onSelect: () => void;
  destructive?: boolean;
}

export interface Notification {
  id: string;
  title: string;
  body?: string;
  /** ISO datetime, timestamp or Date. */
  createdAt: string | number | Date;
  read: boolean;
  /** The unread dot's colour. Default "info". */
  level?: NotificationLevel;
  /** Who did it: shows their avatar. */
  actor?: { name: string; src?: string };
  /** Shown when there is no actor. */
  icon?: React.ReactNode;
  /** Extra entries for the row's menu. */
  actions?: NotificationAction[];
}

export interface NotificationLabels {
  title: string;
  trigger: (unread: number) => string;
  all: string;
  unread: string;
  markAllRead: string;
  markRead: string;
  markUnread: string;
  dismiss: string;
  more: string;
  empty: string;
  emptyUnread: string;
  emptyHint: string;
  today: string;
  yesterday: string;
}

export const NOTIFICATION_LABELS: NotificationLabels = {
  title: "Notifications",
  trigger: (n) => (n > 0 ? `Notifications, ${n} unread` : "Notifications"),
  all: "All",
  unread: "Unread",
  markAllRead: "Mark all as read",
  markRead: "Mark as read",
  markUnread: "Mark as unread",
  dismiss: "Dismiss",
  more: "More actions",
  empty: "No notifications",
  emptyUnread: "You're all caught up",
  emptyHint: "New activity will show up here.",
  today: "Today",
  yesterday: "Yesterday",
};

const LEVEL_DOT: Record<NotificationLevel, string> = {
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  urgent: "bg-destructive",
};

const toDate = (v: string | number | Date) => (v instanceof Date ? v : new Date(v));

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** "Today", "Yesterday", or a date like "Mon, Dec 7". */
export function dayLabel(d: Date, now: Date, labels: Pick<NotificationLabels, "today" | "yesterday">): string {
  if (dayKey(d) === dayKey(now)) return labels.today;
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (dayKey(d) === dayKey(y)) return labels.yesterday;
  return d.toLocaleDateString("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

/** "now", "5m", "3h", "2d", then a date. */
export function shortAgo(d: Date, now: Date): string {
  const s = Math.max(0, (now.getTime() - d.getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86_400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86_400) return `${Math.floor(s / 86_400)}d`;
  return d.toLocaleDateString("en", { month: "short", day: "numeric" });
}

export interface NotificationGroupData {
  key: string;
  label: string;
  items: Notification[];
}

/** Newest first, in groups by day, or by `groupBy(n)` (a label). `false`: one group. */
export function groupNotifications(
  items: readonly Notification[],
  groupBy: "day" | false | ((n: Notification) => string),
  now: Date,
  labels: Pick<NotificationLabels, "today" | "yesterday">,
): NotificationGroupData[] {
  const sorted = [...items].sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime());
  if (groupBy === false) return [{ key: "all", label: "", items: sorted }];
  const out: NotificationGroupData[] = [];
  const at = new Map<string, number>();
  for (const n of sorted) {
    const label = groupBy === "day" ? dayLabel(toDate(n.createdAt), now, labels) : groupBy(n);
    let i = at.get(label);
    if (i === undefined) {
      i = out.length;
      at.set(label, i);
      out.push({ key: label, label, items: [] });
    }
    out[i]!.items.push(n);
  }
  return out;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

/* ── bell ──────────────────────────────────────────────────────────────── */

export interface NotificationBellProps extends React.ComponentProps<typeof Button> {
  unread: number;
  /** Read aloud; default "Notifications, N unread". */
  label?: string;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

/** The trigger: a bell and a count badge (99+ past 99). */
function NotificationBell({ unread, label, effect = "inherit", className, ...props }: NotificationBellProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      data-slot="notification-bell"
      aria-label={label ?? NOTIFICATION_LABELS.trigger(unread)}
      {...effectProps(effect)}
      className={cn("relative", effectClass(effect), className)}
      {...props}
    >
      <Bell />
      {unread > 0 && (
        <span
          aria-hidden
          data-slot="notification-bell-count"
          className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-pill bg-destructive-fill px-1 text-2xs leading-none font-semibold text-destructive-foreground tabular-nums ring-2 ring-background"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Button>
  );
}

/* ── row ───────────────────────────────────────────────────────────────── */

export interface NotificationRowProps extends Omit<React.ComponentProps<"li">, "onSelect"> {
  notification: Notification;
  now?: Date;
  /** The row was clicked: open what it is about. Unread rows are marked read first. */
  onActivate?: (n: Notification) => void;
  onMarkRead?: (ids: string[]) => void;
  onMarkUnread?: (ids: string[]) => void;
  onDismiss?: (id: string) => void;
  /** Tighter vertical spacing for dense notification trays. Default `false`. */
  compact?: boolean;
  labels?: Partial<NotificationLabels>;
}

function NotificationRow({
  notification: n,
  now = new Date(),
  onActivate,
  onMarkRead,
  onMarkUnread,
  onDismiss,
  compact = false,
  labels,
  className,
  ...props
}: NotificationRowProps) {
  const t = { ...NOTIFICATION_LABELS, ...labels };
  const when = toDate(n.createdAt);
  const hasMenu = !!(onMarkRead || onMarkUnread || onDismiss || n.actions?.length);
  return (
    <li
      data-slot="notification-row"
      data-read={n.read || undefined}
      className={cn(
        "group/row relative flex items-start gap-3 transition-colors duration-fast ease-standard hover:bg-accent/50",
        compact ? "px-3 py-2" : "px-4 py-3",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        data-slot="notification-row-dot"
        className={cn("mt-2.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : LEVEL_DOT[n.level ?? "info"])}
      />
      {n.actor ? (
        <Avatar size="sm" className="mt-0.5">
          {n.actor.src && <AvatarImage src={n.actor.src} alt="" />}
          <AvatarFallback className="bg-secondary text-2xs font-medium text-secondary-foreground group-data-[size=sm]/avatar:text-2xs">
            {initials(n.actor.name)}
          </AvatarFallback>
        </Avatar>
      ) : n.icon ? (
        <span
          aria-hidden
          className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-3.5"
        >
          {n.icon}
        </span>
      ) : null}
      <button
        type="button"
        data-slot="notification-row-content"
        onClick={() => {
          if (!n.read) onMarkRead?.([n.id]);
          onActivate?.(n);
        }}
        className="min-w-0 flex-1 rounded-sm text-left outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
      >
        <span className="flex items-baseline gap-2">
          <span className={cn("min-w-0 flex-1 text-sm", n.read ? "text-muted-foreground" : "font-medium")}>
            {n.title}
            {!n.read && <span className="sr-only"> ({t.unread})</span>}
          </span>
          <time
            dateTime={when.toISOString()}
            title={when.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
            className="shrink-0 text-xs text-muted-foreground tabular-nums transition-opacity group-hover/row:opacity-0 group-has-[[data-state=open]]/row:opacity-0"
          >
            {shortAgo(when, now)}
          </time>
        </span>
        {n.body && (
          <span data-slot="notification-row-body" className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
            {n.body}
          </span>
        )}
      </button>
      {hasMenu && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={t.more}
              data-slot="notification-row-menu"
              className="absolute top-2.5 right-3 z-10 opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            {n.read
              ? onMarkUnread && (
                  <DropdownMenuItem onSelect={() => onMarkUnread([n.id])}>{t.markUnread}</DropdownMenuItem>
                )
              : onMarkRead && <DropdownMenuItem onSelect={() => onMarkRead([n.id])}>{t.markRead}</DropdownMenuItem>}
            {n.actions?.map((a) => (
              <DropdownMenuItem key={a.label} variant={a.destructive ? "destructive" : undefined} onSelect={a.onSelect}>
                {a.label}
              </DropdownMenuItem>
            ))}
            {onDismiss && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => onDismiss(n.id)}>{t.dismiss}</DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );
}

/* ── panel ─────────────────────────────────────────────────────────────── */

export type NotificationTab = "all" | "unread";

export interface NotificationPanelProps extends Omit<React.ComponentProps<"div">, "onSelect" | "defaultValue" | "dir"> {
  notifications: readonly Notification[];
  /** Group rows by day (default), by your own key, or not at all. */
  groupBy?: "day" | false | ((n: Notification) => string);
  tab?: NotificationTab;
  defaultTab?: NotificationTab;
  onTabChange?: (tab: NotificationTab) => void;
  onActivate?: (n: Notification) => void;
  onMarkRead?: (ids: string[]) => void;
  onMarkUnread?: (ids: string[]) => void;
  onMarkAllRead?: () => void;
  onDismiss?: (id: string) => void;
  /** "Now" for the times and day groups; pass it for stable renders. */
  now?: Date;
  /** Replaces the default empty state. */
  empty?: React.ReactNode;
  /** Under the list: a "View all" link, a settings button. */
  footer?: React.ReactNode;
  /** Tighter row padding. Default `false`. */
  compact?: boolean;
  /** Custom max height for the scrollable notification list. */
  maxHeight?: number | string;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  labels?: Partial<NotificationLabels>;
}

/** The panel's content: header, tabs, grouped list, footer. Place it anywhere. */
function NotificationPanel({
  notifications,
  groupBy = "day",
  tab: tabProp,
  defaultTab = "all",
  onTabChange,
  onActivate,
  onMarkRead,
  onMarkUnread,
  onMarkAllRead,
  onDismiss,
  now: nowProp,
  empty,
  footer,
  compact = false,
  maxHeight,
  effect = "inherit",
  labels,
  className,
  ...props
}: NotificationPanelProps) {
  const t = { ...NOTIFICATION_LABELS, ...labels };
  const [innerTab, setInnerTab] = React.useState<NotificationTab>(defaultTab);
  const tab = tabProp ?? innerTab;
  const now = nowProp ?? new Date();
  const unread = notifications.filter((n) => !n.read);
  const rowProps = { now, onActivate, onMarkRead, onMarkUnread, onDismiss, compact, labels };

  const list = (items: readonly Notification[], which: NotificationTab) => {
    if (items.length === 0) {
      return (
        empty ?? (
          <div
            data-slot="notification-empty"
            className="flex flex-col items-center gap-2 px-6 py-12 text-center text-muted-foreground"
          >
            <BellOff className="size-6 opacity-60" />
            <p className="text-sm font-medium text-foreground">{which === "unread" ? t.emptyUnread : t.empty}</p>
            <p className="text-xs">{t.emptyHint}</p>
          </div>
        )
      );
    }
    return groupNotifications(items, groupBy, now, t).map((g) => (
      <section key={g.key} data-slot="notification-group" aria-label={g.label || undefined}>
        {g.label && (
          <h3
            data-slot="notification-group-label"
            className="sticky top-0 z-10 bg-popover/95 surface-overlay px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground backdrop-blur-sm"
          >
            {g.label}
          </h3>
        )}
        <ul className="flex flex-col">
          {g.items.map((n) => (
            <NotificationRow key={n.id} notification={n} {...rowProps} />
          ))}
        </ul>
      </section>
    ));
  };

  return (
    <Tabs
      data-slot="notification-panel"
      data-compact={compact || undefined}
      {...effectProps(effect)}
      value={tab}
      onValueChange={(v) => {
        setInnerTab(v as NotificationTab);
        onTabChange?.(v as NotificationTab);
      }}
      className={cn("flex min-h-0 w-full flex-col gap-0", effectClass(effect), className)}
      {...props}
    >
      <div data-slot="notification-panel-header" className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
        <span className="text-sm font-semibold">{t.title}</span>
        {onMarkAllRead && unread.length > 0 && (
          <Button variant="ghost" size="xs" onClick={onMarkAllRead} className="text-muted-foreground">
            <CheckCheck /> {t.markAllRead}
          </Button>
        )}
      </div>
      <div className="border-b border-line px-4 pb-2">
        <TabsList className="h-8">
          <TabsTrigger value="all" className="px-3 text-xs">
            {t.all}
          </TabsTrigger>
          <TabsTrigger value="unread" className="px-3 text-xs">
            {t.unread}
            {unread.length > 0 && (
              <span className="rounded-pill bg-muted px-1.5 text-2xs tabular-nums text-muted-foreground">
                {unread.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent
        value="all"
        data-slot="notification-list"
        className="max-h-[26rem] overflow-y-auto"
        style={maxHeight ? { maxHeight } : undefined}
      >
        {list(notifications, "all")}
      </TabsContent>
      <TabsContent
        value="unread"
        data-slot="notification-list"
        className="max-h-[26rem] overflow-y-auto"
        style={maxHeight ? { maxHeight } : undefined}
      >
        {list(unread, "unread")}
      </TabsContent>
      {footer && (
        <div data-slot="notification-panel-footer" className="border-t border-line p-1.5">
          {footer}
        </div>
      )}
    </Tabs>
  );
}

/* ── center ────────────────────────────────────────────────────────────── */

export interface NotificationCenterProps extends Omit<NotificationPanelProps, "className"> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** "popover" (default) under the bell, or "sheet" from the right edge. */
  variant?: "popover" | "sheet";
  /** Replaces the default bell; it must forward its props (it becomes the trigger). */
  trigger?: React.ReactElement;
  align?: "start" | "center" | "end";
  className?: string;
  panelClassName?: string;
}

/** A bell with the unread count, opening the panel in a popover or a sheet. */
function NotificationCenter({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  variant = "popover",
  trigger,
  align = "end",
  className,
  panelClassName,
  ...panel
}: NotificationCenterProps) {
  const [innerOpen, setInnerOpen] = React.useState(defaultOpen);
  const open = openProp ?? innerOpen;
  const setOpen = (o: boolean) => {
    setInnerOpen(o);
    onOpenChange?.(o);
  };
  const t = { ...NOTIFICATION_LABELS, ...panel.labels };
  const unread = panel.notifications.filter((n) => !n.read).length;
  const bell = trigger ?? (
    <NotificationBell unread={unread} label={t.trigger(unread)} effect={panel.effect} className={className} />
  );
  if (variant === "sheet") {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>{bell}</SheetTrigger>
        <SheetContent side="right" className="w-full gap-0 p-0 pt-2 sm:max-w-sm" data-slot="notification-sheet">
          <SheetTitle className="sr-only">{t.title}</SheetTitle>
          <SheetDescription className="sr-only">{t.trigger(unread)}</SheetDescription>
          <NotificationPanel
            {...panel}
            className={cn("[&_[data-slot=notification-list]]:max-h-none", panelClassName)}
          />
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{bell}</PopoverTrigger>
      <PopoverContent
        align={align}
        aria-label={t.title}
        data-slot="notification-popover"
        className="w-[min(24rem,calc(100vw-1rem))] overflow-hidden p-0"
      >
        <NotificationPanel {...panel} className={panelClassName} />
      </PopoverContent>
    </Popover>
  );
}

export { NotificationBell, NotificationCenter, NotificationPanel, NotificationRow };
