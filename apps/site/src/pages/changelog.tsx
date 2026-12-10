import { type ChangelogRelease, ChangelogTimeline } from "@/registry/blocks/ui/changelog-timeline";
import { Page, Panel } from "../page";

const BIBZ_RELEASES: readonly ChangelogRelease[] = [
  {
    id: "unreleased",
    version: "Unreleased",
    date: "Dec 10, 2026",
    title: "Studios Overhaul, Brand Styles, Spatial Shapes & Pole-Free Sphere",
    summary:
      "Overhauls the Theme, Fonts and Icons studios (with pixel/pattern & animation engine), adds 8 brand design styles, introduces keyboard component browsing, and upgrades ConstellationGrid with SDF tile shapes, card spacing and a pole-free quaternion sphere.",
    latest: true,
    author: "Bibz UI",
    highlight: {
      label: "Design styles",
      metric: "19",
      caption: "8 brand styles added alongside 11 aesthetic styles plus overhauled Theme, Fonts & Icons studios.",
    },
    changes: [
      {
        id: "u1",
        category: "added",
        title: "Icons Pixel & Animation Builder, upgraded Theme Studio & Fonts Comparison/Pairing Studio",
        detail:
          "Interactive pixel/dot-matrix icon engine with multi-frame animations and SVG/TSX export, full 19-style/effect Theme Studio, and side-by-side Font Comparator with multi-font pairing blocks.",
      },
      {
        id: "u2",
        category: "added",
        title: "Showcase Changelog page and keyboard component browse mode",
        detail:
          "Step through components directly with arrow keys on component pages, with a persistent Browse toggle and automatic sidebar sync.",
      },
      {
        id: "u3",
        category: "improved",
        title: "ConstellationGrid SDF tile shapes, card spacing & pole-free quaternion 3D sphere",
        detail:
          "Eliminated erratic drag trembling, added 7 SDF shapes (rounded, square, squircle, circle, hexagon, organic, morph), tileGap control, and infinite 360° pole-free quaternion trackball sphere rotation.",
      },
      {
        id: "u4",
        category: "improved",
        title: "FlexCarousel flexibility control and calmer default motion",
        detail:
          "Added a unified flexibility prop alongside velocity skew, edge bend, dispersion, and spring stiffness/damping controls.",
      },
      {
        id: "u5",
        category: "fixed",
        title: "AccordionGallery side bands and edge clipping on collapsed panels",
        detail:
          "Overscanned parallax imagery so collapsed panels never reveal dark side strips, refined 3D tilt framing, borders and contrast scrims.",
      },
      {
        id: "u6",
        category: "improved",
        title: "RatioBalancer tactile handles, live drag readout & quick equalize",
        detail:
          "Full-height hairline divider handles with floating drag value tooltip, synced legend highlighting, Equalize action, and compact mode.",
      },
    ],
  },
  {
    id: "v0-5-0",
    version: "v0.5.0",
    date: "Dec 10, 2026",
    title: "TipTap Rich Editor, Excalidraw Whiteboard, Sigma.js Graph & Advanced Flow",
    summary:
      "Adds three major interactive families — rich text on TipTap, hand-drawn whiteboard on Excalidraw, and WebGL network graphs on Sigma.js — plus Dagre/ELK auto-layouts, workflow node kinds, and a full Flow editor.",
    author: "Bibz UI",
    highlight: {
      label: "New families",
      metric: "3",
      caption: "Editor (TipTap), Whiteboard (Excalidraw), and Graph (Sigma.js WebGL) plus advanced Flow tooling.",
    },
    changes: [
      {
        id: "v5-1",
        category: "added",
        title: "Editor family (`registry/editor`) on TipTap",
        detail: "Toolbar, bubble menus, slash commands, mentions, tables, code blocks, safe embeds, and block editor.",
        ref: "#19",
      },
      {
        id: "v5-2",
        category: "added",
        title: "Whiteboard family (`registry/whiteboard`) on Excalidraw",
        detail: "Self-hosted fonts, themed toolbar, shape library, export, collaborators, and static viewer.",
        ref: "#19",
      },
      {
        id: "v5-3",
        category: "added",
        title: "Graph family (`registry/graph`) on Sigma.js (WebGL)",
        detail: "Force/community layouts, dark theme support, search, legend, node details, and minimap.",
        ref: "#19",
      },
      {
        id: "v5-4",
        category: "added",
        title: "Flow auto-layouts (Dagre & ELK), workflow node kinds, FlowEditor & ready-made diagram blocks",
        detail: "Adds org chart, mind map, state machine, workflow builder, and CI pipeline blocks.",
        ref: "#21",
      },
      {
        id: "v5-5",
        category: "added",
        title: "Modular multi-slot resizable Sidebar with 5 animated designs & MobileDock",
      },
    ],
    technicalNotes: ["Published @bibzshop/ui@0.5.0 with TipTap, Excalidraw, Sigma.js, Dagre, and ELK integrations."],
  },
  {
    id: "v0-4-0",
    version: "v0.4.0",
    date: "Dec 9, 2026",
    title: "React Flow Family, DataViews & Spatial WebGL2 Components",
    summary:
      "Ships the complete React Flow family for node graphs and pipelines alongside DataViews, ConstellationGrid, FlexCarousel, AccordionGallery, MediaGrid, SandAway, and Notion-inspired workspace blocks.",
    author: "Bibz UI",
    highlight: {
      label: "New family",
      metric: "flow",
      caption: "Canvas, nodes, handles, edges, toolbar, minimap and inspector built on React Flow.",
    },
    changes: [
      {
        id: "v4-1",
        category: "added",
        title: "React Flow family (`registry/flow`) for interactive node graphs & pipelines",
        detail: "Includes themed FlowCanvas, custom nodes, animated edges, controls, minimap, and layout helpers.",
        ref: "#16",
      },
      {
        id: "v4-2",
        category: "added",
        title:
          "DataViews, ConstellationGrid (Constellation ↔ Fibonacci Sphere), FlexCarousel, AccordionGallery & MediaGrid",
        detail: "Zero-dependency WebGL2 spatial explorers with Canvas2D fallbacks and unified DataView bindings.",
        ref: "#17",
      },
      {
        id: "v4-3",
        category: "added",
        title: "SandAway dissolution effect and Notion-inspired product blocks",
        detail: "Adds roadmap, wiki, and workspace blocks ready to drop into apps.",
      },
      {
        id: "v4-4",
        category: "fixed",
        title: "Renamed RoadmapArea to RoadmapTaskArea to prevent export collisions in @bibzshop/ui",
      },
    ],
    technicalNotes: [
      "Published @bibzshop/ui@0.4.0 to GitHub Packages with full TypeScript declarations.",
      "Spatial WebGL2 components automatically fall back to Canvas2D when WebGL2 is unavailable.",
    ],
  },
  {
    id: "v0-3-0",
    version: "v0.3.0",
    date: "Dec 9, 2026",
    title: "AI Composer Polish, Voice & Grouped Model Selector",
    summary:
      "Refines the AI conversation experience with an auto-hiding sticky prompt composer, searchable grouped model selector, and mobile-ready dictation and voice pills.",
    author: "Bibz UI",
    changes: [
      {
        id: "v3-1",
        category: "added",
        title: "Compact, grouped and searchable ModelSelector",
        detail: "Supports provider grouping, capability metadata, and fast keyboard filtering.",
        ref: "#13",
      },
      {
        id: "v3-2",
        category: "added",
        title: "Sticky AI composer that tucks away while scrolling up",
        detail: "Rebuilt prompt composer with extensible trigger menus and responsive toolbar.",
        ref: "#13",
      },
      {
        id: "v3-3",
        category: "improved",
        title: "SpeechInput, VoicePill and MessageScroller follow active theme effects and mobile viewports",
        ref: "#14",
      },
    ],
    technicalNotes: ["Published @bibzshop/ui@0.3.0 with regenerated icon chunks and updated skill catalog."],
  },
  {
    id: "v0-2-0",
    version: "v0.2.0",
    date: "Dec 9, 2026",
    title: "Agent Studio, Hairline Charts, Planning Views & Global Effect Axis",
    summary:
      "Introduces the global theme effect axis, the Agents family (mascot, avatar, card, 3-column character sheet editor), hairline charts with dot/dither fills, NumberRoll, and upgraded Gantt & BigCalendar views.",
    author: "Bibz UI",
    highlight: {
      label: "Render styles",
      metric: "6",
      caption: "Procedural AgentMascot render styles and six dedicated ActionLoader motion designs.",
    },
    changes: [
      {
        id: "v2-1",
        category: "added",
        title: "Global theme `effect` axis (`none`, `dither`, `dot`, `glass`, `afterglow`, `grainient`)",
        detail: "Targeted effects apply to media, charts, and surfaces without muddying plain backgrounds.",
        ref: "#4",
      },
      {
        id: "v2-2",
        category: "added",
        title: "Agents family: AgentMascot, AgentAvatar, AgentCard, ActionLoader & three-column AgentEditor",
        ref: "#6",
      },
      {
        id: "v2-3",
        category: "added",
        title: "NumberRoll odometer, Hairline charts (`default` / `dot` / `dither`), MicroChart & RatioBalancer",
        detail: "Adds year-over-year, stacked area, donut, radial, combo, Sankey, heatmap, and status-bar demos.",
      },
      {
        id: "v2-4",
        category: "added",
        title: "Guarded approval cards, multi-step question modals, and richer AI citations & activity threads",
        ref: "#10",
      },
      {
        id: "v2-5",
        category: "improved",
        title: "Gantt, BigCalendar, Kanban and DataCells upgraded with hairline headers and mobile layouts",
        ref: "#7",
      },
    ],
    technicalNotes: [
      "Published @bibzshop/ui@0.2.0.",
      "Mobile responsive pass verified down to 375px across primitives, AI, data, and planning views.",
    ],
  },
  {
    id: "v0-1-0",
    version: "v0.1.0",
    date: "Dec 9, 2026",
    title: "Initial Public Registry, Eleven Styles & Showcase Launch",
    summary:
      "First release of Bibz UI: shadcn-compatible registry on React 19 + Tailwind 4 + Radix, five runtime-switchable icon sets, eleven design styles, Anime.js motion primitives, FX surfaces, and the Cloudflare Worker showcase.",
    author: "Bibz UI",
    highlight: {
      label: "Design languages",
      metric: "11",
      caption: "Flat, Modern, Notion, Tonal, Glass, Neumorph, Clay, Brutalist, Myne, Bitmap, and Nothing.",
    },
    changes: [
      {
        id: "v1-1",
        category: "added",
        title: "Core theme engine with 4 axes (palette, style, icon set, fonts) and 11 built-in styles",
      },
      {
        id: "v1-2",
        category: "added",
        title: "Five runtime icon sets (Lucide, Tabler, Phosphor, Hugeicons, Remix) via one unified module",
      },
      {
        id: "v1-3",
        category: "added",
        title: "Composable FX surfaces, Anime.js motion primitives, animated icons, and explorable component Anatomy",
      },
      {
        id: "v1-4",
        category: "added",
        title: "Auth, onboarding, pricing, error, ops and AI blocks plus automated Cloudflare Worker & package release",
      },
    ],
    technicalNotes: [
      "Registry served at https://ui.bibz-lab.fr/r/{name}.json and packaged as @bibzshop/ui.",
      "Includes read-only MCP server (`packages/mcp`) and generated agent skill (`skills/bibz-ui`).",
    ],
  },
];

export function ChangelogPage() {
  return (
    <Page width="wide">
      <Panel className="sm:p-10">
        <ChangelogTimeline
          releases={BIBZ_RELEASES}
          title="Bibz UI Changelog"
          description="Releases, new families, spatial and motion upgrades, and fixes shipped across the @bibz registry and @bibzshop/ui."
        />
      </Panel>
    </Page>
  );
}
