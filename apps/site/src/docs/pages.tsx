/** The text of the documentation. Titles and order: `contents.ts`. */
import { type ComponentType, lazy, Suspense } from "react";
import { FONTS } from "@/registry/core/lib/fonts";
import { PALETTES, SKINS } from "@/registry/core/lib/theme-options";
import { A, C, Code, S, Terms } from "./parts";

const URL = "https://ui.bibz-lab.fr/r";
const palettes = PALETTES.filter((p) => p.id !== "default" && p.id !== "custom");
const names = (kind: "aesthetic" | "brand") => SKINS.filter((s) => s.kind === kind).map((s) => s.id);

const Start = () => (
  <>
    <p>
      You need a React 19 and Tailwind 4 project with shadcn (<C>npx shadcn@latest init</C>).
    </p>
    <S id="registry">
      <p>
        One line in <C>components.json</C>.
      </p>
      <Code file="components.json">{`{
  "registries": {
    "@bibz": "${URL}/{name}.json"
  }
}`}</Code>
    </S>
    <S id="theme">
      <p>The theme, and one style to wear. Any other style can be added later.</p>
      <Code file="terminal.sh">npx shadcn@latest add @bibz/theme @bibz/style-notion -y -o</Code>
      <p>
        Make your main stylesheet exactly this. Delete the tokens <C>shadcn init</C> wrote (<C>@theme inline</C>,{" "}
        <C>:root</C>, <C>.dark</C>): Bibz defines them all, and a second copy would win over the theme.
      </p>
      <Code file="index.css">{`@import "tailwindcss";
@import "tw-animate-css";
@import "./styles/bibz/bibz.css";
@import "./styles/bibz/skins/notion.css";`}</Code>
      <Code file="main.tsx">{`import { DEFAULT_THEME, ThemeProvider, withStyle } from "@/lib/theme";

<ThemeProvider defaultTheme={withStyle(DEFAULT_THEME, "notion")}>
  <App />
</ThemeProvider>`}</Code>
    </S>
    <S id="components">
      <Code file="terminal.sh">npx shadcn@latest add @bibz/button @bibz/kanban -y -o</Code>
      <p>
        Import it from your own project. Each item brings the ones it needs, and every{" "}
        <A href="/components">component page</A> has its command.
      </p>
      <Code file="page.tsx">{`import { Button } from "@/components/ui/button";

<Button>Save</Button>`}</Code>
      <p>
        <C>-o</C> lets the CLI replace the files <C>shadcn init</C> created; <C>-y</C> alone stops there.
      </p>
    </S>
    <S id="next">
      <Terms
        items={[
          [
            "Change the look",
            <>
              Compose a theme in the <A href="/theme">Studio</A>, or read how <A href="/docs/themes">themes</A> work.
            </>,
          ],
          [
            "Start from a screen",
            <>
              <A href="/blocks">Blocks</A> are whole pages with example data.
            </>,
          ],
          [
            "Let an agent build",
            <>
              Give it the <A href="/docs/agents">skill</A>: one command.
            </>,
          ],
        ]}
      />
    </S>
  </>
);

const Apps = () => (
  <>
    <S id="vite">
      <p>
        The <A href="/docs">three steps</A> are written for Vite. The CLI needs the <C>@/</C> alias on <C>src/</C>, in{" "}
        <C>tsconfig.json</C> and in Vite.
      </p>
      <Code file="vite.config.ts">{`import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
});`}</Code>
    </S>
    <S id="next">
      <p>
        Same steps. The theme keeps its state in the browser, so its provider goes in a client component, and{" "}
        <C>&lt;html&gt;</C> accepts the attributes it writes.
      </p>
      <Code file="providers.tsx">{`"use client";
import { DEFAULT_THEME, ThemeProvider, withStyle } from "@/lib/theme";

export function Providers({ children }: { children: React.ReactNode }) {
  return <ThemeProvider defaultTheme={withStyle(DEFAULT_THEME, "notion")}>{children}</ThemeProvider>;
}`}</Code>
      <Code file="layout.tsx">{`<html lang="en" suppressHydrationWarning>
  <body>
    <Providers>{children}</Providers>
  </body>
</html>`}</Code>
    </S>
    <S id="monorepo">
      <p>
        Install the package once, in the app that renders, and import it. Its stylesheet tells Tailwind where its
        classes are, so nothing has to be scanned by hand.
      </p>
      <Code file="terminal.sh">pnpm --filter web add @bibzshop/ui</Code>
      <p>
        A shared UI package of yours that wraps Bibz components needs one more line in the app's stylesheet, for its own
        classes: <C>@source "../../packages/ui/src";</C>.
      </p>
    </S>
    <S id="package">
      <p>Without the CLI: one entry per family, the same components.</p>
      <Code file="app.tsx">{`import { ThemeProvider } from "@bibzshop/ui/core";
import { Button } from "@bibzshop/ui/base";
import { Kanban } from "@bibzshop/ui/data";
// also /patterns /gantt /ai /agents /motion /fx /blocks /flow /graph /three /editor /whiteboard`}</Code>
      <Code file="index.css">{`@import "tailwindcss";
@import "tw-animate-css";
@import "@bibzshop/ui/styles.css";`}</Code>
    </S>
    <S id="own">
      <p>
        <C>@bibz/button</C> writes a one-line file that re-exports the package: the component follows the library.{" "}
        <C>@bibz/button-src</C> writes the code itself: yours to change, and it no longer follows. Your imports are the
        same either way.
      </p>
      <Code file="terminal.sh">{`pnpm update @bibzshop/ui                        # everything that follows moves
npx shadcn@latest add @bibz/button-src -o       # this one is now yours`}</Code>
      <p>
        Take the code of a shared item (the theme, the icons, a provider) only together with the components that use it.
        pnpm waits a day before it takes a new version; add <C>@bibzshop/ui</C> to <C>minimumReleaseAgeExclude</C> in{" "}
        <C>pnpm-workspace.yaml</C> to have it at once.
      </p>
    </S>
    <S id="checkout">
      <p>
        <C>pnpm dev</C> in a checkout of <C>bibzshop/bibz-ui</C> serves the registry too: point <C>@bibz</C> to{" "}
        <C>{"http://localhost:5175/r/{name}.json"}</C>.
      </p>
    </S>
  </>
);

const THEME_JSON = `{
  "skin": "modern", "palette": "ocean", "mode": "dark", "texture": 1,
  "nerves": "liquid", "render": "dot",
  "animation": "spring",
  "material": { "id": "liquid", "params": { "variant": "organic", "liquidity": 60 } },
  "atmosphere": {
    "backdrop": "aurora",
    "targets": { "blocks": "paper", "data": { "texture": "halftone", "amount": 0.8 } }
  },
  "tweaks": { "radius": 26, "shadow": "float", "dark": { "accent": "#7fdcff" } }
}`;

const Themes = () => (
  <>
    <S id="layers">
      <p>
        Components are flat and neutral; they only read roles (<C>bg-surface-raised</C>, <C>border-line</C>). Each layer
        gives the roles other values, so it reaches every component and never touches one.
      </p>
      <Terms
        items={[
          [
            "Style",
            "A whole design language: surfaces, lines, type, depth, and the shape of every handle, tray and mark.",
          ],
          [
            "Behaviour",
            <span key="n">
              <C>nerves</C>: how the parts answer a hand. Slide, liquid, elastic, snap, ink, soft or still.
            </span>,
          ],
          [
            "Render",
            <span key="r">
              <C>render</C>: what a tone is drawn with. Plain, dots, pixels, dither, halftone, lines or grain.
            </span>,
          ],
          ["Colours", `A neutral default, ${palettes.length} palettes, or your own hue. Light, dark or system.`],
          ["Tweaks", "Radius, shadow and colours, over the style."],
          ["Material", "What surfaces are made of: glass, liquid, pixel, riso, paper, clay."],
          ["Animation", "How everything moves: calm, spring, cinema, glitch, or your own spec."],
          ["Atmosphere", "A backdrop, and a finish for each part: grain, paper, dots, lines."],
          ["Icons, fonts", "The set and its stroke; the faces for text, titles and code."],
        ]}
      />
    </S>
    <S id="switch">
      <Code file="settings.tsx">{`const { theme, setTheme } = useTheme();

// Another style, with the palette, icons and fonts it proposes…
setTheme((t) => withStyle(t, "glass"));
// …or keeping what the user chose.
setTheme((t) => withStyle(t, "glass", ["palette", "fonts"]));
setTheme((t) => ({ ...t, palette: "ocean", mode: "dark" }));
// "auto" is what the style proposes.
setTheme((t) => ({ ...t, nerves: "ink", render: "halftone" }));`}</Code>
      <p>
        The choice is kept in localStorage. Ready-made themes are items too:{" "}
        <C>npx shadcn@latest add @bibz/preset-paper</C>.
      </p>
    </S>
    <S id="render">
      <p>
        A render doses itself: in full on the opening block of a landing page, half in a form, almost nothing in a
        toolbar, none in a table or a menu. In a chart or a gauge the marks are the fill. Two attributes when the page
        knows better.
      </p>
      <Code file="page.tsx">{`<section data-render-role="hero">…</section>   // the one place that may be loud
<section data-render="plain">…</section>       // no marks here
<ChartContainer mode="default" config={config}>…</ChartContainer>`}</Code>
    </S>
    <S id="json">
      <p>
        Every field is optional, and an unknown value falls back on its default: a hand-written or generated theme never
        breaks the page. Compose one in the <A href="/theme">Studio</A> and export it as JSON, CSS or a registry item.
      </p>
      <Code file="theme.json">{THEME_JSON}</Code>
    </S>
    <S id="styles">
      <Terms
        items={[
          ["Design styles", names("aesthetic").join(", ")],
          ["Brands", names("brand").join(", ")],
          ["Palettes", palettes.map((p) => p.id).join(", ")],
        ]}
      />
      <Code file="terminal.sh">{`npx shadcn@latest add @bibz/style-glass -y -o   # one style
npx shadcn@latest add @bibz/styles-all -y -o    # all: @import "./styles/bibz/skins/index.css";`}</Code>
      <p>
        See them on real screens in the <A href="/lab">Lab</A>.
      </p>
    </S>
    <S id="icons">
      <p>
        One module, Lucide's names, five sets. The theme swaps the set at once: never import an icon package directly.
        Find a name in the <A href="/icons">icon explorer</A>.
      </p>
      <Code file="app.tsx">{`import { ChevronDown, Search } from "@/lib/icons";

// The four other sets load on demand: npx shadcn@latest add @bibz/icons-all
import { allIconSets } from "@/lib/icons/icon-sets";
<ThemeProvider iconSets={allIconSets} defaultTheme={{ icons: { set: "phosphor", stroke: "regular", duotone: false } }}>`}</Code>
    </S>
    <S id="fonts">
      <p>
        {FONTS.length} self-hosted faces, each an item that installs its package; see <A href="/fonts">Fonts</A>.
        Nothing loads until you import it.
      </p>
      <Code file="app.tsx">{`// npx shadcn@latest add @bibz/font-inter @bibz/font-jetbrains-mono
import "@fontsource-variable/inter";

<ThemeProvider defaultTheme={{ fonts: { body: "inter", display: "inter", code: "jetbrains-mono" } }}>`}</Code>
    </S>
  </>
);

const Compose = () => (
  <>
    <S id="parts">
      <p>
        Each part takes <C>className</C>, passes its props through, names itself with a <C>data-slot</C> and accepts{" "}
        <C>asChild</C>. A container renders what you give it: a kanban column takes any card.
      </p>
      <Code file="revenue.tsx">{`<Card>
  <CardHeader>
    <CardTitle>Revenue</CardTitle>
    <CardAction>
      <Button size="sm" asChild><a href="/reports">Open</a></Button>
    </CardAction>
  </CardHeader>
  <CardContent>…</CardContent>
</Card>`}</Code>
    </S>
    <S id="patterns">
      <p>
        A <strong>pattern</strong> is a specialised component made of primitives, as <C>poster-card</C> is of{" "}
        <C>card</C>. Write yours the same way rather than adding a variant to a primitive. A <strong>block</strong> is a
        finished screen with example data: install it and replace the data.
      </p>
      <Terms
        items={[
          ["Primitives", <C key="p">@/components/ui</C>],
          ["Patterns", <C key="a">@/components</C>],
          ["Blocks", <C key="b">@/components/blocks</C>],
          ["Libraries", <C key="l">@/lib</C>],
        ]}
      />
    </S>
    <S id="motion">
      <p>Three layers. All follow the style's tempo, and all stop when the system asks for reduced motion.</p>
      <Terms
        items={[
          [
            "CSS",
            <>
              Small answers: <C>press</C>, <C>lift</C>, <C>animate-enter</C>, <C>duration-base</C>.
            </>,
          ],
          [
            "Motion",
            <>
              A component's life (open, close, layout, gestures), with <C>useMotionPreset()</C> from <C>@/lib/motion</C>
              .
            </>,
          ],
          ["Anime.js", "Choreography, ready-made: text, staggers, counters, drawn icons, scroll scenes."],
        ]}
      />
      <Code file="hero.tsx">{`<TextReveal as="h1" by="words">Every style sets its own tempo</TextReveal>
<Stagger className="grid grid-cols-3 gap-4">{cards}</Stagger>`}</Code>
    </S>
  </>
);

const Primitives = () => (
  <>
    <S id="choose">
      <p>
        One per project, with the URL of the registry. Every item and its dependencies then come from that library.{" "}
        <A href="https://www.radix-ui.com/primitives">Radix</A> is the default,{" "}
        <A href="https://base-ui.com">Base UI</A> and <A href="https://ui-sdk.dev">UI SDK</A> (beta) are the two others.
      </p>
      <Code file="components.json">{`// Radix; pin it with /r/radix/{name}.json
"@bibz": "${URL}/{name}.json"
// Base UI
"@bibz": "${URL}/base-ui/{name}.json"
// UI SDK
"@bibz": "${URL}/ui-sdk/{name}.json"`}</Code>
      <p>
        On UI SDK, start the main stylesheet with <C>@import "@ui-sdk/core/layer.css";</C>.
      </p>
    </S>
    <S id="same">
      <p>
        Names, parts, props (<C>asChild</C>, <C>onOpenChange</C>…), <C>data-slot</C>s, classes and tokens. Your code and
        the styles do not change; the theme menu of this site switches the demos, to check for yourself.
      </p>
    </S>
    <S id="import">
      <Code file="app.tsx">{`import { Dialog } from "@bibzshop/ui/base";          // Radix
import { Dialog } from "@bibzshop/ui/base-ui/base";  // Base UI
import { Dialog } from "@bibzshop/ui/ui-sdk/base";   // UI SDK`}</Code>
      <p>
        <C>@bibzshop/ui/core</C> is shared by the three.
      </p>
    </S>
  </>
);

const Agents = () => (
  <>
    <S id="skill">
      <p>
        Setup, an index of every item, the rules and worked screens, in <C>.claude/skills/bibz-ui/</C>, where Claude
        Code finds it; and a short rules file to paste into <C>AGENTS.md</C> for the others.
      </p>
      <Code file="terminal.sh">npx shadcn@latest add @bibz/skill @bibz/agents-rules -y -o</Code>
    </S>
    <S id="mcp">
      <p>
        The shadcn server lists and searches the registries of <C>components.json</C>. The Bibz server, run from a
        checkout and read-only, answers a need with one component, its props and its usage.
      </p>
      <Code file="mcp.json">{`{
  "mcpServers": {
    "shadcn": { "command": "npx", "args": ["shadcn@latest", "mcp"] },
    "bibz": { "command": "node", "args": ["/path/to/bibz-ui/packages/mcp/src/server.mjs"] }
  }
}`}</Code>
      <Terms
        items={[
          ["Find", <C key="f">search_components</C>],
          ["Read", <C key="r">get_component</C>],
          [
            "Theme",
            <span key="t">
              <C>list_styles</C> <C>get_theme_setup</C> <C>get_theme_engine</C>
            </span>,
          ],
        ]}
      />
    </S>
    <S id="text">
      <p>
        <A href="/llms.txt">/llms.txt</A> has the setup, the rules and every item on one line.{" "}
        <A href="/llms-full.txt">/llms-full.txt</A> adds the props and a usage snippet of each.
      </p>
    </S>
  </>
);

/** Written with the release, in the repository: the page follows the file. */
const guides = import.meta.glob<string>("../../../../docs/upgrade-*.md", { query: "?raw", import: "default" });
const UpgradeGuide = lazy(async () => {
  const load = Object.entries(guides)
    .sort(([a], [b]) => b.localeCompare(a, undefined, { numeric: true }))
    .at(0)?.[1];
  const [{ Markdown }, text] = await Promise.all([import("./markdown"), load?.()]);
  return { default: () => (text ? <Markdown text={text} /> : <NoGuide />) };
});
const NoGuide = () => (
  <p className="mt-6">
    Nothing to change for the version on this site. The <A href="/changelog">changelog</A> names the items each release
    touched.
  </p>
);
const Upgrade = () => (
  <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-lg bg-muted motion-reduced:animate-none" />}>
    <UpgradeGuide />
  </Suspense>
);

const Contributing = () => (
  <>
    <p>
      The library is one repository, <C>bibzshop/bibz-ui</C>. This page is the short version of its <C>AGENTS.md</C>.
    </p>
    <S id="component">
      <Terms
        items={[
          ["Source", <C key="s">registry/&lt;family&gt;/ui/&lt;name&gt;.tsx</C>],
          ["Demo", <C key="d">registry/&lt;family&gt;/demos/&lt;name&gt;.tsx</C>],
          [
            "Entry",
            <span key="e">
              <C>registry/&lt;family&gt;/registry.json</C>, then <C>pnpm gen</C>
            </span>,
          ],
          [
            "Twins",
            <span key="t">
              <C>&lt;name&gt;.base-ui.tsx</C> and <C>.ui-sdk.tsx</C>, when it uses a primitive
            </span>,
          ],
        ]}
      />
      <p>
        Tokens and roles only, icons from the one module, nothing of an app inside: whatever is specific comes in
        through props. The demo is the page's preview, its examples and its props table.
      </p>
    </S>
    <S id="style">
      <p>
        One CSS file in <C>registry/core/styles/skins/</C>, written against <C>docs/style-contract.md</C>. In the
        repository, the <C>/new-style</C> skill writes it from a one-line brief.
      </p>
      <Code file="terminal.sh">{`pnpm style:check glass    # against the contract
pnpm style:audit glass    # in a browser: contrast, and screenshots to read`}</Code>
    </S>
    <S id="checks">
      <Code file="terminal.sh">pnpm registry:check && pnpm typecheck && pnpm test && pnpm lint</Code>
    </S>
  </>
);

export const PAGES: Readonly<Record<string, ComponentType>> = {
  "/docs": Start,
  "/docs/apps": Apps,
  "/docs/themes": Themes,
  "/docs/compose": Compose,
  "/docs/primitives": Primitives,
  "/docs/agents": Agents,
  "/docs/upgrade": Upgrade,
  "/docs/contributing": Contributing,
};
