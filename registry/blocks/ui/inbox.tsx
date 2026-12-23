"use client";

/**
 * Inbox — mail in three panes: folders, the list, the conversation with its reply field. Narrower, the
 * folders fold into a menu; on a phone one pane shows at a time, with a way back. The widths are those
 * of the container, so it also works inside a panel.
 *
 *   <Inbox messages={messages} onArchive={(id) => …} onReply={(id, text) => …} />
 *
 * Props: `messages` (`InboxMessage[]`, newest first), `folders` (`{ id, label, icon, count? }[]`),
 * `folder` / `defaultFolder` / `onFolderChange`, `value` / `defaultValue` / `onValueChange` (the open
 * message), `onRead(id, read)`, `onStar(id, starred)`, `onArchive`, `onDelete`, `onReply(id, text)`,
 * `onCompose`, `onUndo` (offered after an archive or a delete), `loading`, `error` with `onRetry`,
 * `locale`, `now`. An action whose callback is missing is not shown.
 * Keys: J K or the arrows move, Enter opens, E archives, S stars, U marks unread, R replies, `/`
 * searches, Z undoes, Escape goes back to the list.
 * Parts: Inbox, InboxFolders, InboxRow, InboxThread, InboxReply.
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import { IconButton } from "@/registry/base/ui/icon-button";
import { InputGroup, InputGroupAddon, InputGroupTextarea } from "@/registry/base/ui/input-group";
import { KbdShortcut } from "@/registry/base/ui/kbd";
import { SearchInput } from "@/registry/base/ui/search-input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { type SwipeAction, SwipeActions } from "@/registry/base/ui/swipe-actions";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/registry/base/ui/tooltip";
import {
  Archive,
  ArrowLeft,
  ChevronDown,
  FileText,
  Inbox as InboxIcon,
  MailOpen,
  PenLine,
  Send,
  Star,
  Trash2,
  TriangleAlert,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface InboxPerson {
  name: string;
  email?: string;
  avatarSrc?: string;
}
export interface InboxMail {
  id: string;
  from: InboxPerson;
  date: Date;
  body: React.ReactNode;
  /** One line for when it is folded. */
  preview?: string;
  attachments?: { name: string; size?: string; href?: string }[];
}
export interface InboxMessage {
  id: string;
  folder: string;
  from: InboxPerson;
  subject: string;
  preview: string;
  date: Date;
  unread?: boolean;
  starred?: boolean;
  labels?: string[];
  /** The conversation, oldest first. */
  thread: InboxMail[];
}
export interface InboxFolder {
  id: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

export const INBOX_FOLDERS: InboxFolder[] = [
  { id: "inbox", label: "Inbox", icon: <InboxIcon /> },
  { id: "starred", label: "Starred", icon: <Star /> },
  { id: "sent", label: "Sent", icon: <Send /> },
  { id: "archive", label: "Archive", icon: <Archive /> },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word[0])
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .join("")
    .toUpperCase();

const dayOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
function groupOf(date: Date, now: Date) {
  const days = Math.round((dayOf(now) - dayOf(date)) / 86_400_000);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 7 ? "This week" : "Earlier";
}
const shortDate = (date: Date, now: Date, locale?: string) =>
  dayOf(date) === dayOf(now)
    ? date.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" })
    : date.toLocaleDateString(locale, { month: "short", day: "numeric" });

function Face({ person, className }: { person: InboxPerson; className?: string }) {
  return (
    <Avatar className={className}>
      {person.avatarSrc ? <AvatarImage src={person.avatarSrc} alt="" /> : null}
      <AvatarFallback>{initials(person.name)}</AvatarFallback>
    </Avatar>
  );
}

/** An icon of the conversation's bar, with its name and its key on hover. */
function ReaderAction({ keys, ...props }: React.ComponentProps<typeof IconButton> & { keys?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <IconButton {...props} />
      </TooltipTrigger>
      <TooltipContent>
        {props.label} {keys ? <KbdShortcut keys={[keys]} /> : null}
      </TooltipContent>
    </Tooltip>
  );
}

export interface InboxFoldersProps extends Omit<React.ComponentProps<"nav">, "onSelect"> {
  folders: InboxFolder[];
  value: string;
  onSelect: (id: string) => void;
}

/** The left column. */
export function InboxFolders({ folders, value, onSelect, className, ...props }: InboxFoldersProps) {
  return (
    <nav aria-label="Folders" data-slot="inbox-folders" className={cn("grid gap-0.5", className)} {...props}>
      {folders.map((folder) => (
        <button
          key={folder.id}
          type="button"
          aria-current={folder.id === value ? "page" : undefined}
          onClick={() => onSelect(folder.id)}
          className={cn(
            "flex h-8 cursor-pointer items-center gap-2.5 rounded-(--nav-radius) px-2.5 text-left text-sm outline-none transition-colors duration-fast focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:shrink-0",
            folder.id === value ? "bg-selected font-medium text-selected-foreground" : "hover:bg-accent",
          )}
        >
          {folder.icon}
          <span className="min-w-0 flex-1 truncate">{folder.label}</span>
          {folder.count ? <span className="text-xs tabular-nums">{folder.count}</span> : null}
        </button>
      ))}
    </nav>
  );
}

export interface InboxRowProps extends Omit<React.ComponentProps<"button">, "children"> {
  message: InboxMessage;
  selected?: boolean;
  now: Date;
  locale?: string;
}

/** One message of the list: who and when, about what, how it starts. */
export function InboxRow({ message, selected, now, locale, className, ...props }: InboxRowProps) {
  const quiet = selected ? "text-inherit" : "text-muted-foreground";
  return (
    <button
      type="button"
      data-slot="inbox-row"
      data-unread={message.unread || undefined}
      aria-current={selected || undefined}
      className={cn(
        "relative grid w-full cursor-pointer gap-0.5 py-3 pr-4 pl-7 text-left text-sm outline-none transition-colors duration-fast focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        selected ? "bg-selected text-selected-foreground" : "hover:bg-accent/60",
        className,
      )}
      {...props}
    >
      {message.unread ? (
        <span className="absolute top-[1.125rem] left-3 size-2 rounded-pill bg-primary">
          <span className="sr-only">Unread</span>
        </span>
      ) : null}
      <span className="flex items-baseline gap-2">
        <span className={cn("min-w-0 flex-1 truncate", message.unread ? "font-semibold" : "font-medium")}>
          {message.from.name}
        </span>
        {message.thread.length > 1 ? (
          <span className={cn("text-xs tabular-nums", quiet)}>
            {message.thread.length}
            <span className="sr-only"> messages</span>
          </span>
        ) : null}
        {message.starred ? <Star aria-label="Starred" className="size-3 self-center fill-current" /> : null}
        <time dateTime={message.date.toISOString()} className={cn("shrink-0 text-xs tabular-nums", quiet)}>
          {shortDate(message.date, now, locale)}
        </time>
      </span>
      <span className="truncate">{message.subject}</span>
      <span className={cn("truncate text-[13px]", quiet)}>{message.preview}</span>
    </button>
  );
}

/** The conversation: the last mail is open, the earlier ones are one line each. */
export function InboxThread({ thread, locale }: { thread: InboxMail[]; locale?: string }) {
  const [open, setOpen] = React.useState<string[]>([]);
  return (
    <ol data-slot="inbox-thread" className="divide-y divide-line-subtle">
      {thread.map((mail, i) => {
        const last = i === thread.length - 1;
        const shown = last || open.includes(mail.id);
        const head = (
          <>
            <Face person={mail.from} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{mail.from.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {shown ? mail.from.email : (mail.preview ?? mail.from.email)}
              </span>
            </span>
            <time
              dateTime={mail.date.toISOString()}
              className="shrink-0 self-start pt-0.5 text-xs text-muted-foreground tabular-nums"
            >
              {mail.date.toLocaleString(locale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
            </time>
          </>
        );
        return (
          <li key={mail.id} className="py-4">
            {last ? (
              <div className="flex items-center gap-3 text-sm">{head}</div>
            ) : (
              <button
                type="button"
                aria-expanded={shown}
                onClick={() =>
                  setOpen((ids) => (ids.includes(mail.id) ? ids.filter((id) => id !== mail.id) : [...ids, mail.id]))
                }
                className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center gap-3 rounded-md px-2 py-1 text-left text-sm outline-none transition-colors duration-fast hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
              >
                {head}
              </button>
            )}
            {shown ? (
              <div className="mt-4 max-w-[68ch] animate-enter space-y-4 text-[15px] leading-relaxed text-pretty @3xl/inbox:pl-11">
                {mail.body}
                {mail.attachments?.length ? (
                  <ul className="flex flex-wrap gap-2 pt-1 text-sm">
                    {mail.attachments.map((file) => (
                      <li key={file.name}>
                        <a
                          href={file.href}
                          className="flex h-9 items-center gap-2 rounded-(--button-radius) border border-line px-3 outline-none transition-colors duration-fast hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <FileText aria-hidden className="size-4 text-muted-foreground" />
                          <span className="font-medium">{file.name}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">{file.size}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export interface InboxReplyProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "defaultValue"> {
  to: string;
  /** The draft to start from. */
  defaultValue?: string | undefined;
  /** Every change of the draft, `""` once sent. */
  onValueChange?: ((text: string) => void) | undefined;
  onSend: (text: string) => void;
}

/** The reply field: grows with the text, sends with ⌘ Enter. */
export function InboxReply({ to, defaultValue = "", onValueChange, onSend, className, ...props }: InboxReplyProps) {
  const [text, setText] = useControllableState({ value: undefined, defaultValue, onChange: onValueChange });
  const send = () => {
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };
  return (
    <form
      data-slot="inbox-reply"
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      {...props}
    >
      <InputGroup>
        <InputGroupTextarea
          data-inbox-reply
          aria-label={`Reply to ${to}`}
          placeholder={`Reply to ${to}…`}
          rows={1}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              send();
            }
          }}
          className="max-h-48 min-h-10"
        />
        <InputGroupAddon align="block-end" className="justify-between">
          <KbdShortcut keys={["mod", "Enter"]} className="max-sm:invisible" />
          <Button type="submit" size="sm" disabled={!text.trim()}>
            Send
          </Button>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}

export interface InboxProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  /** Newest first. */
  messages: InboxMessage[];
  folders?: InboxFolder[];
  folder?: string;
  defaultFolder?: string;
  onFolderChange?: (id: string) => void;
  /** The open message. On a phone the list still shows first. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  onRead?: (id: string, read: boolean) => void;
  onStar?: (id: string, starred: boolean) => void;
  onArchive?: (id: string) => void;
  onDelete?: (id: string) => void;
  onReply?: (id: string, text: string) => void;
  onCompose?: () => void;
  onUndo?: () => void;
  loading?: boolean;
  error?: React.ReactNode;
  onRetry?: () => void;
  locale?: string;
  now?: Date;
}

export function Inbox({
  messages,
  folders = INBOX_FOLDERS,
  folder: folderProp,
  defaultFolder,
  onFolderChange,
  value,
  defaultValue = "",
  onValueChange,
  onRead,
  onStar,
  onArchive,
  onDelete,
  onReply,
  onCompose,
  onUndo,
  loading = false,
  error,
  onRetry,
  locale,
  now: nowProp,
  className,
  ...props
}: InboxProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const [folder, setFolder] = useControllableState({
    value: folderProp,
    defaultValue: defaultFolder ?? folders[0]?.id ?? "inbox",
    onChange: onFolderChange,
  });
  const [openId, setOpenId] = useControllableState({ value, defaultValue, onChange: onValueChange });
  // Which pane a phone shows. Kept apart from the open message, so a default one does not hide the list.
  const [reading, setReading] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [show, setShow] = React.useState<"all" | "unread">("all");
  // An object, not the word: a second "Archived" is a new one, and starts its time again.
  const [undo, setUndo] = React.useState<{ done: string } | null>(null);
  // What was typed under each message, by its id. Nothing here renders for it.
  const [drafts] = React.useState(() => new Map<string, string>());
  const [today] = React.useState(() => new Date());
  const now = nowProp ?? today;

  const inFolder = messages.filter((m) => (folder === "starred" ? m.starred : m.folder === folder));
  const words = query.trim().toLowerCase();
  const list = inFolder.filter(
    (m) =>
      (show === "all" || m.unread || m.id === openId) &&
      (!words || `${m.from.name} ${m.subject} ${m.preview}`.toLowerCase().includes(words)),
  );
  const at = list.findIndex((m) => m.id === openId);
  const current = list[at];
  const label = folders.find((f) => f.id === folder)?.label ?? "Inbox";

  const row = (id: string) => root.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"]`);
  const focusRow = (id?: string) => id && requestAnimationFrame(() => row(id)?.focus());
  const open = (message: InboxMessage) => {
    setOpenId(message.id);
    setReading(true);
    if (message.unread) onRead?.(message.id, true);
  };
  const back = () => {
    setReading(false);
    focusRow(openId);
  };
  const leave = (action: ((id: string) => void) | undefined, id: string, done: string) => {
    if (!action) return;
    const i = list.findIndex((m) => m.id === id);
    const next = list[i + 1] ?? list[i - 1];
    action(id);
    setUndo(onUndo ? { done } : null);
    if (id === openId) {
      setOpenId(next?.id ?? "");
      setReading(false);
    }
    focusRow(next?.id);
  };
  const runUndo = () => {
    onUndo?.();
    setUndo(null);
  };

  React.useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(timer);
  }, [undo]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Escape") {
      if (target.matches("textarea")) target.blur();
      if (reading) back();
      return;
    }
    if (target.closest("input, textarea, select, [contenteditable=true], [role=menu]")) return;
    const onRow = target.closest<HTMLElement>("[data-row]");
    const focused = onRow?.dataset.row ?? openId;
    const message = list.find((m) => m.id === focused);
    const key = event.key.toLowerCase();
    const step =
      key === "j" || (onRow && key === "arrowdown") ? 1 : key === "k" || (onRow && key === "arrowup") ? -1 : 0;
    if (step) {
      const next = list[Math.min(Math.max(list.findIndex((m) => m.id === focused) + step, 0), list.length - 1)];
      event.preventDefault();
      if (!next) return;
      // Beside the list the conversation follows; on a phone only the focus moves.
      const reader = root.current?.querySelector<HTMLElement>("[data-slot=inbox-reader]");
      if (reader?.offsetParent && !(reading && !row(next.id)?.offsetParent)) {
        setOpenId(next.id);
        if (next.unread) onRead?.(next.id, true);
      } else if (reading) open(next);
      row(next.id)?.focus();
      return;
    }
    const run: Record<string, (() => void) | undefined> = {
      e: message && (() => leave(onArchive, message.id, "Archived")),
      s: message && (() => onStar?.(message.id, !message.starred)),
      u: message && (() => onRead?.(message.id, Boolean(message.unread))),
      r: () => root.current?.querySelector<HTMLElement>("[data-inbox-reply]")?.focus(),
      "/": () => root.current?.querySelector<HTMLElement>("[data-slot=inbox-list] input")?.focus(),
      z: undo ? runUndo : undefined,
    };
    const action = run[key];
    if (action) {
      event.preventDefault();
      // A key held down acts once: it would archive the whole list.
      if (!event.repeat) action();
    }
  };

  const swipes: SwipeAction[] = [
    ...(onArchive ? [{ value: "archive", label: "Archive", icon: <Archive />, side: "end" as const }] : []),
    ...(onRead
      ? [{ value: "read", label: "Read or unread", icon: <MailOpen />, side: "start" as const, tone: "info" as const }]
      : []),
  ];

  return (
    <div
      ref={root}
      data-slot="inbox"
      data-reading={reading || undefined}
      onKeyDown={onKeyDown}
      className={cn(
        "@container/inbox group/inbox relative size-full min-h-[30rem] overflow-hidden text-foreground",
        className,
      )}
      {...props}
    >
      <div className="absolute inset-0 grid grid-cols-1 grid-rows-1 @3xl/inbox:grid-cols-[20rem_minmax(0,1fr)] @5xl/inbox:grid-cols-[13rem_22rem_minmax(0,1fr)]">
        <aside className="hidden min-h-0 flex-col gap-4 overflow-y-auto border-r border-line bg-surface-base p-3 surface-base @5xl/inbox:flex">
          {onCompose ? (
            <Button onClick={onCompose} className="w-full">
              <PenLine /> New message
            </Button>
          ) : null}
          <InboxFolders
            folders={folders}
            value={folder}
            onSelect={(id) => {
              setFolder(id);
              setReading(false);
            }}
          />
        </aside>

        <section
          data-slot="inbox-list"
          aria-label={label}
          className="flex min-h-0 min-w-0 flex-col border-line group-data-reading/inbox:hidden @3xl/inbox:border-r @3xl/inbox:group-data-reading/inbox:flex"
        >
          <header className="grid gap-3 border-b border-line px-4 pt-3 pb-3">
            <div className="flex h-8 items-center gap-2">
              <h2 className="type-display hidden text-lg font-heading @5xl/inbox:block">{label}</h2>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="type-display -ml-2.5 text-lg font-heading @5xl/inbox:hidden"
                  >
                    {label} <ChevronDown />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-52">
                  <DropdownMenuRadioGroup value={folder} onValueChange={setFolder}>
                    {folders.map((item) => (
                      <DropdownMenuRadioItem key={item.id} value={item.id}>
                        <span className="flex-1">{item.label}</span>
                        {item.count ? <span className="text-xs tabular-nums">{item.count}</span> : null}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              <SegmentedControl
                className="ml-auto"
                label="Show"
                size="sm"
                value={show}
                onValueChange={setShow}
                options={[
                  { value: "all", label: "All" },
                  { value: "unread", label: "Unread" },
                ]}
              />
              {onCompose ? (
                <IconButton label="New message" size="sm" onClick={onCompose} className="@5xl/inbox:hidden">
                  <PenLine />
                </IconButton>
              ) : null}
            </div>
            <SearchInput
              size="sm"
              aria-label="Search mail"
              placeholder="Search mail"
              shortcut={["/"]}
              shortcutFocus={false}
              value={query}
              onValueChange={setQuery}
            />
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-busy={loading || undefined}>
            {error ? (
              <Empty size="sm" role="alert">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <TriangleAlert />
                  </EmptyMedia>
                  <EmptyTitle>Your mail did not load</EmptyTitle>
                  <EmptyDescription>{error}</EmptyDescription>
                </EmptyHeader>
                {onRetry ? (
                  <EmptyContent>
                    <Button size="sm" variant="outline" onClick={onRetry}>
                      Try again
                    </Button>
                  </EmptyContent>
                ) : null}
              </Empty>
            ) : loading ? (
              <div className="divide-y divide-line-subtle">
                {[62, 48, 71, 55, 66, 44].map((width) => (
                  <div key={width} className="grid gap-2 py-3.5 pr-4 pl-7">
                    <Skeleton className="h-3.5" style={{ width: `${width - 18}%` }} />
                    <Skeleton className="h-3" style={{ width: `${width + 14}%` }} />
                    <Skeleton className="h-3 w-full" />
                  </div>
                ))}
              </div>
            ) : list.length === 0 ? (
              <Empty size="sm">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <InboxIcon />
                  </EmptyMedia>
                  <EmptyTitle>{words ? "No mail matches" : show === "unread" ? "All read" : "Nothing here"}</EmptyTitle>
                  <EmptyDescription>
                    {words ? `Nothing in ${label} for “${query.trim()}”.` : "New mail lands here on its own."}
                  </EmptyDescription>
                </EmptyHeader>
                {words ? (
                  <EmptyContent>
                    <Button size="sm" variant="outline" onClick={() => setQuery("")}>
                      Clear the search
                    </Button>
                  </EmptyContent>
                ) : null}
              </Empty>
            ) : (
              <ul className="divide-y divide-line-subtle">
                {list.map((message, i) => {
                  const group = groupOf(message.date, now);
                  const first = i === 0 || group !== groupOf((list[i - 1] as InboxMessage).date, now);
                  return (
                    <React.Fragment key={message.id}>
                      {first ? (
                        <li className="px-4 pt-4 pb-1.5 text-xs font-medium text-muted-foreground">{group}</li>
                      ) : null}
                      <SwipeActions
                        asChild
                        menu={false}
                        actions={swipes}
                        disabled={swipes.length === 0}
                        onAction={(action) =>
                          action === "archive"
                            ? leave(onArchive, message.id, "Archived")
                            : onRead?.(message.id, Boolean(message.unread))
                        }
                      >
                        <li>
                          <InboxRow
                            data-row={message.id}
                            message={message}
                            selected={message.id === openId}
                            tabIndex={message.id === openId || (at < 0 && i === 0) ? 0 : -1}
                            now={now}
                            locale={locale}
                            onClick={() => open(message)}
                          />
                        </li>
                      </SwipeActions>
                    </React.Fragment>
                  );
                })}
              </ul>
            )}
          </div>
          {undo ? (
            <div
              role="status"
              className="flex animate-enter items-center justify-between gap-3 border-t border-line px-4 py-2 text-sm"
            >
              {undo.done}
              <Button size="sm" variant="ghost" className="-mr-2" onClick={runUndo}>
                Undo <KbdShortcut keys={["Z"]} />
              </Button>
            </div>
          ) : null}
        </section>

        <section
          data-slot="inbox-reader"
          aria-label="Conversation"
          className="hidden min-h-0 min-w-0 flex-col group-data-reading/inbox:flex @3xl/inbox:flex"
        >
          {current && !loading && !error ? (
            <>
              <header className="flex h-[3.25rem] shrink-0 items-center gap-1 border-b border-line px-3 @3xl/inbox:px-4">
                <IconButton label="Back to the list" onClick={back} className="@3xl/inbox:hidden">
                  <ArrowLeft />
                </IconButton>
                {onArchive ? (
                  <ReaderAction label="Archive" keys="E" onClick={() => leave(onArchive, current.id, "Archived")}>
                    <Archive />
                  </ReaderAction>
                ) : null}
                {onDelete ? (
                  <ReaderAction label="Delete" onClick={() => leave(onDelete, current.id, "Deleted")}>
                    <Trash2 />
                  </ReaderAction>
                ) : null}
                {onRead ? (
                  <ReaderAction
                    label="Mark as unread"
                    keys="U"
                    onClick={() => {
                      onRead(current.id, false);
                      back();
                    }}
                  >
                    <MailOpen />
                  </ReaderAction>
                ) : null}
                <p className="ml-auto text-xs text-muted-foreground tabular-nums">
                  {at + 1} of {list.length}
                </p>
                {onStar ? (
                  <ReaderAction
                    label={current.starred ? "Remove the star" : "Star"}
                    keys="S"
                    aria-pressed={Boolean(current.starred)}
                    onClick={() => onStar(current.id, !current.starred)}
                  >
                    <Star className={cn(current.starred && "fill-current text-warning")} />
                  </ReaderAction>
                ) : null}
              </header>
              <div key={current.id} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <div className="mx-auto max-w-3xl px-4 pt-6 pb-8 @3xl/inbox:px-8">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-2">
                    <h1 className="type-display text-2xl leading-tight font-heading text-balance">{current.subject}</h1>
                    {current.labels?.map((item) => (
                      <Badge key={item} variant="secondary">
                        {item}
                      </Badge>
                    ))}
                  </div>
                  <InboxThread thread={current.thread} locale={locale} />
                  {onReply ? (
                    <InboxReply
                      className="pt-2"
                      to={current.from.name.split(" ")[0] ?? current.from.name}
                      defaultValue={drafts.get(current.id)}
                      onValueChange={(text) => (text ? drafts.set(current.id, text) : drafts.delete(current.id))}
                      onSend={(text) => onReply(current.id, text)}
                    />
                  ) : null}
                </div>
              </div>
            </>
          ) : (
            <Empty className="m-auto border-0">
              <EmptyHeader>
                <EmptyTitle className="text-muted-foreground">{loading ? "Loading…" : "Pick a message"}</EmptyTitle>
                <EmptyDescription className="flex items-center justify-center gap-1.5">
                  <KbdShortcut keys={["J"]} /> <KbdShortcut keys={["K"]} /> to move, <KbdShortcut keys={["E"]} /> to
                  archive
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </section>
      </div>
    </div>
  );
}
