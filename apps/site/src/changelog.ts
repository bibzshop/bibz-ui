/**
 * The library's release notes, newest first: what the /changelog page shows.
 * One release per version of @bibzshop/ui (tests/changelog.test.ts holds the
 * first entry to packages/ui/package.json). `ref` names the registry items a
 * change touches, so a project that installed them by copy knows what to re-add.
 */
import type { ChangelogRelease } from "@/registry/blocks/ui/changelog-timeline";

export const RELEASES: readonly ChangelogRelease[] = [
  {
    id: "v1-2-0",
    version: "1.2.0",
    date: "Dec 13, 2026",
    title: "A theme is a stack of layers",
    summary:
      "The theme gains four procedural layers, each plain JSON and each changing every component at once: a material (glass, liquid, pixel, holo, riso, paper, clay), an animation preset (calm, spring, cinema, glitch, typewriter, origami, punk, or your own spec), an atmosphere (gradient, mesh, aurora or grid backdrop, plus noise, paper, halftone, scanline, vignette and glow shaders) and tweaks (radius, shadow, colours). Overlays now materialise from their trigger: a liquid drop grows out of the button, pixels deploy, ink is drawn. Existing themes render exactly as before.",
    changes: [
      {
        id: "120-1",
        category: "added",
        title:
          "lib/engine and styles/engine.css: materials, animation presets, atmosphere and tweaks compiled to roles and data attributes, exported by themeToCss; a runtime started by ThemeProvider for reveals, the liquid refraction and the pointer",
        ref: "theme",
      },
      {
        id: "120-2",
        category: "added",
        title: "Five themes built on the engine: Liquid, Pixel, Riso, Holo, Editorial",
        ref: "preset-liquid · preset-pixel · preset-riso · preset-holo · preset-editorial",
      },
      {
        id: "120-3",
        category: "improved",
        title:
          "Every surface carries its surface-<level> utility, every overlay its exit, and timings use the motion roles, so materials and animation presets reach all components (pnpm engine:audit)",
      },
      {
        id: "120-4",
        category: "added",
        title:
          "The studio edits material, animation, atmosphere, tweaks and the theme JSON live; the home explains the layers; the skill, llms.txt and the MCP server (get_theme_engine) describe them for agents",
      },
    ],
  },
  {
    id: "v1-1-0",
    version: "1.1.0",
    date: "Dec 13, 2026",
    title: "Radix, Base UI or UI SDK underneath",
    summary:
      "Every component now runs on three headless libraries with the same names, parts, props, data-slots and look: Radix (still the default), Base UI and UI SDK (beta). A project picks one by its registry URL (`/r/base-ui/{name}.json`, `/r/ui-sdk/{name}.json`) or its import path (`@bibzshop/ui/base-ui/<family>`). Existing installs do not change. Four new components come with it.",
    changes: [
      {
        id: "110-1",
        category: "added",
        title:
          "Base UI and UI SDK versions of every component built on a Radix primitive, emitting Radix's data-state and --radix-* variables so styles and compositions stay identical",
        ref: "accordion · alert-dialog · aspect-ratio · avatar · checkbox · collapsible · context-menu · dialog · drawer · dropdown-menu · form · hover-card · label · menubar · navigation-menu · popover · progress · radio-group · scroll-area · select · separator · sheet · slider · switch · tabs · toggle · toggle-group · tooltip · tour · prompt-input · agent-editor",
      },
      {
        id: "110-2",
        category: "added",
        title: "Toolbar, meter, number field and autocomplete, on all three libraries",
        ref: "toolbar · meter · number-field · autocomplete",
      },
      {
        id: "110-3",
        category: "improved",
        title:
          "asChild goes through a shared Slot instead of Radix's own, so the 49 components that only used Slot run on every library unchanged",
        ref: "slot · render-part · button · badge · card · sidebar",
      },
      {
        id: "110-4",
        category: "added",
        title:
          "One registry and one package tree per library; the site's preview, code and install snippets, the MCP server, llms.txt and the skill follow the chosen library",
      },
    ],
  },
  {
    id: "v1-0-0",
    version: "1.0.0",
    date: "Dec 10, 2026",
    title: "Public, and the registry follows the package",
    summary:
      "@bibzshop/ui is public on npm under the MIT licence. `shadcn add @bibz/<name>` now writes a re-export of the package, so a component follows the library and each release arrives with `pnpm update @bibzshop/ui`; `@bibz/<name>-src` copies the code as before.",
    changes: [
      {
        id: "100-1",
        category: "breaking",
        title:
          "`@bibz/<name>` installs a one-line re-export of @bibzshop/ui instead of the source; the source is `@bibz/<name>-src`",
      },
      {
        id: "100-2",
        category: "added",
        title: "Every file of the package can be imported by its registry path (`@bibzshop/ui/base/ui/button`)",
      },
      {
        id: "100-3",
        category: "improved",
        title: "Published on npm with provenance, no token needed to install; MIT licence",
      },
    ],
  },
  {
    id: "v0-5-1",
    version: "0.5.1",
    date: "Dec 10, 2026",
    title: "The package works in strict apps",
    summary:
      "Every optional property of the package's types accepts undefined, so an app compiled with exactOptionalPropertyTypes imports the components as they are.",
    changes: [
      {
        id: "051-1",
        category: "fixed",
        title: "Optional props accept an explicit undefined under exactOptionalPropertyTypes (package only)",
      },
      {
        id: "051-2",
        category: "added",
        title: "Eight brand styles (Apple, Claude, Linear, Perplexity, Raycast, Stripe, Supabase, Vercel) and presets",
      },
      {
        id: "051-3",
        category: "added",
        title:
          "Overhauled Theme Studio, Fonts Comparison & Pairing Studio, Icons Pixel & Animation Builder, and keyboard component browsing",
      },
      {
        id: "051-4",
        category: "improved",
        title:
          "ConstellationGrid: damped physics, 7 SDF tile shapes, tileGap spacing and pole-free quaternion 3D sphere",
        ref: "constellation-grid",
      },
      {
        id: "051-5",
        category: "improved",
        title:
          "FlexCarousel flexibility control, RatioBalancer tactile handles & Equalize, AccordionGallery side-band fix",
        ref: "flex-carousel · ratio-balancer · accordion-gallery",
      },
    ],
  },
  {
    id: "v0-5-0",
    version: "0.5.0",
    date: "Dec 10, 2026",
    title: "Flow editor, rich text, whiteboard and network graphs",
    summary:
      "Three new families (editor on TipTap, whiteboard on Excalidraw, graph on Sigma.js) and the flow family grows into a workflow editor.",
    changes: [
      {
        id: "050-1",
        category: "added",
        title: "Editor family: rich-text editor and viewer, block editor, toolbar, slash command, mentions, tables",
        ref: "rich-text-editor",
      },
      {
        id: "050-2",
        category: "added",
        title: "Whiteboard family: viewer, toolbar, library, export menu, collaborators",
        ref: "whiteboard",
      },
      {
        id: "050-3",
        category: "added",
        title:
          "Graph family: network graphs on Sigma.js, a worker per graph, knowledge / social / citations / service map templates",
        ref: "graph",
      },
      {
        id: "050-4",
        category: "added",
        title: "Flow: specialised nodes, workflow-editor tooling, Dagre and ELK layouts, ready-made views",
        ref: "flow",
      },
      {
        id: "050-5",
        category: "added",
        title: "Sidebar: modular multi-slot resizable sidebar, five animated designs and MobileDock",
        ref: "sidebar",
      },
      {
        id: "050-6",
        category: "added",
        title:
          "DataViews, Constellation↔Sphere WebGL2, FlexCarousel, AccordionGallery, MediaGrid, SandAway and Notion blocks",
      },
      {
        id: "050-7",
        category: "fixed",
        title: "Editor accepts https embeds only (no javascript: or data: in the iframe)",
        ref: "rich-text-editor",
      },
      {
        id: "050-8",
        category: "fixed",
        title: "Graph dark theme, auto-stop, inline data; whiteboard self-hosted fonts and merged refs",
        ref: "graph · whiteboard",
      },
      {
        id: "050-9",
        category: "breaking",
        title: "RoadmapArea renamed RoadmapTaskArea",
        ref: "gantt-roadmap",
      },
    ],
  },
  {
    id: "v0-4-0",
    version: "0.4.0",
    date: "Dec 9, 2026",
    title: "Flow family",
    summary: "Node-based diagrams on React Flow, true to every style.",
    changes: [
      {
        id: "040-1",
        category: "added",
        title: "Flow family: canvas variants, nodes, handles and edges",
        ref: "flow",
      },
    ],
  },
  {
    id: "v0-3-0",
    version: "0.3.0",
    date: "Dec 9, 2026",
    title: "A new composer",
    summary: "The AI composer is rebuilt; dictation, voice pill and scroller follow the effects and the phone.",
    changes: [
      {
        id: "030-1",
        category: "improved",
        title: "Composer rebuilt, with extensible trigger menus",
        ref: "prompt-input",
      },
      { id: "030-2", category: "added", title: "Sticky composer that hides when scrolling up", ref: "prompt-input" },
      {
        id: "030-3",
        category: "improved",
        title: "Model selector: compact, grouped and searchable",
        ref: "model-selector",
      },
    ],
  },
  {
    id: "v0-2-0",
    version: "0.2.0",
    date: "Dec 9, 2026",
    title: "Charts, data and agents",
    summary: "Hairline charts, rolling numbers, a richer Gantt and big calendar, the agents family and the QR code.",
    changes: [
      { id: "020-1", category: "added", title: "Agents family: card, avatar, mascot, Studio editor, action loader" },
      { id: "020-2", category: "added", title: "NumberRoll, an odometer for figures", ref: "number-roll" },
      { id: "020-3", category: "added", title: "QR code", ref: "qr-code" },
      {
        id: "020-4",
        category: "improved",
        title: "Charts: hairline parts, reveal and data tween, year-over-year, stacked, donut, radial and combo demos",
        ref: "chart",
      },
      {
        id: "020-5",
        category: "improved",
        title: "Gantt and big calendar: reading header, sliding navigation, phone view",
        ref: "gantt · big-calendar",
      },
      {
        id: "020-6",
        category: "improved",
        title: "AI: Perplexity/Claude-like chat flow, richer sources and citations, step-by-step question modal",
      },
      { id: "020-7", category: "fixed", title: "Responsive site and components, scrollable previews, touch gestures" },
    ],
  },
  {
    id: "v0-1-0",
    version: "0.1.0",
    date: "Dec 8, 2026",
    title: "First release",
    summary:
      "The foundation: theme engine, icon module, registry, site and package, with the base, data, AI, Gantt, FX, motion, patterns and blocks families.",
    changes: [
      { id: "010-1", category: "added", title: "Theme engine, styles and palettes, one icon module over five sets" },
      { id: "010-2", category: "added", title: "Base family (from Myne, Maestro and shadcn)" },
      {
        id: "010-3",
        category: "added",
        title: "Data family: data table, kanban, big calendar, charts, markdown editor",
      },
      { id: "010-4", category: "added", title: "AI family: conversation, message, input, tools, activity feed, chat" },
      { id: "010-5", category: "added", title: "Gantt, FX, motion, patterns and blocks families" },
    ],
  },
];
