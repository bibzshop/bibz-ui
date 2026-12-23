/**
 * SessionList — an agent's sessions or conversations, grouped by date (today,
 * yesterday, this week, this month, older): title, the agent's avatar and
 * state, a live elapsed time while it works, an unread or "needs you" mark, a
 * rename / delete menu and a search filter. Adapted from Maestro's sidebar
 * rows (`features/sidebar/row.tsx`, `model.ts`: state dots, relative ages),
 * Leo's own code: tabs, swipes, RPC and i18n became props.
 *
 *   <SessionList
 *     sessions={sessions}
 *     value={currentId}
 *     onValueChange={open}
 *     onRename={(id, title) => rename(id, title)}
 *     onDelete={(id) => remove(id)}
 *   />
 *
 * Arrow keys move between rows; F2 renames the focused row.
 *
 * Parts: SessionList (`sessions`, `value` / `onValueChange`, `query` /
 * `defaultQuery` / `onQueryChange`, `searchable`, `onRename`, `onDelete`,
 * `now`, `labels`), SessionListSearch, SessionListGroup (`label`),
 * SessionListItem (`session`), SessionListEmpty; `groupSessionsByDate`,
 * `relativeAge`; ElapsedText, useTicker, formatElapsed (elapsed-text).
 */
import * as React from "react";

import { AgentAvatar } from "@/registry/agents/ui/agent-avatar";
import type { BotLook } from "@/registry/agents/ui/agent-mascot/agent-mascot";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Input } from "@/registry/base/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/registry/base/ui/input-group";
import type { Status } from "@/registry/base/ui/status-indicator";
import { Ellipsis, MessageSquare, Pencil, Search, Trash2 } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

import { ElapsedText, formatElapsed } from "./elapsed-text";

export interface SessionSummary {
  id: string;
  title: string;
  agent?: { name: string; look?: BotLook; avatarSrc?: string };
  status?: Status;
  /** Epoch ms. The live clock counts from here while the session works. */
  startedAt: number;
  /** Epoch ms of the last activity: the date group and the age. */
  updatedAt: number;
  /** New output since the user last looked. */
  unread?: boolean;
  /** The agent is waiting for the user (a question, a permission). */
  attention?: boolean;
  /** One line under the title: the last message, a branch, a folder. */
  preview?: string;
}

export type SessionDateGroup = "today" | "yesterday" | "week" | "month" | "older";

export interface SessionListLabels {
  search: string;
  groups: Record<SessionDateGroup, string>;
  ages: { now: string; minutes: (n: number) => string; hours: (n: number) => string; days: (n: number) => string };
  untitled: string;
  unread: string;
  attention: string;
  actions: (title: string) => string;
  rename: string;
  renameInput: string;
  delete: string;
  empty: string;
  noMatch: (query: string) => string;
}

const DEFAULT_LABELS: SessionListLabels = {
  search: "Search sessions",
  groups: {
    today: "Today",
    yesterday: "Yesterday",
    week: "Previous 7 days",
    month: "Previous 30 days",
    older: "Older",
  },
  ages: { now: "just now", minutes: (n) => `${n} min`, hours: (n) => `${n} h`, days: (n) => `${n} d` },
  untitled: "Untitled session",
  unread: "New activity",
  attention: "Needs you",
  actions: (title) => `Actions for ${title}`,
  rename: "Rename",
  renameInput: "Session title",
  delete: "Delete",
  empty: "No sessions yet.",
  noMatch: (query) => `No session matches "${query}".`,
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "now", minutes, hours or days since `then`, as Maestro's sidebar counts them. */
export function relativeAge(now: number, then: number): { unit: "now" | "minutes" | "hours" | "days"; count: number } {
  const elapsed = Math.max(0, now - then);
  if (elapsed < MINUTE) return { unit: "now", count: 0 };
  if (elapsed < HOUR) return { unit: "minutes", count: Math.floor(elapsed / MINUTE) };
  if (elapsed < DAY) return { unit: "hours", count: Math.floor(elapsed / HOUR) };
  return { unit: "days", count: Math.floor(elapsed / DAY) };
}

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Sessions by date group of `updatedAt`, newest first, empty groups left out. */
export function groupSessionsByDate(
  sessions: readonly SessionSummary[],
  now: number = Date.now(),
): { group: SessionDateGroup; sessions: SessionSummary[] }[] {
  const today = startOfDay(now);
  const groupOf = (t: number): SessionDateGroup =>
    t >= today
      ? "today"
      : t >= today - DAY
        ? "yesterday"
        : t >= today - 7 * DAY
          ? "week"
          : t >= today - 30 * DAY
            ? "month"
            : "older";
  const order: SessionDateGroup[] = ["today", "yesterday", "week", "month", "older"];
  const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
  return order
    .map((group) => ({ group, sessions: sorted.filter((s) => groupOf(s.updatedAt) === group) }))
    .filter((g) => g.sessions.length > 0);
}

interface SessionListContextValue {
  selected: string | undefined;
  select: (session: SessionSummary) => void;
  onRename: ((id: string, title: string) => void) | undefined;
  onDelete: ((id: string) => void) | undefined;
  now: number | undefined;
  labels: SessionListLabels;
  compact: boolean;
  effect: EffectProp;
}

const SessionListContext = React.createContext<SessionListContextValue>({
  selected: undefined,
  select: () => {},
  onRename: undefined,
  onDelete: undefined,
  now: undefined,
  labels: DEFAULT_LABELS,
  compact: false,
  effect: "inherit",
});

function SessionListSearch({ className, ...props }: Omit<React.ComponentProps<typeof InputGroupInput>, "type">) {
  const { labels } = React.useContext(SessionListContext);
  return (
    <InputGroup data-slot="session-list-search" className={className}>
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupInput type="search" aria-label={labels.search} placeholder={labels.search} {...props} />
    </InputGroup>
  );
}

function SessionListGroup({
  label,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & { label: React.ReactNode }) {
  const id = React.useId();
  return (
    <section data-slot="session-list-group" aria-labelledby={id} className={cn("flex flex-col", className)} {...props}>
      <h3 id={id} className="m-0 px-2 pt-3 pb-1 text-xs font-normal text-muted-foreground">
        {label}
      </h3>
      <ul className="m-0 flex list-none flex-col gap-px p-0">{children}</ul>
    </section>
  );
}

/** One session: avatar, title, agent and age, marks, menu. */
function SessionListItem({
  session,
  effect: effectProp,
  className,
  ...props
}: Omit<React.ComponentProps<"li">, "children"> & { session: SessionSummary; effect?: EffectProp }) {
  const {
    selected,
    select,
    onRename,
    onDelete,
    now,
    labels,
    compact,
    effect: listEffect,
  } = React.useContext(SessionListContext);
  const resolvedEffect = effectProp ?? listEffect;
  const [renaming, setRenaming] = React.useState(false);
  const title = session.title.trim() || labels.untitled;
  const working = session.status === "working";
  const age = (at: number) => {
    const { unit, count } = relativeAge(at, session.updatedAt);
    return unit === "now" ? labels.ages.now : labels.ages[unit](count);
  };
  const commit = (value: string) => {
    setRenaming(false);
    const next = value.trim();
    if (next && next !== session.title) onRename?.(session.id, next);
  };
  const isSelected = selected === session.id;
  return (
    <li
      data-slot="session-list-item"
      data-selected={isSelected || undefined}
      data-status={session.status}
      data-compact={compact || undefined}
      {...effectProps(resolvedEffect)}
      className={cn(
        "group/session relative flex min-w-0 items-center rounded-(--nav-radius) transition-colors duration-fast ease-standard",
        compact ? "gap-2 px-2 py-1" : "gap-2.5 px-2 py-1.5",
        "hover:bg-accent/50 data-selected:bg-selected data-selected:text-selected-foreground",
        "has-[[data-slot=session-list-item-trigger]:focus-visible]:ring-2 has-[[data-slot=session-list-item-trigger]:focus-visible]:ring-ring",
        effectClass(resolvedEffect),
        className,
      )}
      {...props}
    >
      {renaming ? null : (
        <button
          type="button"
          data-slot="session-list-item-trigger"
          aria-current={isSelected ? "true" : undefined}
          aria-label={title}
          onClick={() => select(session)}
          onKeyDown={(event) => {
            if (event.key === "F2" && onRename) {
              event.preventDefault();
              setRenaming(true);
            }
          }}
          className="absolute inset-0 z-0 cursor-pointer rounded-[inherit] border-0 bg-transparent outline-none"
        />
      )}
      <span className="pointer-events-none relative shrink-0">
        {session.agent ? (
          <AgentAvatar
            name={session.agent.name}
            size={compact ? "sm" : "default"}
            animate="never"
            effect={resolvedEffect}
            {...(session.agent.look ? { look: session.agent.look } : {})}
            {...(session.agent.avatarSrc ? { src: session.agent.avatarSrc } : {})}
            {...(session.status ? { status: session.status } : {})}
          />
        ) : (
          <span
            className={cn(
              "grid place-items-center rounded-full bg-muted text-muted-foreground",
              compact ? "size-6 [&_svg]:size-3.5" : "size-8 [&_svg]:size-4",
            )}
          >
            <MessageSquare aria-hidden="true" />
          </span>
        )}
      </span>
      <span className="relative flex min-w-0 flex-1 flex-col">
        {renaming ? (
          <Input
            autoFocus
            aria-label={labels.renameInput}
            defaultValue={session.title}
            className="pointer-events-auto h-7 text-sm"
            onBlur={(event) => commit(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") commit(event.currentTarget.value);
              if (event.key === "Escape") setRenaming(false);
            }}
          />
        ) : (
          <span className={cn("pointer-events-none truncate text-sm", session.unread && "font-semibold")}>{title}</span>
        )}
        {session.agent || session.preview ? (
          <span className="pointer-events-none flex min-w-0 items-center gap-1 overflow-hidden text-xs text-muted-foreground group-data-selected/session:text-selected-foreground/80">
            {session.agent ? <span className="max-w-28 shrink-0 truncate">{session.agent.name}</span> : null}
            {session.agent && session.preview ? <span aria-hidden="true">·</span> : null}
            {session.preview ? <span className="min-w-0 truncate">{session.preview}</span> : null}
          </span>
        ) : null}
      </span>
      {/* When, then what it wants. The menu takes this place on hover: nothing is held empty for it. */}
      <span
        className={cn(
          "pointer-events-none relative flex shrink-0 flex-col items-end gap-0.5 text-xs text-muted-foreground group-data-selected/session:text-selected-foreground/80",
          (session.agent || session.preview) && "self-start pt-0.5",
          (onRename || onDelete) &&
            "transition-opacity duration-fast group-hover/session:opacity-0 group-focus-within/session:opacity-0 group-has-data-[state=open]/session:opacity-0 [@media(hover:none)]:opacity-100!",
          renaming && "invisible",
        )}
      >
        <span data-slot="session-list-item-time" className="tabular-nums">
          {working ? (
            <ElapsedText active format={(at) => formatElapsed(at - session.startedAt)} />
          ) : (
            <ElapsedText active={now === undefined} intervalMs={30_000} format={(at) => age(now ?? at)} />
          )}
        </span>
        {session.attention ? (
          <span
            data-slot="session-list-item-attention"
            className="font-medium text-warning group-data-selected/session:text-current"
          >
            {labels.attention}
          </span>
        ) : session.unread ? (
          <span
            data-slot="session-list-item-unread"
            role="img"
            aria-label={labels.unread}
            className="my-1 size-2 rounded-full bg-primary group-data-selected/session:bg-current"
          />
        ) : null}
      </span>
      {onRename || onDelete ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton
              size="xs"
              label={labels.actions(title)}
              className="absolute end-1.5 z-10 opacity-0 transition-opacity duration-fast [@media(hover:none)]:static! group-hover/session:opacity-100 group-focus-within/session:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100"
            >
              <Ellipsis />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {onRename ? (
              <DropdownMenuItem onSelect={() => setRenaming(true)}>
                <Pencil /> {labels.rename}
              </DropdownMenuItem>
            ) : null}
            {onRename && onDelete ? <DropdownMenuSeparator /> : null}
            {onDelete ? (
              <DropdownMenuItem variant="destructive" onSelect={() => onDelete(session.id)}>
                <Trash2 /> {labels.delete}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </li>
  );
}

function SessionListEmpty({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="session-list-empty"
      className={cn("m-0 px-2 py-6 text-center text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export interface SessionListProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  sessions: readonly SessionSummary[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string, session: SessionSummary) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** Shows the search field (default true). */
  searchable?: boolean;
  onRename?: (id: string, title: string) => void;
  onDelete?: (id: string) => void;
  /** A fixed "now" (tests, screenshots); otherwise ages follow the clock. */
  now?: number;
  /** Tighter vertical density for dense sidebars. Default `false`. */
  compact?: boolean;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  labels?: Partial<Omit<SessionListLabels, "groups" | "ages">> & {
    groups?: Partial<SessionListLabels["groups"]>;
    ages?: Partial<SessionListLabels["ages"]>;
  };
}

const matches = (s: SessionSummary, q: string) =>
  [s.title, s.agent?.name, s.preview].some((field) => field?.toLowerCase().includes(q));

function SessionList({
  sessions,
  value,
  defaultValue,
  onValueChange,
  query,
  defaultQuery = "",
  onQueryChange,
  searchable = true,
  onRename,
  onDelete,
  now,
  compact = false,
  effect = "inherit",
  labels: labelsInput,
  className,
  children,
  ...props
}: SessionListProps) {
  const labels = React.useMemo<SessionListLabels>(
    () => ({
      ...DEFAULT_LABELS,
      ...labelsInput,
      groups: { ...DEFAULT_LABELS.groups, ...labelsInput?.groups },
      ages: { ...DEFAULT_LABELS.ages, ...labelsInput?.ages },
    }),
    [labelsInput],
  );
  const [ownValue, setOwnValue] = React.useState(defaultValue);
  const [ownQuery, setOwnQuery] = React.useState(defaultQuery);
  const q = (query ?? ownQuery).trim().toLowerCase();
  const ctx = React.useMemo<SessionListContextValue>(
    () => ({
      selected: value ?? ownValue,
      select: (session) => {
        if (value === undefined) setOwnValue(session.id);
        onValueChange?.(session.id, session);
      },
      onRename,
      onDelete,
      now,
      labels,
      compact,
      effect,
    }),
    [value, ownValue, onValueChange, onRename, onDelete, now, labels, compact, effect],
  );
  const shown = q ? sessions.filter((s) => matches(s, q)) : sessions;
  const groups = groupSessionsByDate(shown, now);
  /** Up and down move between rows, Home and End to the ends. */
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const target = event.target as HTMLElement;
    if (target.dataset.slot !== "session-list-item-trigger") return;
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-slot=session-list-item-trigger]")];
    const at = rows.indexOf(target);
    const next =
      event.key === "Home" ? 0 : event.key === "End" ? rows.length - 1 : at + (event.key === "ArrowDown" ? 1 : -1);
    if (rows[next]) {
      event.preventDefault();
      rows[next].focus();
    }
  };
  return (
    <SessionListContext.Provider value={ctx}>
      <div
        data-slot="session-list"
        className={cn("flex min-w-0 flex-col gap-1", className)}
        onKeyDown={onKeyDown}
        {...props}
      >
        {searchable ? (
          <SessionListSearch
            value={query ?? ownQuery}
            onChange={(event) => {
              if (query === undefined) setOwnQuery(event.target.value);
              onQueryChange?.(event.target.value);
            }}
          />
        ) : null}
        {groups.map(({ group, sessions: list }) => (
          <SessionListGroup key={group} label={labels.groups[group]}>
            {list.map((session) => (
              <SessionListItem key={session.id} session={session} />
            ))}
          </SessionListGroup>
        ))}
        {groups.length === 0 ? (
          <SessionListEmpty>{q ? labels.noMatch(query ?? ownQuery) : labels.empty}</SessionListEmpty>
        ) : null}
        {children}
      </div>
    </SessionListContext.Provider>
  );
}

export { ElapsedText, formatElapsed, useTicker } from "./elapsed-text";
export { SessionList, SessionListEmpty, SessionListGroup, SessionListItem, SessionListSearch };
