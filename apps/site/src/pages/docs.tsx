import type { ReactNode } from "react";
import { FONTS } from "@/registry/core/lib/fonts";
import { PALETTES, SKINS } from "@/registry/core/lib/theme-options";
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

const C = ({ children }: { children: ReactNode }) => <code className="font-mono">{children}</code>;
const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className="underline underline-offset-4" href={href}>
    {children}
  </a>
);

const palettes = PALETTES.filter((p) => p.id !== "default" && p.id !== "custom");
const aestheticSkins = SKINS.filter((s) => s.kind === "aesthetic");
const brandSkins = SKINS.filter((s) => s.kind === "brand");

const THEME_JSON = `{
  "skin": "modern", "palette": "ocean", "mode": "dark", "texture": 1,
  "animation": "spring",
  "material": { "id": "liquid", "params": { "variant": "organic", "liquidity": 60 } },
  "atmosphere": { "backdrop": "aurora", "targets": { "blocks": "paper", "data": { "texture": "halftone", "amount": 0.8 } } },
  "tweaks": { "radius": 26, "shadow": "float", "dark": { "accent": "#7fdcff" } }
}`;

export function DocsPage() {
  return (
    <Page width="text">
      <Panel className="sm:p-12">
        <h1 className="text-3xl font-semibold type-display">Getting started</h1>
        <p className="mt-2 text-muted-foreground">
          Bibz UI is a shadcn registry named <C>@bibz</C> backed by an npm package, <C>@bibzshop/ui</C>.{" "}
          <C>npx shadcn add @bibz/button</C> puts a one-line file in your project that re-exports the package: the
          component follows the library, and a new version reaches you with <C>pnpm update @bibzshop/ui</C>.{" "}
          <C>npx shadcn add @bibz/button-src</C> copies the code itself: it is yours to change, and it no longer
          follows. You start from a React 19 + Tailwind 4 project with shadcn (<C>npx shadcn@latest init</C>).
        </p>

        <Step n={1} title="Declare the registry">
          <p>
            Add <C>@bibz</C> to <C>components.json</C>. The registry is served by this site, under <C>/r/</C>.
          </p>
          <CodeBlock
            file="components.json"
            code={`{\n  "registries": {\n    "@bibz": "https://ui.bibz-lab.fr/r/{name}.json"\n  }\n}`}
          />
          <p>
            That URL serves the components on <A href="https://www.radix-ui.com/primitives">Radix</A>, the default. The
            same components, with the same names, parts, props and classes, also run on{" "}
            <A href="https://base-ui.com">Base UI</A> and on <A href="https://ui-sdk.dev">UI SDK</A> (beta): pick one
            per project with its URL, every item and its dependencies then come from that library. On UI SDK, start the
            main stylesheet with <C>@import "@ui-sdk/core/layer.css";</C>. Radix is the default today; it can be pinned
            with <C>/r/radix/{"{name}"}.json</C>.
          </p>
          <CodeBlock
            file="components.json"
            code={`// Base UI\n"@bibz": "https://ui.bibz-lab.fr/r/base-ui/{name}.json"\n// UI SDK\n"@bibz": "https://ui.bibz-lab.fr/r/ui-sdk/{name}.json"`}
          />
          <p>
            The preview of every component page has a switch to see it on each library. By import, the package mirrors
            it: <C>@bibzshop/ui/base</C> is Radix, <C>@bibzshop/ui/base-ui/base</C> and <C>@bibzshop/ui/ui-sdk/base</C>{" "}
            the others (same for every family); <C>@bibzshop/ui/core</C> is shared.
          </p>
          <p>
            To try unreleased work, serve a checkout instead: <C>pnpm dev</C> in <C>bibzshop/bibz-ui</C> gives{" "}
            <C>http://localhost:5175/r/{"{name}"}.json</C>.
          </p>
          <p>
            The CLI can also read the repository itself (<C>npx shadcn@latest add bibzshop/bibz-ui/skill</C>): it takes
            the root <C>registry.json</C> of the default branch and follows its <C>include</C> entries, which copy the
            code (no <C>-src</C> split there). Items name their dependencies <C>@bibz/…</C>, so only items without
            dependencies (the skill, the agent rules) install without the <C>@bibz</C> entry above.
          </p>
        </Step>

        <Step n={2} title="Install the theme">
          <CodeBlock file="sh" code="npx shadcn@latest add @bibz/theme @bibz/style-notion -y -o" />
          <p>
            <C>-o</C> lets the CLI replace the files <C>shadcn init</C> created (<C>utils.ts</C>, <C>button.tsx</C>);{" "}
            <C>-y</C> alone stops there. Then make your main stylesheet exactly this — delete the tokens{" "}
            <C>shadcn init</C> wrote (<C>@theme inline</C>, <C>:root</C>, <C>.dark</C>): Bibz defines them all, and a
            second copy would override the theme.
          </p>
          <CodeBlock
            file="index.css"
            code={`@import "tailwindcss";\n@import "tw-animate-css";\n@import "./styles/bibz/bibz.css";\n@import "./styles/bibz/skins/notion.css";`}
          />
          <CodeBlock
            file="main.tsx"
            code={`import { DEFAULT_THEME, ThemeProvider, withStyle } from "@/lib/theme";\n\n<ThemeProvider defaultTheme={withStyle(DEFAULT_THEME, "notion")}>\n  <App />\n</ThemeProvider>`}
          />
        </Step>

        <Step n={3} title="Add components">
          <CodeBlock file="sh" code="npx shadcn@latest add @bibz/button @bibz/kanban @bibz/kanban-issues -y -o" />
          <p>
            Each file is a re-export of <C>@bibzshop/ui</C>, at the place a copy would sit: your code imports{" "}
            <C>@/components/ui/button</C> either way. Build your own components from these parts, style them with{" "}
            <C>className</C>, the <C>data-slot</C> of each part and the theme's tokens. To change one from the inside,
            take its code: <C>npx shadcn@latest add @bibz/button-src -o</C> replaces the re-export with the source, and
            that one component stops following the library (the others still do). Copy a shared item (the theme, the
            icons, a provider) only with the components that use it.
          </p>
          <p>
            An item brings what it needs: other items and npm packages. Primitives land in <C>@/components/ui</C>,
            patterns in <C>@/components</C>, templates in <C>@/components/blocks</C>, libraries in <C>@/lib</C>. The
            header comment of each file says how to use it; every page of <A href="/components">Components</A> shows the
            preview, the variants, the code and the props.
          </p>
        </Step>

        <Step n={4} title="Update, or import the package directly">
          <p>
            <C>@bibzshop/ui</C> is public on npm, built from the same files, and published at each release:{" "}
            <C>pnpm update @bibzshop/ui</C> brings every change to the items that follow it. pnpm waits a day before it
            takes a new version (<C>minimumReleaseAge</C>); to take this library's at once, add it to{" "}
            <C>minimumReleaseAgeExclude</C> in <C>pnpm-workspace.yaml</C>. You can also skip the registry and import the
            package by family:
          </p>
          <CodeBlock
            file="tsx"
            code={`import { ThemeProvider } from "@bibzshop/ui/core";\nimport { Button } from "@bibzshop/ui/base";\nimport { Kanban } from "@bibzshop/ui/data";\n// also /patterns /gantt /ai /agents /motion /fx /blocks /flow /editor /whiteboard /graph /three`}
          />
          <CodeBlock
            file="index.css"
            code={`@import "tailwindcss";\n@import "tw-animate-css";\n@import "@bibzshop/ui/styles.css";`}
          />
        </Step>

        <Step n={5} title="The theme: layers">
          <p>
            A theme is plain data (<C>Theme</C> in <C>@/lib/theme</C>), a stack of independent layers; each one changes
            every component at once. <C>useTheme()</C> reads and changes it; it is kept in localStorage. Compose one in
            the <A href="/theme">theme studio</A> and export it as JSON, CSS or a registry item.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Style</strong> (<C>skin</C>): a whole design language. See below.
            </li>
            <li>
              <strong>Tweaks</strong> (<C>tweaks</C>): radius, shadow and colours over the style.
            </li>
            <li>
              <strong>Material</strong> (<C>material</C>): what surfaces are made of (glass, liquid, pixel, riso, paper,
              clay) and how overlays appear.
            </li>
            <li>
              <strong>Animation</strong> (<C>animation</C>): a motion preset (calm, spring, cinema, glitch…) or your own
              spec.
            </li>
            <li>
              <strong>Atmosphere</strong> (<C>atmosphere</C>): a backdrop (gradient, mesh, aurora, grid) and a finish
              for each part (grain, paper, dots, lines, pixel): the ground, the blocks, the controls, the data.
            </li>
            <li>
              <strong>Colours</strong> (<C>palette</C>): the neutral default, {palettes.length} palettes (
              {palettes.map((p) => p.id).join(", ")}) or <C>custom</C> with a hue and a chroma. <C>mode</C>: light, dark
              or system.
            </li>
            <li>
              <strong>Icons</strong> (<C>icons.set</C>, <C>icons.stroke</C>) and <strong>fonts</strong> (
              <C>fonts.body</C>, <C>.display</C>, <C>.code</C>): see below.
            </li>
          </ul>
          <CodeBlock
            file="tsx"
            code={`const { theme, setTheme } = useTheme();\n\n// Another style, with the palette, icons and fonts it proposes…\nsetTheme((t) => withStyle(t, "glass"));\n// …or keeping what the user chose.\nsetTheme((t) => withStyle(t, "glass", ["palette", "fonts"]));\nsetTheme((t) => ({ ...t, palette: "ocean", mode: "dark" }));`}
          />
          <p>
            Ready-made themes are items too: <C>npx shadcn@latest add @bibz/preset-paper</C>, then{" "}
            <C>defaultTheme={"{preset}"}</C>.
          </p>
        </Step>

        <Step n={6} title="Themes as JSON">
          <p>
            Every layer is data, so a whole look is one object. Every field is optional and parsed tolerantly: an
            unknown value falls back on its default, so a hand-written or generated theme never breaks the page. Build
            one by hand or visually in the <A href="/theme">theme studio</A>; agents can read every id with the MCP tool{" "}
            <C>get_theme_engine</C>.
          </p>
          <CodeBlock file="theme.json" code={THEME_JSON} />
        </Step>

        <Step n={7} title={`Styles: ${SKINS.length}, and how to add one`}>
          <p>
            Components are flat and neutral; they only read roles (<C>bg-surface-raised</C>, <C>border-line</C>,{" "}
            <C>rounded-(--card-radius)</C>). A style is one CSS file that gives the roles other values, so picking one
            changes every component without touching any. Styles are split into two groups:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Design styles</strong> ({aestheticSkins.length}): {aestheticSkins.map((s) => s.id).join(", ")}.
            </li>
            <li>
              <strong>Brands</strong> ({brandSkins.length}): {brandSkins.map((s) => s.id).join(", ")}.
            </li>
          </ul>
          <p>
            Try them in the <A href="/lab">style lab</A>.
          </p>
          <CodeBlock
            file="sh"
            code={
              'npx shadcn@latest add @bibz/style-glass -y -o   # one style\nnpx shadcn@latest add @bibz/styles-all -y -o    # all of them: @import "./styles/bibz/skins/index.css";'
            }
          />
          <p>
            A new style is written in the library, not in an app: one file in <C>registry/core/styles/skins/</C> against{" "}
            <C>docs/style-contract.md</C>, checked by <C>pnpm style:check</C> and looked at with <C>pnpm style:audit</C>
            . In the repository, the <C>/new-style</C> skill does it from a one-line brief ("a Notion-like style").
          </p>
        </Step>

        <Step n={8} title="Icons: five sets, every Lucide name">
          <p>
            Components import icons from one module, under their Lucide names, and the theme swaps the set: Lucide,
            Tabler, Phosphor, Hugeicons or Remix, in three strokes. Never import an icon package directly. Browse them
            in the <A href="/icons">icon explorer</A>.
          </p>
          <CodeBlock
            file="tsx"
            code={`import { ChevronDown, Search } from "@/lib/icons";\n\n// The other four sets are lazy chunks: npx shadcn@latest add @bibz/icons-all\nimport { allIconSets } from "@/lib/icons/icon-sets";\n<ThemeProvider iconSets={allIconSets} defaultTheme={{ icons: { set: "phosphor", stroke: "regular", duotone: false } }}>`}
          />
        </Step>

        <Step n={9} title={`Fonts: ${FONTS.length}, loaded on demand`}>
          <p>
            Sans, serif, mono, display and pixel faces, self-hosted through Fontsource: see <A href="/fonts">Fonts</A>.
            Each is an item that installs its package; nothing loads until you import it.
          </p>
          <CodeBlock
            file="tsx"
            code={`// npx shadcn@latest add @bibz/font-inter @bibz/font-jetbrains-mono\nimport "@fontsource-variable/inter"; // or import() when the theme picks it\n\n<ThemeProvider defaultTheme={{ fonts: { body: "inter", display: "inter", code: "jetbrains-mono" } }}>`}
          />
        </Step>

        <Step n={10} title="Motion">
          <p>
            Three layers, all reading the style's motion roles and all obeying reduced motion. CSS utilities for
            micro-interactions (<C>press</C>, <C>lift</C>, <C>animate-enter</C>, <C>duration-base</C>). Motion (
            <C>motion/react</C>) for a component's life — open, close, layout, gestures — with <C>useMotionPreset()</C>{" "}
            from <C>@/lib/motion</C>. Anime.js for choreography, ready-made in the Motion family: animated text,
            staggered reveals, counters, SVG drawing, scroll scenes.
          </p>
          <CodeBlock
            file="tsx"
            code={`import { TextReveal } from "@/components/ui/text-reveal";\nimport { Stagger } from "@/components/ui/stagger";\n\n<TextReveal as="h1" by="words">Every style sets its own tempo</TextReveal>\n<Stagger className="grid grid-cols-3 gap-4">{cards}</Stagger>`}
          />
        </Step>

        <Step n={11} title="Composition: parts, patterns, templates">
          <p>
            Every component is made of small named parts that take <C>className</C>, spread their props, set{" "}
            <C>data-slot</C> and accept <C>asChild</C>. A container renders what you give it: a kanban column takes any
            card.
          </p>
          <CodeBlock
            file="tsx"
            code={`<Card>\n  <CardHeader>\n    <CardTitle>Revenue</CardTitle>\n    <CardAction><Button size="sm" asChild><a href="/reports">Open</a></Button></CardAction>\n  </CardHeader>\n  <CardContent>…</CardContent>\n</Card>`}
          />
          <p>
            A <strong>pattern</strong> is a specialised component composed from primitives (<C>poster-card</C> over{" "}
            <C>card</C>): write your own the same way instead of adding a variant to a primitive. A{" "}
            <strong>template</strong> is a finished example with fixture data (<C>kanban-issues</C>, <C>table-users</C>,{" "}
            <C>dashboard-analytics</C>, <C>chat</C>): install it and replace the fixtures.
          </p>
        </Step>

        <Step n={12} title="For agents">
          <p>
            <strong>The skill.</strong> One command gives a project's agent the way to use the library — setup, an index
            of every item, the rules, theming, eight worked screens — in <C>.claude/skills/bibz-ui/</C>, where Claude
            Code finds it, and a short rules file in <C>.claude/rules/bibz-ui.md</C> to paste into <C>AGENTS.md</C> for
            other agents.
          </p>
          <CodeBlock file="sh" code="npx shadcn@latest add @bibz/skill @bibz/agents-rules -y -o" />
          <p>
            <strong>MCP.</strong> The shadcn MCP server reads the registries of <C>components.json</C>, so with{" "}
            <C>@bibz</C> declared it lists, searches and gives install commands for Bibz items. Its search is fuzzy on
            names and its examples tool returns whole source files; the Bibz server (run from a checkout, read-only)
            answers by need and returns one component's props and usage: <C>search_components</C>, <C>get_component</C>,{" "}
            <C>list_styles</C>, <C>get_theme_setup</C>, <C>get_theme_engine</C>.
          </p>
          <CodeBlock
            file=".mcp.json"
            code={`{\n  "mcpServers": {\n    "shadcn": { "command": "npx", "args": ["shadcn@latest", "mcp"] },\n    "bibz": { "command": "node", "args": ["/path/to/bibz-ui/packages/mcp/src/server.mjs"] }\n  }\n}`}
          />
          <p>
            <strong>Text files.</strong> <A href="/llms.txt">/llms.txt</A> has the setup, the rules and every item on
            one line, by shelf; <A href="/llms-full.txt">/llms-full.txt</A> adds each component's documentation, props
            and a usage snippet.
          </p>
        </Step>
      </Panel>
    </Page>
  );
}
