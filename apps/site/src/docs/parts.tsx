/** The few elements a documentation page is written with. */
import { createContext, type ReactNode, useContext } from "react";
import { CodeBlock } from "../code-block";
import { SiteLink } from "../link";
import type { DocPage } from "./contents";

export const DocContext = createContext<DocPage | null>(null);

/** A section: its title comes from the contents, so the outline and the page never disagree. */
export function S({ id, children }: { id: string; children: ReactNode }) {
  const title = useContext(DocContext)?.sections.find((s) => s.id === id)?.title ?? id;
  return (
    <section aria-labelledby={id} className="mt-12 space-y-4">
      <h2
        id={id}
        className="scroll-mt-20 text-xl font-semibold tracking-tight text-balance text-foreground type-display"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

export const C = ({ children }: { children: ReactNode }) => (
  <code className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em] [overflow-wrap:anywhere] text-foreground">
    {children}
  </code>
);

const LINK =
  "text-foreground underline decoration-line-strong underline-offset-4 transition-colors duration-fast hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export const A = ({ href, children }: { href: string; children: ReactNode }) =>
  /^\/(?!llms)/.test(href) ? (
    <SiteLink className={LINK} to={href}>
      {children}
    </SiteLink>
  ) : (
    <a className={LINK} href={href}>
      {children}
    </a>
  );

export const Code = ({ file, children }: { file: string; children: string }) => (
  <CodeBlock file={file} code={children} />
);

/** Named things, one line each: a term, what it is. */
export const Terms = ({ items }: { items: readonly (readonly [string, ReactNode])[] }) => (
  <dl className="divide-y divide-line border-y border-line">
    {items.map(([term, text]) => (
      <div key={term} className="grid gap-x-6 gap-y-1 py-2.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
        <dt className="font-medium text-foreground">{term}</dt>
        <dd>{text}</dd>
      </div>
    ))}
  </dl>
);
