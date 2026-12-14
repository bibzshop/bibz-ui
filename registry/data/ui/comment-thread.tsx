"use client";
/**
 * Comment thread — comments with author, time and body, one level of
 * replies, an edit / delete menu on your own, optional reactions, and a
 * composer (textarea; ⌘/Ctrl + Enter sends, Esc cancels an edit or a reply).
 *
 * Presentational and controlled: the comments come in, every change goes out
 * through a callback (`onAdd`, `onReply`, `onEdit`, `onDelete`, `onReact`),
 * and the app updates its list. Parts compose on their own: `Comment`,
 * `CommentComposer`, `CommentReactions`.
 *
 *   <CommentThread comments={list} currentUser={me} onAdd={(body) => api.add(body)} onReply={…} />
 *
 * Bodies are plain text (line breaks kept); pass `renderBody` for markdown.
 */
import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@/registry/base/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { MoreHorizontal, Pencil, Reply, Send, Smile, Trash2 } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/* ── data ──────────────────────────────────────────────────────────────── */

export interface CommentAuthor {
  id?: string;
  name: string;
  src?: string;
}

export interface CommentReaction {
  emoji: string;
  count: number;
  /** The current user is among them. */
  reacted?: boolean;
}

export interface CommentData {
  id: string;
  author: CommentAuthor;
  /** ISO datetime, timestamp or Date. */
  createdAt: string | number | Date;
  body: string;
  edited?: boolean;
  reactions?: CommentReaction[];
  /** One level: replies have no replies. */
  replies?: CommentData[];
  /** Default: the author is the current user. */
  canEdit?: boolean;
  canDelete?: boolean;
}

export interface CommentLabels {
  reply: string;
  edit: string;
  delete: string;
  save: string;
  cancel: string;
  send: string;
  edited: string;
  more: string;
  react: string;
  placeholder: string;
  replyPlaceholder: string;
  replies: (n: number) => string;
  empty: string;
  shortcut: string;
}

export const COMMENT_LABELS: CommentLabels = {
  reply: "Reply",
  edit: "Edit",
  delete: "Delete",
  save: "Save",
  cancel: "Cancel",
  send: "Send",
  edited: "edited",
  more: "More actions",
  react: "Add a reaction",
  placeholder: "Write a comment…",
  replyPlaceholder: "Write a reply…",
  replies: (n) => `${n} ${n === 1 ? "reply" : "replies"}`,
  empty: "No comments yet. Start the conversation.",
  shortcut: "⌘ Enter to send",
};

export const DEFAULT_REACTIONS = ["👍", "🎉", "❤️", "👀", "🚀", "😄"];

const toDate = (v: string | number | Date) => (v instanceof Date ? v : new Date(v));

/** "just now", "5 min ago", "3 h ago", "yesterday", then a date. */
export function commentTime(d: Date, now: Date): string {
  const s = Math.max(0, (now.getTime() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 2 * 86_400) return "yesterday";
  return d.toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

const isMine = (c: CommentData, me?: CommentAuthor) =>
  !!me && (c.author.id && me.id ? c.author.id === me.id : c.author.name === me.name);

/* ── composer ──────────────────────────────────────────────────────────── */

export interface CommentComposerProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "onChange"> {
  /** Called with the trimmed text; the field clears after. */
  onSubmit: (body: string) => void;
  onCancel?: () => void;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  /** The send button's text; default an icon. */
  submitLabel?: string;
  autoFocus?: boolean;
  /** Shown before the field (your avatar). */
  avatar?: React.ReactNode;
  disabled?: boolean;
  labels?: Partial<CommentLabels>;
}

/** A textarea with a send button: ⌘/Ctrl + Enter sends, Esc cancels. */
function CommentComposer({
  onSubmit,
  onCancel,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  placeholder,
  submitLabel,
  autoFocus,
  avatar,
  disabled,
  labels,
  className,
  ...props
}: CommentComposerProps) {
  const t = { ...COMMENT_LABELS, ...labels };
  const [inner, setInner] = React.useState(defaultValue);
  const value = valueProp ?? inner;
  const setValue = (v: string) => {
    setInner(v);
    onValueChange?.(v);
  };
  const submit = () => {
    const body = value.trim();
    if (!body || disabled) return;
    onSubmit(body);
    setValue("");
  };
  return (
    <form
      data-slot="comment-composer"
      className={cn("flex items-start gap-3", className)}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      {...props}
    >
      {avatar}
      <InputGroup className="min-w-0 flex-1">
        <InputGroupTextarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder ?? t.placeholder}
          aria-label={placeholder ?? t.placeholder}
          autoFocus={autoFocus}
          disabled={disabled}
          rows={2}
          className="min-h-16 text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              submit();
            } else if (e.key === "Escape" && onCancel) {
              e.preventDefault();
              onCancel();
            }
          }}
        />
        <InputGroupAddon align="block-end" className="justify-between">
          <span className="text-xs text-muted-foreground max-sm:hidden">{t.shortcut}</span>
          <span className="ml-auto flex items-center gap-1">
            {onCancel && (
              <InputGroupButton size="sm" onClick={onCancel}>
                {t.cancel}
              </InputGroupButton>
            )}
            <InputGroupButton
              type="submit"
              variant="default"
              size={submitLabel ? "sm" : "icon-xs"}
              disabled={!value.trim() || disabled}
              aria-label={submitLabel ?? t.send}
            >
              {submitLabel ?? <Send />}
            </InputGroupButton>
          </span>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}

/* ── reactions ─────────────────────────────────────────────────────────── */

export interface CommentReactionsProps extends React.ComponentProps<"div"> {
  reactions: readonly CommentReaction[];
  onReact: (emoji: string) => void;
  /** The picker's choices. */
  choices?: readonly string[];
  labels?: Partial<CommentLabels>;
}

/** The reaction chips (click toggles yours) and a picker to add one. */
function CommentReactions({
  reactions,
  onReact,
  choices = DEFAULT_REACTIONS,
  labels,
  className,
  ...props
}: CommentReactionsProps) {
  const t = { ...COMMENT_LABELS, ...labels };
  const [open, setOpen] = React.useState(false);
  return (
    <div data-slot="comment-reactions" className={cn("flex flex-wrap items-center gap-1", className)} {...props}>
      {reactions
        .filter((r) => r.count > 0)
        .map((r) => (
          <button
            key={r.emoji}
            type="button"
            aria-pressed={!!r.reacted}
            aria-label={`${r.emoji} ${r.count}`}
            onClick={() => onReact(r.emoji)}
            data-slot="comment-reaction"
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-pill border px-2 text-xs tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
              r.reacted
                ? "border-primary/40 bg-primary/10 text-foreground"
                : "border-line bg-transparent text-muted-foreground hover:bg-accent",
            )}
          >
            <span aria-hidden>{r.emoji}</span>
            <span aria-hidden>{r.count}</span>
          </button>
        ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon-xs" aria-label={t.react} className="rounded-pill text-muted-foreground">
            <Smile />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="flex w-auto gap-0.5 p-1">
          {choices.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                onReact(e);
                setOpen(false);
              }}
              className="flex size-8 items-center justify-center rounded-sm text-base outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {e}
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}

/* ── one comment ───────────────────────────────────────────────────────── */

export interface CommentProps extends Omit<React.ComponentProps<"article">, "onReset"> {
  comment: CommentData;
  currentUser?: CommentAuthor;
  now?: Date;
  /** Shows a Reply button; replies are one level deep. */
  onReply?: () => void;
  onEdit?: (body: string) => void;
  onDelete?: () => void;
  onReact?: (emoji: string) => void;
  reactionChoices?: readonly string[];
  renderBody?: (body: string) => React.ReactNode;
  /** Tighter spacing for compact sidebars and drawers. Default `false`. */
  compact?: boolean;
  /** Visual framing: `"default"` (flat) or `"card"` (subtle raised panel per comment). Default `"default"`. */
  variant?: "default" | "card";
  /** Material effect modifier (applied to `"card"` variant surfaces). Default `"inherit"`. */
  effect?: EffectProp;
  labels?: Partial<CommentLabels>;
  /** Under the body: the replies and the reply composer. */
  children?: React.ReactNode;
}

function Comment({
  comment: c,
  currentUser,
  now = new Date(),
  onReply,
  onEdit,
  onDelete,
  onReact,
  reactionChoices,
  renderBody,
  compact = false,
  variant = "default",
  effect = "inherit",
  labels,
  className,
  children,
  ...props
}: CommentProps) {
  const t = { ...COMMENT_LABELS, ...labels };
  const [editing, setEditing] = React.useState(false);
  const mine = isMine(c, currentUser);
  const canEdit = !!onEdit && (c.canEdit ?? mine);
  const canDelete = !!onDelete && (c.canDelete ?? mine);
  const when = toDate(c.createdAt);
  return (
    <article
      data-slot="comment"
      data-mine={mine || undefined}
      data-variant={variant}
      data-compact={compact || undefined}
      aria-label={`${c.author.name}, ${commentTime(when, now)}`}
      {...(variant === "card" ? effectProps(effect) : {})}
      className={cn(
        "group/comment flex transition-colors duration-fast ease-standard",
        compact ? "gap-2.5" : "gap-3",
        variant === "card" &&
          cn(
            "rounded-(--card-radius) border border-line bg-surface-raised surface-raised shadow-(--card-shadow)",
            compact ? "p-2.5" : "p-3.5",
            effectClass(effect),
          ),
        className,
      )}
      {...props}
    >
      <Avatar size="sm" className="mt-0.5">
        {c.author.src && <AvatarImage src={c.author.src} alt="" />}
        <AvatarFallback className="bg-secondary text-[0.6rem] font-medium text-secondary-foreground group-data-[size=sm]/avatar:text-[0.6rem]">
          {initials(c.author.name)}
        </AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <header data-slot="comment-header" className="flex min-h-6 items-center gap-2">
          <span className="truncate text-sm font-medium">{c.author.name}</span>
          <time
            dateTime={when.toISOString()}
            title={when.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
            className="shrink-0 text-xs text-muted-foreground"
          >
            {commentTime(when, now)}
          </time>
          {c.edited && <span className="text-xs text-muted-foreground">· {t.edited}</span>}
          {(canEdit || canDelete) && !editing && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t.more}
                  data-slot="comment-menu"
                  className="ml-auto text-muted-foreground opacity-0 group-hover/comment:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
                >
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36">
                {canEdit && (
                  <DropdownMenuItem onSelect={() => setEditing(true)}>
                    <Pencil /> {t.edit}
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                    <Trash2 /> {t.delete}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </header>
        {editing ? (
          <CommentComposer
            defaultValue={c.body}
            autoFocus
            submitLabel={t.save}
            labels={labels}
            onCancel={() => setEditing(false)}
            onSubmit={(body) => {
              onEdit?.(body);
              setEditing(false);
            }}
          />
        ) : (
          <div data-slot="comment-body" className="text-sm leading-relaxed break-words whitespace-pre-wrap">
            {renderBody ? renderBody(c.body) : c.body}
          </div>
        )}
        {(onReact || onReply) && !editing && (
          <div data-slot="comment-actions" className="flex flex-wrap items-center gap-1">
            {onReact && (
              <CommentReactions
                reactions={c.reactions ?? []}
                onReact={onReact}
                choices={reactionChoices}
                labels={labels}
              />
            )}
            {onReply && (
              <Button variant="ghost" size="xs" onClick={onReply} className="text-muted-foreground">
                <Reply /> {t.reply}
              </Button>
            )}
          </div>
        )}
        {children}
      </div>
    </article>
  );
}

/* ── thread ────────────────────────────────────────────────────────────── */

export interface CommentThreadProps extends Omit<React.ComponentProps<"section">, "onReset"> {
  comments: readonly CommentData[];
  /** Who is writing: their comments get the edit / delete menu. */
  currentUser?: CommentAuthor;
  /** A new top-level comment. Without it, no composer at the bottom. */
  onAdd?: (body: string) => void;
  /** A reply to a top-level comment. Without it, no Reply buttons. */
  onReply?: (parentId: string, body: string) => void;
  onEdit?: (id: string, body: string) => void;
  onDelete?: (id: string) => void;
  /** Toggle the current user's reaction. Without it, no reactions. */
  onReact?: (id: string, emoji: string) => void;
  reactionChoices?: readonly string[];
  renderBody?: (body: string) => React.ReactNode;
  now?: Date;
  /** Shown when there are no comments. */
  empty?: React.ReactNode;
  /** Tighter spacing for compact layouts. Default `false`. */
  compact?: boolean;
  /** Visual framing: `"default"` (flat thread) or `"card"` (raised cards). Default `"default"`. */
  variant?: "default" | "card";
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  labels?: Partial<CommentLabels>;
}

function CommentThread({
  comments,
  currentUser,
  onAdd,
  onReply,
  onEdit,
  onDelete,
  onReact,
  reactionChoices,
  renderBody,
  now: nowProp,
  empty,
  compact = false,
  variant = "default",
  effect = "inherit",
  labels,
  className,
  ...props
}: CommentThreadProps) {
  const t = { ...COMMENT_LABELS, ...labels };
  const now = nowProp ?? new Date();
  const [replyTo, setReplyTo] = React.useState<string | null>(null);
  const me = currentUser ? (
    <Avatar size="sm" className="mt-1">
      {currentUser.src && <AvatarImage src={currentUser.src} alt="" />}
      <AvatarFallback className="bg-secondary text-[0.6rem] font-medium text-secondary-foreground group-data-[size=sm]/avatar:text-[0.6rem]">
        {initials(currentUser.name)}
      </AvatarFallback>
    </Avatar>
  ) : undefined;
  const one = (c: CommentData, parent?: CommentData) => (
    <Comment
      key={c.id}
      comment={c}
      currentUser={currentUser}
      now={now}
      labels={labels}
      renderBody={renderBody}
      reactionChoices={reactionChoices}
      compact={compact}
      variant={parent ? "default" : variant}
      effect={effect}
      onReply={onReply ? () => setReplyTo(parent?.id ?? c.id) : undefined}
      onEdit={onEdit ? (body) => onEdit(c.id, body) : undefined}
      onDelete={onDelete ? () => onDelete(c.id) : undefined}
      onReact={onReact ? (e) => onReact(c.id, e) : undefined}
    >
      {!parent && ((c.replies?.length ?? 0) > 0 || replyTo === c.id) && (
        <div data-slot="comment-replies" className="mt-2 flex flex-col gap-4 border-l border-line pl-4">
          {c.replies?.map((r) => one(r, c))}
          {replyTo === c.id && onReply && (
            <CommentComposer
              autoFocus
              avatar={me}
              labels={labels}
              placeholder={t.replyPlaceholder}
              onCancel={() => setReplyTo(null)}
              onSubmit={(body) => {
                onReply(c.id, body);
                setReplyTo(null);
              }}
            />
          )}
        </div>
      )}
    </Comment>
  );
  return (
    <section
      data-slot="comment-thread"
      data-variant={variant}
      data-compact={compact || undefined}
      className={cn("flex flex-col", compact ? "gap-3" : "gap-5", className)}
      {...props}
    >
      {comments.length === 0
        ? (empty ?? <p className="py-2 text-sm text-muted-foreground">{t.empty}</p>)
        : comments.map((c) => one(c))}
      {onAdd && <CommentComposer avatar={me} labels={labels} onSubmit={onAdd} />}
    </section>
  );
}

export { Comment, CommentComposer, CommentReactions, CommentThread };
