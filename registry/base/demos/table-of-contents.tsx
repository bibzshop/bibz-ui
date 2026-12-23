import * as React from "react";
import { TableOfContents } from "@/registry/base/ui/table-of-contents";

const SECTIONS = [
  { id: "toc-start", title: "Before you start", depth: 0 },
  { id: "toc-install", title: "Install", depth: 0 },
  { id: "toc-packages", title: "Packages", depth: 1 },
  { id: "toc-theme", title: "Add your theme", depth: 1 },
  { id: "toc-first", title: "Your first component", depth: 0 },
  { id: "toc-ship", title: "Ship it", depth: 0 },
];

const TEXT = [
  [
    "You need a React project and ten minutes. Nothing here changes the code you already have.",
    "If the project has no Tailwind yet, add it first: every component reads its colours and corners from there.",
  ],
  [
    "One command adds a component and what it needs. The files land in your project, and they are yours.",
    "Run it again later to compare your copy with the latest one. It never writes over a file you changed.",
  ],
  [
    "Each component names the packages it uses, and only those are installed.",
    "A dialog brings one, a chart brings two. A badge brings none.",
  ],
  [
    "Colours, corners and motion come from one set of tokens. Change them once and every component follows.",
    "Start from a style close to yours, then move the accent. The contrast is computed for you, in light and in dark.",
  ],
  [
    "Import a button, press it, tab to it. Hover, focus and disabled states are already there.",
    "Set asChild to turn your router's link into the same button.",
  ],
  [
    "Build as usual: only what a page imports ends up in its bundle.",
    "Before the first release, open the page with a keyboard only, then with reduced motion.",
  ],
];

export default function TableOfContentsDemo() {
  const scroller = React.useRef<HTMLDivElement>(null);
  return (
    <div className="grid h-[380px] w-full max-w-2xl overflow-hidden rounded-(--card-radius) border border-line bg-card text-left grid-cols-[1fr_8.5rem] sm:grid-cols-[1fr_12rem]">
      <div
        ref={scroller}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll container must be reachable with the keyboard.
        tabIndex={0}
        role="region"
        aria-label="Guide"
        className="overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        {SECTIONS.map((section, index) => {
          const Heading = section.depth ? "h4" : "h3";
          return (
            <section key={section.id} className="pb-9">
              <Heading
                id={section.id}
                className={section.depth ? "text-sm font-medium" : "type-display text-base font-heading"}
              >
                {section.title}
              </Heading>
              {TEXT[index]?.map((text) => (
                <p key={text} className="mt-2.5 text-sm leading-relaxed text-pretty text-muted-foreground">
                  {text}
                </p>
              ))}
            </section>
          );
        })}
      </div>
      <TableOfContents
        items={SECTIONS}
        root={scroller}
        updateHash={false}
        className="border-l border-line px-3 py-5 sm:px-5"
      />
    </div>
  );
}

function FromHeadings() {
  const article = React.useRef<HTMLElement>(null);
  return (
    <div className="flex w-full max-w-lg gap-8 text-left">
      <article ref={article} className="flex-1 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">Morning</h2>
        <p className="mt-1 mb-5">Coffee, then the longest task of the day.</p>
        <h3 className="font-medium text-foreground">Without the phone</h3>
        <p className="mt-1 mb-5">It stays in the hallway until ten.</p>
        <h2 className="text-base font-semibold text-foreground">Afternoon</h2>
        <p className="mt-1">Calls, mail, a walk.</p>
      </article>
      <TableOfContents target={article} updateHash={false} title={null} className="w-40 shrink-0" />
    </div>
  );
}

export const variants = { "Read from the page's headings": FromHeadings };

export const props = [
  {
    name: "items",
    type: "{ id, title, depth? }[]",
    description: "The sections, by the id of their heading. Or leave it out and give `target`.",
  },
  {
    name: "target",
    type: "RefObject | string",
    description: "The article: its headings are read, given an id when they have none, and followed when they change.",
  },
  { name: "headings", type: "string", default: '"h2, h3"', description: "Which headings `target` gives." },
  { name: "root", type: "RefObject", default: "the window", description: "The box that scrolls." },
  { name: "offset", type: "number", default: "24", description: "Pixels kept above a heading, for a sticky header." },
  { name: "title", type: "ReactNode", default: '"On this page"', description: "`null` for none." },
  { name: "updateHash", type: "boolean", default: "true", description: "Write the section in the address on a click." },
  { name: "onActiveChange", type: "(id: string) => void", description: "Called when the current section changes." },
];
