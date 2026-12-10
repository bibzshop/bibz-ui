"use client";

/**
 * Document page — a Notion-like page: breadcrumb, icon, editable title, authors
 * and tags, a block editor body, a live outline of the headings, and a save
 * status. Props: `doc` (`DocumentPageDoc`), `users` (for `@`), `onSave(doc)`
 * (called a moment after the last change), `outline` (show the outline).
 *
 *   <DocumentPage doc={doc} users={team} onSave={(d) => api.save(d)} />
 */
import * as React from "react";

import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Check, ChevronRight, LoaderCircle, Share2 } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { BlockEditor } from "@/registry/editor/ui/block-editor";
import type { MentionUser } from "@/registry/editor/ui/editor-mention";
import {
  type RichTextValue,
  useEditorSelector,
  useRichTextEditor,
} from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export interface DocumentPageDoc {
  id: string;
  icon?: string;
  title: string;
  /** HTML written by the block editor. */
  body: string;
  path?: string[];
  authors?: MentionUser[];
  tags?: string[];
  updatedAt?: string;
}

const DEFAULT_DOC: DocumentPageDoc = {
  id: "doc-1",
  icon: "🧭",
  title: "Engineering onboarding",
  path: ["Handbook", "Engineering"],
  authors: [
    { id: "u1", name: "Ada Lovelace" },
    { id: "u2", name: "Grace Hopper" },
  ],
  tags: ["handbook", "onboarding"],
  updatedAt: "Edited 2 hours ago",
  body: `<p>Welcome aboard! This page gets you from a laptop to your first merged pull request. Ping <span data-type="mention" data-id="u2" data-label="Grace Hopper"></span> if anything is unclear.</p>
<div data-callout="tip"><p>Type <code>/</code> anywhere to add a block, or select text to format it.</p></div>
<h2>Day one</h2>
<ul data-type="taskList">
<li data-type="taskItem" data-checked="true"><p>Get your laptop and accounts</p></li>
<li data-type="taskItem" data-checked="false"><p>Clone the monorepo and run the tests</p></li>
<li data-type="taskItem" data-checked="false"><p>Pick a <em>good first issue</em></p></li>
</ul>
<h2>Set up the repository</h2>
<pre><code class="language-bash">git clone git@example.com:acme/monorepo.git
cd monorepo &amp;&amp; pnpm install &amp;&amp; pnpm test</code></pre>
<h2>Who to ask</h2>
<table><tbody>
<tr><th><p>Topic</p></th><th><p>Person</p></th></tr>
<tr><td><p>Infrastructure</p></td><td><p>Ada</p></td></tr>
<tr><td><p>Front end</p></td><td><p>Grace</p></td></tr>
</tbody></table>
<h3>Rituals</h3>
<p>Stand-up at 10:00, demo every other Friday.</p>`,
};

const TEAM: MentionUser[] = [
  { id: "u1", name: "Ada Lovelace", hint: "Engineering" },
  { id: "u2", name: "Grace Hopper", hint: "Front end" },
  { id: "u3", name: "Alan Turing", hint: "Research" },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("");

/** The headings of the document, live; a click scrolls to one. */
function DocumentOutline({ className }: { className?: string }) {
  const editor = useRichTextEditor();
  const headings = useEditorSelector((e) => {
    const out: { level: number; text: string; pos: number }[] = [];
    e.state.doc.descendants((node, pos) => {
      if (node.type.name === "heading" && node.textContent)
        out.push({ level: node.attrs.level, text: node.textContent, pos });
      return node.isBlock && node.type.name !== "heading";
    });
    return out;
  }, []);
  if (!headings.length) return null;
  return (
    <nav aria-label="Outline" data-slot="document-outline" className={cn("flex flex-col gap-0.5 text-sm", className)}>
      <p className="mb-1 text-xs font-medium text-muted-foreground">On this page</p>
      {headings.map((h) => (
        <button
          key={h.pos}
          type="button"
          onClick={() => {
            if (!editor) return;
            editor
              .chain()
              .focus()
              .setTextSelection(h.pos + 1)
              .run();
            (editor.view.nodeDOM(h.pos) as HTMLElement | null)?.scrollIntoView?.({
              behavior: "smooth",
              block: "center",
            });
          }}
          className="truncate rounded-sm px-2 py-1 text-left text-muted-foreground transition-colors duration-fast hover:bg-fill-hover hover:text-foreground"
          style={{ paddingLeft: `${(h.level - 1) * 0.75 + 0.5}rem` }}
        >
          {h.text}
        </button>
      ))}
    </nav>
  );
}

export interface DocumentPageProps extends React.ComponentProps<"div"> {
  doc?: DocumentPageDoc;
  users?: MentionUser[];
  onSave?: (doc: DocumentPageDoc) => void | Promise<void>;
  /** Show the outline beside the page (wide screens). Default true. */
  outline?: boolean;
}

function DocumentPage({
  doc = DEFAULT_DOC,
  users = TEAM,
  onSave,
  outline = true,
  className,
  ...props
}: DocumentPageProps) {
  const [title, setTitle] = React.useState(doc.title);
  const [status, setStatus] = React.useState<"saved" | "saving">("saved");
  const latest = React.useRef({ ...doc });
  const timer = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const schedule = (patch: Partial<DocumentPageDoc>) => {
    latest.current = { ...latest.current, ...patch };
    setStatus("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      await onSave?.(latest.current);
      setStatus("saved");
    }, 800);
  };

  return (
    <div data-slot="document-page" className={cn("mx-auto w-full max-w-5xl", className)} {...props}>
      <header className="flex items-center justify-between gap-3 py-3">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm text-muted-foreground">
          {[...(doc.path ?? []), title || "Untitled"].map((p, i, all) => (
            <React.Fragment key={`${p}-${i}`}>
              <span className={cn("truncate", i === all.length - 1 && "text-foreground")}>{p}</span>
              {i < all.length - 1 && <ChevronRight className="size-3.5 shrink-0" />}
            </React.Fragment>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <span aria-live="polite" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {status === "saving" ? <LoaderCircle className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
            {status === "saving" ? "Saving…" : "Saved"}
          </span>
          <Button variant="outline" size="sm">
            <Share2 />
            Share
          </Button>
        </div>
      </header>

      <BlockEditor
        defaultValue={doc.body}
        users={users}
        onValueChange={(body: RichTextValue) => schedule({ body: String(body) })}
        className="grid gap-x-10 lg:grid-cols-[minmax(0,1fr)_12rem]"
        contentClassName="lg:col-start-1"
      >
        <div className="flex flex-col gap-3 pt-6 pb-4 pl-14 lg:col-start-1">
          {doc.icon && (
            <span className="text-5xl leading-none" role="img" aria-label="Page icon">
              {doc.icon}
            </span>
          )}
          <textarea
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              schedule({ title: e.target.value });
            }}
            rows={1}
            placeholder="Untitled"
            aria-label="Title"
            className="field-sizing-content resize-none bg-transparent type-display text-4xl leading-tight font-semibold outline-none placeholder:text-muted-foreground"
          />
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            {doc.authors && (
              <span className="flex items-center gap-2">
                <span className="flex -space-x-1.5">
                  {doc.authors.map((a) => (
                    <Avatar key={a.id} className="size-6 ring-2 ring-background">
                      <AvatarFallback className="text-[0.6rem]">{initials(a.name)}</AvatarFallback>
                    </Avatar>
                  ))}
                </span>
                {doc.authors.map((a) => a.name).join(", ")}
              </span>
            )}
            {doc.updatedAt && <span>{doc.updatedAt}</span>}
            {doc.tags?.map((t) => (
              <Badge key={t} variant="secondary">
                {t}
              </Badge>
            ))}
          </div>
        </div>
        {outline && (
          <aside className="hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block">
            <DocumentOutline className="sticky top-6 pt-32" />
          </aside>
        )}
      </BlockEditor>
    </div>
  );
}

export { DocumentPage, DocumentOutline };
