"use client";

/**
 * Rich comment thread — a discussion with rich text: each comment rendered by
 * RichTextViewer (mentions, code, emoji), reactions, one level of replies
 * written in an inline EditorComposer, resolve, and a composer at the bottom.
 * Props: `comments` (`RichComment[]`, initial), `currentUser`, `users` (for
 * `@`), `title`, `locale` (dates, default `"en-US"`), `onCommentsChange(comments)`.
 * `createdAt` is an ISO date, written as "2 hours ago"; any other text is shown as is.
 *
 *   <RichCommentThread comments={thread} currentUser={me} users={team} />
 */
import * as React from "react";

import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { RelativeTime } from "@/registry/base/ui/relative-time";
import { personInitials, personTone } from "@/registry/blocks/lib/person-tone";
import { CircleCheck, MessageSquareReply, Smile } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { codeBlockExtension } from "@/registry/editor/ui/editor-code-block";
import { EditorComposer } from "@/registry/editor/ui/editor-composer";
import type { MentionUser } from "@/registry/editor/ui/editor-mention";
import { mentionExtension } from "@/registry/editor/ui/editor-mention";
import { RichTextViewer } from "@/registry/editor/ui/rich-text-viewer";

export interface RichComment {
  id: string;
  author: MentionUser;
  /** HTML from the composer. */
  body: string;
  /** ISO date (shown relative to now), or any text to show as is. */
  createdAt: string;
  reactions?: Record<string, string[]>;
  replies?: RichComment[];
}

const TEAM: MentionUser[] = [
  { id: "u1", name: "Ada Lovelace", hint: "@ada" },
  { id: "u2", name: "Grace Hopper", hint: "@grace" },
  { id: "u3", name: "Alan Turing", hint: "@alan" },
];

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

const THREAD: RichComment[] = [
  {
    id: "c1",
    author: TEAM[1]!,
    createdAt: hoursAgo(26),
    body: `<p>The retry loop in <code>sync.ts</code> never backs off. Something like this?</p><pre><code class="language-typescript">const delay = Math.min(30_000, 2 ** attempt * 250);</code></pre>`,
    reactions: { "👍": ["u1", "u3"], "🚀": ["u3"] },
    replies: [
      {
        id: "c2",
        author: TEAM[0]!,
        createdAt: hoursAgo(25),
        body: `<p>Agreed, and add jitter. <span data-type="mention" data-id="u3" data-label="Alan Turing"></span> can you check the cap?</p>`,
      },
    ],
  },
  {
    id: "c3",
    author: TEAM[2]!,
    createdAt: hoursAgo(2),
    body: "<p><strong>30 s</strong> is fine for the cap. I'll pair on it after stand-up ☕</p>",
  },
];

const QUICK_REACTIONS = ["👍", "🎉", "❤️", "🚀", "👀"];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

/** Every chip under a comment is one height, one shape, and answers the press. */
const chip =
  "press flex h-6 items-center rounded-pill text-xs outline-none transition-colors duration-fast hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50";

// `randomUUID` only exists on https and localhost.
const nextId = () => `c-${crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-")}`;

export interface RichCommentThreadProps extends Omit<React.ComponentProps<"section">, "title"> {
  comments?: RichComment[];
  currentUser?: MentionUser;
  users?: MentionUser[];
  title?: React.ReactNode;
  /** Language of the dates. */
  locale?: string;
  onCommentsChange?: (comments: RichComment[]) => void;
}

function RichCommentThread({
  comments: initial = THREAD,
  currentUser = TEAM[0]!,
  users = TEAM,
  title = "Discussion",
  locale = "en-US",
  onCommentsChange,
  className,
  ...props
}: RichCommentThreadProps) {
  const [comments, setComments] = React.useState(initial);
  const [replyTo, setReplyTo] = React.useState<string | null>(null);
  const [resolved, setResolved] = React.useState(false);
  // The viewers know mentions and code; they are read-only, so the users list is not needed.
  const viewerExtensions = React.useMemo(() => [mentionExtension(), codeBlockExtension()], []);

  // `next` is computed outside the state updater, so onCommentsChange runs once (StrictMode calls updaters twice).
  const latest = React.useRef(comments);
  latest.current = comments;
  const update = (fn: (c: RichComment[]) => RichComment[]) => {
    const next = fn(latest.current);
    latest.current = next;
    setComments(next);
    onCommentsChange?.(next);
  };

  const make = (body: string): RichComment => ({
    id: nextId(),
    author: currentUser,
    body,
    createdAt: new Date().toISOString(),
  });

  const react = (id: string, emoji: string) =>
    update((list) =>
      list.map(function toggle(c): RichComment {
        if (c.id !== id) return { ...c, replies: c.replies?.map(toggle) };
        const who = c.reactions?.[emoji] ?? [];
        const mine = who.includes(currentUser.id);
        const nextWho = mine ? who.filter((u) => u !== currentUser.id) : [...who, currentUser.id];
        const reactions = { ...c.reactions, [emoji]: nextWho };
        if (!nextWho.length) delete reactions[emoji];
        return { ...c, reactions };
      }),
    );

  const count = comments.reduce((n, c) => n + 1 + (c.replies?.length ?? 0), 0);

  const renderComment = (c: RichComment, depth: number) => (
    <li key={c.id} data-slot="rich-comment" className="flex gap-3">
      <Avatar size={depth ? "sm" : "md"} className="shrink-0">
        <AvatarFallback className={personTone(c.author.name)}>{personInitials(c.author.name)}</AvatarFallback>
      </Avatar>
      <div className={cn("flex min-w-0 flex-1 flex-col gap-1.5", depth ? "pt-0.5" : "pt-1")}>
        <div className="flex items-baseline gap-2 text-sm">
          <span className="font-medium">{c.author.name}</span>
          {ISO_DATE.test(c.createdAt) ? (
            <RelativeTime date={c.createdAt} locale={locale} maxDays={7} className="text-xs text-muted-foreground" />
          ) : (
            <span className="text-xs text-muted-foreground">{c.createdAt}</span>
          )}
        </div>
        <RichTextViewer value={c.body} extensions={viewerExtensions} className="text-sm [&_.bibz-prose]:text-sm" />
        <div className="flex flex-wrap items-center gap-1">
          {Object.entries(c.reactions ?? {}).map(([emoji, who]) => (
            <button
              key={emoji}
              type="button"
              aria-pressed={who.includes(currentUser.id)}
              onClick={() => react(c.id, emoji)}
              className={cn(
                chip,
                "gap-1 border border-line px-2 text-muted-foreground aria-pressed:border-primary/40 aria-pressed:bg-primary/10 aria-pressed:text-foreground",
              )}
            >
              <span>{emoji}</span>
              <span className="tabular-nums">{who.length}</span>
            </button>
          ))}
          <ReactionPicker onPick={(e) => react(c.id, e)} />
          {depth === 0 && !resolved && (
            <Button variant="ghost" size="xs" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>
              <MessageSquareReply />
              Reply
            </Button>
          )}
        </div>
        {!!c.replies?.length && (
          <ul className="mt-2 flex flex-col gap-4">{c.replies.map((r) => renderComment(r, depth + 1))}</ul>
        )}
        {replyTo === c.id && (
          <EditorComposer
            users={users}
            autofocus="end"
            placeholder={`Reply to ${c.author.name}…`}
            className="mt-2"
            onSubmit={(html) => {
              update((list) =>
                list.map((x) => (x.id === c.id ? { ...x, replies: [...(x.replies ?? []), make(String(html))] } : x)),
              );
              setReplyTo(null);
            }}
          />
        )}
      </div>
    </li>
  );

  return (
    <section
      data-slot="rich-comment-thread"
      className={cn(
        "mx-auto flex w-full max-w-2xl flex-col gap-5 rounded-(--card-radius) border border-line bg-card surface-card p-5 max-sm:p-4 text-card-foreground shadow-(--card-shadow)",
        className,
      )}
      {...props}
    >
      <header className="flex items-center justify-between gap-3">
        <h2 className="type-display text-base">
          {title}
          <span className="ms-2 font-sans text-sm font-normal text-muted-foreground tabular-nums">
            {count} {count === 1 ? "comment" : "comments"}
          </span>
        </h2>
        {resolved ? (
          <Badge variant="secondary" className="gap-1">
            <CircleCheck />
            Resolved
          </Badge>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setResolved(true)}>
            <CircleCheck />
            Resolve
          </Button>
        )}
      </header>
      <ul className="flex flex-col gap-5">{comments.map((c) => renderComment(c, 0))}</ul>
      {resolved ? (
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setResolved(false)}>
          Reopen the discussion
        </Button>
      ) : (
        <EditorComposer
          users={users}
          placeholder="Add a comment, @ to mention"
          onSubmit={(html) => update((list) => [...list, make(String(html))])}
        />
      )}
    </section>
  );
}

function ReactionPicker({ onPick }: { onPick: (emoji: string) => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label="Add a reaction"
        className={cn(
          chip,
          "w-6 justify-center text-muted-foreground first:-ms-1.5 hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground [&_svg]:size-3.5",
        )}
      >
        <Smile />
      </PopoverTrigger>
      <PopoverContent side="top" align="start" aria-label="Reactions" className="flex w-auto gap-0.5 p-1">
        {QUICK_REACTIONS.map((e) => (
          <button
            key={e}
            type="button"
            aria-label={`React ${e}`}
            onClick={() => {
              onPick(e);
              setOpen(false);
            }}
            className={cn(chip, "size-8 justify-center text-base")}
          >
            {e}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

export { RichCommentThread };
