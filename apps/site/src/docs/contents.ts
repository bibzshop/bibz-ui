/**
 * The table of the documentation: the sidebar, the outline of each page, ⌘K and the static
 * pages of the build all read it. The text of a page is in `pages.tsx`, by the same ids.
 */
export interface DocSection {
  readonly id: string;
  readonly title: string;
  /** Other words someone may type to find it. */
  readonly keywords?: string;
}
export interface DocPage {
  readonly path: string;
  readonly title: string;
  readonly line: string;
  readonly group: "Start" | "Make it yours" | "Beyond";
  readonly sections: readonly DocSection[];
}

export const DOCS: readonly DocPage[] = [
  {
    path: "/docs",
    title: "Get started",
    line: "Three steps, from an empty project to a themed page.",
    group: "Start",
    sections: [
      { id: "registry", title: "1. Declare the registry", keywords: "components.json setup install" },
      { id: "theme", title: "2. Install the theme", keywords: "css provider style setup" },
      { id: "components", title: "3. Add a component", keywords: "shadcn add cli" },
      { id: "next", title: "Where to go next" },
    ],
  },
  {
    path: "/docs/apps",
    title: "In your app",
    line: "Vite, Next.js, a monorepo: what changes, and how updates arrive.",
    group: "Start",
    sections: [
      { id: "vite", title: "Vite", keywords: "react router spa" },
      { id: "next", title: "Next.js", keywords: "app router server components providers ssr" },
      { id: "monorepo", title: "A monorepo", keywords: "workspace turborepo pnpm shared" },
      { id: "package", title: "Import the package", keywords: "npm @bibzshop/ui without cli" },
      { id: "own", title: "Follow, or own the code", keywords: "src copy eject update" },
      { id: "checkout", title: "Try unreleased work", keywords: "local dev registry" },
    ],
  },
  {
    path: "/docs/themes",
    title: "Themes",
    line: "A look is one JSON object, made of layers that change every component at once.",
    group: "Make it yours",
    sections: [
      {
        id: "layers",
        title: "The layers",
        keywords: "style nerves behaviour render palette material animation atmosphere tweaks",
      },
      { id: "switch", title: "Change it from code", keywords: "useTheme setTheme withStyle dark mode" },
      {
        id: "render",
        title: "How much render",
        keywords: "dots pixels dither halftone lines grain hero plain texture",
      },
      { id: "json", title: "A theme as JSON", keywords: "export agent generate" },
      { id: "styles", title: "Styles", keywords: "skin glass brutalist brand install new style" },
      { id: "icons", title: "Icons", keywords: "lucide tabler phosphor hugeicons remix" },
      { id: "fonts", title: "Fonts", keywords: "fontsource typeface" },
    ],
  },
  {
    path: "/docs/compose",
    title: "Compose",
    line: "Small named parts, and three layers of motion.",
    group: "Make it yours",
    sections: [
      { id: "parts", title: "Parts", keywords: "asChild data-slot className" },
      { id: "patterns", title: "Patterns and blocks", keywords: "template fixture specialised" },
      { id: "motion", title: "Motion", keywords: "animation anime framer reduced" },
    ],
  },
  {
    path: "/docs/primitives",
    title: "Primitive libraries",
    line: "Radix, Base UI or UI SDK underneath: same names, props and look.",
    group: "Make it yours",
    sections: [
      { id: "choose", title: "Choose one", keywords: "radix base-ui ui-sdk headless" },
      { id: "same", title: "What stays the same" },
      { id: "import", title: "By import" },
    ],
  },
  {
    path: "/docs/agents",
    title: "For agents",
    line: "A skill, an MCP server and two text files, so an agent finds the right component.",
    group: "Beyond",
    sections: [
      { id: "skill", title: "The skill", keywords: "claude code agents.md rules" },
      { id: "mcp", title: "MCP", keywords: "server search_components tools" },
      { id: "text", title: "llms.txt", keywords: "llms-full context" },
    ],
  },
  {
    path: "/docs/upgrade",
    title: "Upgrade",
    line: "What to change when a new major version arrives.",
    group: "Beyond",
    sections: [],
  },
  {
    path: "/docs/contributing",
    title: "Contribute",
    line: "Add a component or a style to the library itself.",
    group: "Beyond",
    sections: [
      { id: "component", title: "A component", keywords: "registry demo twin" },
      { id: "style", title: "A style", keywords: "skin contract audit" },
      { id: "checks", title: "The checks", keywords: "pnpm test lint typecheck" },
    ],
  },
];

export const docPage = (slug: string | undefined): DocPage | undefined =>
  DOCS.find((d) => d.path === (slug ? `/docs/${slug}` : "/docs"));
