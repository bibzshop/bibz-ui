/** The documentation: its pages on the left, one page in the middle, its outline on the right. */
import { useEffect, useRef } from "react";
import { useLocation, useParams } from "react-router";
import { TableOfContents } from "@/registry/base/ui/table-of-contents";
import { cn } from "@/registry/core/lib/utils";
import { DOCS, docPage } from "../docs/contents";
import { PAGES } from "../docs/pages";
import { DocContext } from "../docs/parts";
import { SiteNavLink } from "../link";
import { Meta } from "../meta";
import { Neighbours, RAIL } from "../page";
import { NotFound } from "./not-found";

const GROUPS = ["Start", "Make it yours", "Beyond"] as const;

function Sidebar() {
  return (
    <nav aria-label="Documentation" className={cn(RAIL, "py-8")}>
      {GROUPS.map((group) => (
        <div key={group} className="mb-6">
          <p className="mb-1.5 px-2.5 font-mono text-xs text-muted-foreground">{group}</p>
          <ul>
            {DOCS.filter((d) => d.group === group).map((d) => (
              <li key={d.path}>
                <SiteNavLink
                  to={d.path}
                  end
                  className="block rounded-(--nav-radius) px-2.5 py-1.5 text-sm text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-accent-foreground"
                >
                  {d.title}
                </SiteNavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** On a phone the pages are a row to slide, under the bar. */
function PagesRow() {
  const { pathname } = useLocation();
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const on = row.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (on && row.current) row.current.scrollLeft = on.offsetLeft - 16;
  }, [pathname]);
  return (
    <nav
      ref={row}
      aria-label="Documentation"
      className="sticky top-12 z-20 flex gap-1 overflow-x-auto border-b border-line bg-background px-3 py-2 lg:hidden"
    >
      {DOCS.map((d) => (
        <SiteNavLink
          key={d.path}
          to={d.path}
          end
          className="shrink-0 rounded-(--nav-radius) px-2.5 py-1.5 text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-accent-foreground"
        >
          {d.title}
        </SiteNavLink>
      ))}
    </nav>
  );
}

export function DocsPage() {
  const { page: slug } = useParams();
  const { hash } = useLocation();
  const doc = docPage(slug);
  const article = useRef<HTMLElement>(null);
  const Text = doc && PAGES[doc.path];

  // A link to a section, from ⌘K or from outside.
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: "start" });
  }, [hash, doc]);

  if (!doc || !Text) return <NotFound />;
  const at = DOCS.indexOf(doc);
  const link = (d: (typeof DOCS)[number] | undefined) => d && { to: d.path, label: d.title };
  return (
    <>
      <Meta title={doc.title} description={doc.line} />
      <PagesRow />
      <div className="mx-auto flex w-full max-w-[84rem] flex-1 gap-10 px-4 sm:px-6 lg:px-8">
        <Sidebar />
        <main ref={article} tabIndex={-1} className="mx-auto w-full max-w-[44rem] min-w-0 pt-8 pb-16 outline-none">
          <h1 className="text-3xl font-semibold tracking-tight text-balance type-display">{doc.title}</h1>
          <p className="mt-2 text-lg text-pretty text-muted-foreground">{doc.line}</p>
          <div key={doc.path} className="mt-6 space-y-4 leading-relaxed text-pretty text-muted-foreground">
            <DocContext value={doc}>
              <Text />
            </DocContext>
          </div>
          <Neighbours previous={link(DOCS[at - 1])} next={link(DOCS[at + 1])} />
        </main>
        <aside className="hidden w-48 shrink-0 xl:block">
          <TableOfContents
            key={doc.path}
            target={article}
            headings="h2"
            offset={72}
            className="sticky top-12 max-h-[calc(100svh-3rem)] overflow-y-auto py-10"
          />
        </aside>
      </div>
    </>
  );
}
