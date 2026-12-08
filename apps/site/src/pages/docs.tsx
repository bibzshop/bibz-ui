import type { ReactNode } from "react";
import { CodeBlock } from "../code-block";
import { Page, Panel } from "../page";

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="flex items-center gap-3 text-xl font-semibold type-display">
        <span className="grid size-7 place-items-center rounded-full bg-primary text-sm text-primary-foreground">
          {n}
        </span>
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-muted-foreground">{children}</div>
    </section>
  );
}

export function DocsPage() {
  return (
    <Page width="text">
      <Panel className="sm:p-12">
        <h1 className="text-3xl font-semibold type-display">Getting started</h1>
        <p className="mt-2 text-muted-foreground">
          Bibz UI is a shadcn registry. Start from any React 19 + Tailwind 4 project with shadcn set up (
          <code className="font-mono">npx shadcn@latest init -b radix</code>).
        </p>

        <Step n={1} title="Declare the registry">
          <p>
            Add <code className="font-mono">@bibz</code> to <code className="font-mono">components.json</code>. Point it
            at the built site, or at a local build (<code className="font-mono">pnpm registry:build</code>, then serve{" "}
            <code className="font-mono">apps/site/public/r</code>).
          </p>
          <CodeBlock
            file="components.json"
            code={`{\n  "registries": {\n    "@bibz": "http://localhost:5175/r/{name}.json"\n  }\n}`}
          />
        </Step>

        <Step n={2} title="Install the theme">
          <CodeBlock file="sh" code="npx shadcn@latest add @bibz/theme @bibz/icons-all" />
          <p>Then import the stylesheet after Tailwind, and wrap the app:</p>
          <CodeBlock
            file="index.css"
            code={`@import "tailwindcss";\n@import "tw-animate-css";\n@import "./styles/bibz/bibz.css";`}
          />
          <CodeBlock
            file="main.tsx"
            code={`import { ThemeProvider } from "@/lib/theme";\nimport { allIconSets } from "@/lib/icons/icon-sets";\n\n<ThemeProvider iconSets={allIconSets} defaultTheme={{ skin: "glass", palette: "ocean" }}>\n  <App />\n</ThemeProvider>`}
          />
        </Step>

        <Step n={3} title="Add components">
          <CodeBlock file="sh" code="npx shadcn@latest add @bibz/button @bibz/kanban" />
          <p>
            Components never import an icon library: they import from <code className="font-mono">@/lib/icons</code>,
            and the theme picks the set.
          </p>
        </Step>

        <Step n={4} title="Or import the package">
          <CodeBlock
            file="tsx"
            code={`import { Button } from "@bibzshop/ui/base";\nimport { Kanban } from "@bibzshop/ui/data";`}
          />
        </Step>

        <Step n={5} title="For agents">
          <p>
            <a className="underline underline-offset-4" href="/llms.txt">
              /llms.txt
            </a>{" "}
            lists every item with its family and install command, one line each. The shadcn MCP server reads any
            registry declared in <code className="font-mono">components.json</code>, so once{" "}
            <code className="font-mono">@bibz</code> is there an agent can search and add Bibz components:
          </p>
          <CodeBlock file="sh" code="npx shadcn@latest mcp init --client claude" />
        </Step>
      </Panel>
    </Page>
  );
}
