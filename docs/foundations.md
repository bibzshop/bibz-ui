# Foundations

The library choices every Bibz UI component follows. Decided on 2026-12-08 after a study of the ecosystem (versions, licences and docs checked that day); the long version, in French, is `docs/etudes/bibz-ui-fondations.md` in `bibzshop/bibzshop`.

## Base

- **shadcn/ui** is the base (CLI 4.24). Primitives on **Radix** (`radix-ui`), as in Myne. shadcn now defaults to Base UI; registry URLs keep room for a style segment so a Base UI variant can be served later.
- One style, `bibz` (from `new-york`). React 19, Tailwind 4, TypeScript strict, `cn` = clsx + tailwind-merge.

## Icons — five sets, one module

- Lucide (base names), Tabler, Phosphor, Hugeicons, Remix: the five sets the shadcn CLI knows. Remix is under the Remix Icon License 1.0 (not open source; allowed inside a larger work), shipped as an optional set.
- Components import icons only from `@/registry/core/lib/icons`. The theme switches the set at run time; non-Lucide sets are lazy chunks.
- One icon per import, never a barrel (except Remix, which has none): `lucide-react/icons/<kebab>`, `@tabler/icons-react/icons/Icon<X>`, `@phosphor-icons/react/dist/csr/<X>`, `@hugeicons/core-free-icons/<X>Icon`.
- The map (`scripts/icons/map.json`, Lucide name → the four others) is the one source; `pnpm icons` validates every entry against the packages and generates the module. A name without an equivalent keeps its Lucide drawing.
- Animated icons come later, behind one `AnimatedIcon` that falls back to the static icon.

## Motion — one library, four layers

1. **CSS**: motion roles per style (`--motion-duration-*`, `--motion-ease-*`, distances) → Tailwind utilities (`duration-base`, `ease-enter`, `animate-enter|exit|rise`, `press`, `lift`), plus `tw-animate-css` for Radix open/close.
2. **Native transitions**: React 19.3 `<ViewTransition>` for page and state swaps (optional).
3. **Motion** (`motion`, 15.x) for presence, layout, gestures, springs, scroll and text. Use `useMotionPreset()` from `@/registry/core/lib/motion` so timings follow the style.
4. **Canvas / WebGL** for backgrounds and textures (the `fx` family): client-only, lazy, with a static CSS fallback, paused off-screen.

GSAP, Lottie and Rive are not in the core. Reduced motion has one rule: OS setting or `data-motion="reduced"` → distances drop to zero (fades stay), Motion gets `reducedMotion="user"`, WebGL shows a still frame.

## Theme — four axes and the mode

| Axis    | Values                                                                 | Where                                          |
| ------- | ---------------------------------------------------------------------- | ---------------------------------------------- |
| Colours | `default` + 10 palettes + `custom` (hue, chroma)                       | `data-palette`, `--custom-h`, `--custom-c`     |
| Design  | the 20 of `styles/skins/`; nerves, render; texture 0–2.2               | `data-skin`, `data-nerves`, `data-render`      |
| Icons   | lucide, tabler, phosphor, hugeicons, remix; stroke; duotone            | `lib/icons` store                              |
| Fonts   | body / display / code from a short Fontsource list, or the style's own | `--type-body`, `--type-display`, `--type-code` |

shadcn token names stay (`--background`, `--primary`, `--radius`…), as aliases of Myne's roles (surfaces by elevation, lines, fills, shapes, depth). A theme is a named JSON of the four axes (`registry/themes/presets/`), exported as CSS and as a registry item.

## Big components — sources

| Component         | Source                                        |
| ----------------- | --------------------------------------------- |
| Data table / grid | Myne's grid (TanStack Table)                  |
| Kanban            | Maestro's                                     |
| Calendar          | Myne's (react-big-calendar)                   |
| Dashboard         | Myne's (react-grid-layout), API calls removed |
| Charts            | shadcn `chart` on Recharts 3                  |
| Editor            | Myne's (CodeMirror, markdown)                 |
| AI / chat         | Myne's and Maestro's AI elements              |
| Gantt             | copied from ReUI (MIT), notice kept           |

## Licences

Copy only from MIT / Apache-2.0 / ISC sources and record them in `THIRD_PARTY_NOTICES.md`: shadcn/ui, Magic UI, Motion Primitives, Cult UI, Eldora UI, SmoothUI, ReUI, Kibo UI, Dice UI, tablecn, prompt-kit, Vercel AI Elements, ogl, Paper shaders. **Never copy** React Bits, Animate UI (both MIT + Commons Clause), Aceternity UI, Skiper UI, Motion+ FX, lucide-animated: they are models for the form only.

## Registry and site

- `registry.json` includes one registry per family; item names are short, lowercase, hyphenated. Every file has a `target`. Themes, fonts and presets are items too.
- The site (Vite + React Router, static) is generated from the registry and the demo files: a page per item with preview, variants, install command, code and props; a theme builder; `llms.txt`.

## v2 — decided with Leo on 2026-12-08 (supersedes the above where they differ)

**A flat base, styles as full design languages.** The components' default look is flat and neutral; it carries no identity. A _style_ brings the identity: its values (surfaces, shapes, depth, type, motion), its recipes for the few components whose structure changes (underlined vs pill tabs, filled vs outlined fields), and its defaults for the other axes (palette, icon set, fonts, effects). "Myne" (mono, ASCII, dither) is one style among the others (20 in 3.0). A new style is one file plus its metadata, written against `docs/style-contract.md` and checked by `pnpm style:check` — it must be producible by an agent from a one-line brief ("a Notion-like style").

**Composition first, like shadcn.** Every component is made of small named parts (`Card`, `CardHeader`, `CardTitle`…) that accept `className`, spread their props, expose `data-slot`, and take `asChild` where a part may be another element. A bigger component never hard-codes its children: a kanban column renders whatever card it is given, a card renders any header, action or media. A _pattern_ is a specialised component composed from primitives (a poster card for a film, an agent card): it lives in `registry/patterns/`, depends on the primitives through `registryDependencies`, and adds only what is specific.

**Families and categories.**

- `base` — Primitives, each tagged with one usage category: `actions`, `forms`, `overlays`, `navigation`, `display`, `feedback`, `layout`.
- `patterns` — specialised compositions.
- `data` (with `gantt`) — data-heavy components.
- `ai`, `fx`, `motion` — AI, effects, animated components.
- `blocks` — templates: a ready-made variant of a component with realistic data (`kanban-issues`, `table-users`, `gantt-roadmap`), type `registry:block`.

**Data libraries.** Tables: TanStack Table, with TanStack Virtual for long lists. Drag and drop: `@dnd-kit/react` (the toolkit's current API; the legacy `@dnd-kit/core` has had no release since 2024), one library for kanban, sortable lists, column and row reordering. Charts: Recharts. Dashboard: react-grid-layout. Editor: CodeMirror.

**Animation.** Motion (`motion/react`) for a component's life: open, close, layout, gestures — things tied to React's render. **Anime.js** (`animejs` 5) for choreography: animated text, staggered reveals, SVG drawing, counters, scroll scenes — the `motion` family and the showcase. Both read the style's motion roles and obey reduced motion.

**3D.** three.js / React Three Fiber only in `apps/site`, never in the library. _Superseded on 2026-12-21 (Leo):_ the `three` family brings three 0.186.1, `@react-three/fiber` 9.8.2 and `@react-three/drei` 10.7.9 into the library for the 3D views of printed parts (model viewer, print material, swatch, parameter panel). They take triangles and numbers only: no CAD kernel, no app, no API.

**Icons and fonts.** Every Lucide name, with generated equivalents in the other four sets; an icon explorer on the site. About fifty fonts sorted by genre (sans, serif, mono, display, pixel).

**Weight.** _Decided for 3.0 (December 2026)._ `@bibzshop/ui` depends on what its light families use (core, base, patterns, motion, fx, gantt, agents); what a single heavy family needs (TipTap, CodeMirror, Recharts, React Flow, Sigma, three, Excalidraw, Shiki, the icon sets, the other primitive libraries) is an optional peer. The registry's items install theirs by themselves. `pnpm size` keeps both true.

**Dependencies.** Exact versions, old enough to pass pnpm's minimum release age: never add a `minimumReleaseAgeExclude` entry to make a too-recent version install — pick the previous version.
