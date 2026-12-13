"use client";

/**
 * Rich comment thread — a discussion with rich text: each comment rendered by
 * RichTextViewer (mentions, code, emoji), reactions, one level of replies
 * written in an inline EditorComposer, resolve, and a composer at the bottom.
 * Props: `comments` (`RichComment[]`, initial), `currentUser`, `users` (for
 * `@`), `title`, `onCommentsChange(comments)`.
 *
 *   <RichCommentThread comments={thread} currentUser={me} users={team} />
 */
import * as React from "react";

import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { CircleCheck, MessageSquareReply, Smile } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { EditorComposer } from "@/registry/editor/ui/editor-composer";
import { codeBlockExtension } from "@/registry/editor/ui/editor-code-block";
import type { MentionUser } from "@/registry/editor/ui/editor-mention";
import { mentionExtension } from "@/registry/editor/ui/editor-mention";
import { RichTextViewer } from "@/registry/editor/ui/rich-text-viewer";

export interface RichComment {
  id: string;
  author: MentionUser;
  /** HTML from the composer. */
  body: string;
  createdAt: string;
  reactions?: Record<string, string[]>;
  replies?: RichComment[];
}

const TEAM: MentionUser[] = [
  { id: "u1", name: "Ada Lovelace", hint: "@ada" },
  { id: "u2", name: "Grace Hopper", hint: "@grace" },
  { id: "u3", name: "Alan Turing", hint: "@alan" },
];

const THREAD: RichComment[] = [
  {
    id: "c1",
    author: TEAM[1]!,
    createdAt: "Yesterday, 16:12",
    body: `<p>The retry loop in <code>sync.ts</code> never backs off. Something like this?</p><pre><code class="language-typescript">const delay = Math.min(30_000, 2 ** attempt * 250);</code></pre>`,
    reactions: { "👍": ["u1", "u3"], "🚀": ["u3"] },
    replies: [
      {
        id: "c2",
        author: TEAM[0]!,
        createdAt: "Yesterday, 16:40",
        body: `<p>Agreed — and add jitter. <span data-type="mention" data-id="u3" data-label="Alan Turing"></span> can you check the cap?</p>`,
      },
    ],
  },
  {
    id: "c3",
    author: TEAM[2]!,
    createdAt: "Today, 09:05",
    body: "<p><strong>30 s</strong> is fine for the cap. I'll pair on it after stand-up ☕</p>",
  },
];

const QUICK_REACTIONS = ["👍", "🎉", "❤️", "🚀", "👀"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("");

let seq = 0;
const nextId = () => `c-new-${++seq}`;

export interface RichCommentThreadProps extends Omit<React.ComponentProps<"section">, "title"> {
  comments?: RichComment[];
  currentUser?: MentionUser;
  users?: MentionUser[];
  title?: React.ReactNode;
  onCommentsChange?: (comments: RichComment[]) => void;
}

function RichCommentThread({
  comments: initial = THREAD,
  currentUser = TEAM[0]!,
  users = TEAM,
  title = "Discussion",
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

  const make = (body: string): RichComment => ({ id: nextId(), author: currentUser, body, createdAt: "Just now" });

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

  const renderComment = (c: RichComment, depth: number) => (
    <li key={c.id} data-slot="rich-comment" className="flex gap-3">
      <Avatar className="size-8 shrink-0">
        <AvatarFallback className="text-xs">{initials(c.author.name)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-baseline gap-2 text-sm">
          <span className="font-medium">{c.author.name}</span>
          <span className="text-xs text-muted-foreground">{c.createdAt}</span>
        </div>
        <RichTextViewer value={c.body} extensions={viewerExtensions} className="text-sm [&_.bibz-prose]:text-sm" />
        <div className="flex flex-wrap items-center gap-1">
          {Object.entries(c.reactions ?? {}).map(([emoji, who]) => (
            <button
              key={emoji}
              type="button"
              aria-pressed={who.includes(currentUser.id)}
              onClick={() => react(c.id, emoji)}
              className="flex h-6 items-center gap-1 rounded-(--shape-pill) border border-line px-2 text-xs transition-colors duration-fast hover:bg-fill-hover aria-pressed:border-primary/40 aria-pressed:bg-primary/10"
            >
              <span>{emoji}</span>
              <span className="tabular-nums text-muted-foreground">{who.length}</span>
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
        "mx-auto flex w-full max-w-2xl flex-col gap-5 rounded-(--card-radius) border border-line bg-card surface-card p-5 text-card-foreground shadow-(--card-shadow)",
        className,
      )}
      {...props}
    >
      <header className="flex items-center justify-between gap-3">
        <h2 className="type-display text-base font-semibold">
          {title} <span className="text-sm font-normal text-muted-foreground">· {comments.length}</span>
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
          placeholder="Add a comment… @ to mention, Enter to send"
          onSubmit={(html) => update((list) => [...list, make(String(html))])}
        />
      )}
    </section>
  );
}

function ReactionPicker({ onPick }: { onPick: (emoji: string) => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <span className="relative flex items-center">
      <button
        type="button"
        aria-label="Add a reaction"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex size-6 items-center justify-center rounded-(--shape-pill) text-muted-foreground transition-colors duration-fast hover:bg-fill-hover hover:text-foreground [&_svg]:size-3.5"
      >
        <Smile />
      </button>
      {open && (
        <span className="flex items-center gap-0.5 pl-1 animate-in fade-in-0 slide-in-from-left-1 duration-fast">
          {QUICK_REACTIONS.map((e) => (
            <button
              key={e}
              type="button"
              aria-label={`React ${e}`}
              onClick={() => {
                onPick(e);
                setOpen(false);
              }}
              className="flex size-6 items-center justify-center rounded-(--shape-pill) text-sm hover:bg-fill-hover"
            >
              {e}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}

export { RichCommentThread };
