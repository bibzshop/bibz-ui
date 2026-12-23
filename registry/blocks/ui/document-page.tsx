"use client";

/**
 * Document page — a page to write in: breadcrumb, cover, icon, editable title, authors
 * and tags, a block editor body, a live outline of the headings, and a save
 * status. The outline marks the section on screen; it is not `table-of-contents`
 * because that one writes ids on the headings, which the editor owns and redraws.
 * Props: `doc` (`DocumentPageDoc`), `users` (for `@`), `onSave(doc)`
 * (called a moment after the last change), `onShare` (the Share button; hidden
 * without it), `outline` (show the outline).
 *
 *   <DocumentPage doc={doc} users={team} onSave={(d) => api.save(d)} />
 */
import * as React from "react";

import { Avatar, AvatarFallback, AvatarGroup } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { Button } from "@/registry/base/ui/button";
import { Picture } from "@/registry/base/ui/picture";
import { SCENES } from "@/registry/blocks/lib/scenes";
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
  /** A picture across the top of the page. */
  cover?: string;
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
  cover: SCENES.trail,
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

/** The headings of the document, live, the one being read marked; a click scrolls to one. */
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
  const [active, setActive] = React.useState(0);
  React.useEffect(() => {
    if (!editor || !headings.length) return;
    let frame = 0;
    // The last heading above the upper third of the screen is the section being read.
    const read = () => {
      frame = 0;
      const line = window.innerHeight / 3;
      let current = 0;
      headings.forEach((h, i) => {
        const node = editor.view.nodeDOM(h.pos);
        if (node instanceof HTMLElement && node.getBoundingClientRect().top <= line) current = i;
      });
      setActive(current);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [editor, headings]);
  if (!headings.length) return null;
  const top = Math.min(...headings.map((h) => h.level));
  return (
    <nav aria-label="Outline" data-slot="document-outline" className={cn("text-sm", className)}>
      <p className="mb-1.5 pl-3 text-xs text-muted-foreground">On this page</p>
      <div className="relative flex flex-col border-s border-line">
        <SelectionMark
          active="[aria-current]"
          className="before:absolute before:inset-y-1 before:-start-px before:w-0.5 before:rounded-(--underline-radius) before:bg-(--underline-fill)"
        />
        {headings.map((h, i) => (
          <button
            key={h.pos}
            type="button"
            aria-current={i === active ? "location" : undefined}
            onClick={() => {
              if (!editor) return;
              editor
                .chain()
                .focus()
                .setTextSelection(h.pos + 1)
                .run();
              (editor.view.nodeDOM(h.pos) as HTMLElement | null)?.scrollIntoView?.({
                behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                block: "center",
              });
            }}
            className="relative truncate py-1 pr-2 text-left text-muted-foreground outline-none transition-colors duration-fast hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current]:text-foreground"
            style={{ paddingLeft: `${(h.level - top) * 0.75 + 0.75}rem` }}
          >
            {h.text}
          </button>
        ))}
      </div>
    </nav>
  );
}

export interface DocumentPageProps extends React.ComponentProps<"div"> {
  doc?: DocumentPageDoc;
  users?: MentionUser[];
  onSave?: (doc: DocumentPageDoc) => void | Promise<void>;
  /** The Share button; without it the button is not shown. */
  onShare?: (doc: DocumentPageDoc) => void;
  /** Show the outline beside the page (wide screens). Default true. */
  outline?: boolean;
}

function DocumentPage({
  doc = DEFAULT_DOC,
  users = TEAM,
  onSave,
  onShare,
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
              {/* On a phone the title is right below: the path keeps the room. */}
              {i > 0 && (
                <ChevronRight
                  aria-hidden
                  className={cn("size-3.5 shrink-0", i === all.length - 1 && "max-sm:hidden")}
                />
              )}
              <span
                className={cn("truncate", i === all.length - 1 && all.length > 1 && "text-foreground max-sm:hidden")}
              >
                {p}
              </span>
            </React.Fragment>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <span aria-live="polite" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {status === "saving" ? (
              <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" />
            ) : (
              <Check className="size-3.5" />
            )}
            {status === "saving" ? "Saving…" : "Saved"}
          </span>
          {onShare && (
            <Button variant="outline" size="sm" onClick={() => onShare(latest.current)}>
              <Share2 />
              Share
            </Button>
          )}
        </div>
      </header>

      {doc.cover && (
        <Picture src={doc.cover} alt="" className="h-40 w-full sm:h-56 dark:brightness-[.82]" imageClassName="h-full" />
      )}

      <BlockEditor
        defaultValue={doc.body}
        users={users}
        onValueChange={(body: RichTextValue) => schedule({ body: String(body) })}
        className="grid gap-x-10 lg:grid-cols-[minmax(0,1fr)_12rem]"
        contentClassName="lg:col-start-1 max-sm:pl-0"
      >
        <div
          className={cn(
            "relative flex flex-col gap-3 pb-4 pl-14 max-sm:pl-0 lg:col-start-1",
            doc.cover && doc.icon ? "-mt-7" : "pt-6",
          )}
        >
          {doc.icon && (
            <span className="w-fit text-6xl leading-none" role="img" aria-label="Page icon">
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
            className="field-sizing-content resize-none bg-transparent type-display text-4xl leading-tight font-heading outline-none max-sm:text-3xl placeholder:text-muted-foreground"
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
            {doc.authors && (
              <span className="flex items-center gap-2">
                <AvatarGroup size="sm">
                  {doc.authors.map((a) => (
                    <Avatar key={a.id}>
                      <AvatarFallback className="text-2xs">{initials(a.name)}</AvatarFallback>
                    </Avatar>
                  ))}
                </AvatarGroup>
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

export { DocumentOutline, DocumentPage };
