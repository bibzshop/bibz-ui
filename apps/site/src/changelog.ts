/**
 * The library's release notes, newest first: what the /changelog page shows.
 * One release per version of @bibzshop/ui (tests/changelog.test.ts holds the
 * first entry to packages/ui/package.json). `ref` names the registry items a
 * change touches, so a project that installed them by copy knows what to re-add.
 */
import type { ChangelogRelease } from "@/registry/blocks/ui/changelog-timeline";

export const RELEASES: readonly ChangelogRelease[] = [
  {
    id: "v3-0-0",
    version: "3.0.0",
    date: "Dec 22, 2026",
    title: "Everything, redone",
    summary:
      "Every component, block and style was reviewed and redrawn, the package installs a third of the dependencies, and the site has a new Studio and a new Lab. There is no 2.x. Import paths of 1.x still work.",
    changes: [
      {
        id: "300-1",
        category: "breaking",
        title:
          "The package installs 27 dependencies instead of 83. Charts, the rich text editor, flow, graph, 3D, whiteboard and code colouring are optional: one install line per family in the upgrade guide",
        detail: "Read /docs/upgrade. An item added from the registry brings its own packages.",
      },
      {
        id: "300-2",
        category: "breaking",
        title: "React 19.2 is the oldest version supported",
      },
      {
        id: "300-3",
        category: "breaking",
        title: 'A select opens under its trigger; `position="item-aligned"` brings the old behaviour back',
        ref: "select",
      },
      {
        id: "300-4",
        category: "breaking",
        title: "Tooltips wait 300 ms before they open, and no longer need a provider",
        ref: "tooltip",
      },
      {
        id: "300-5",
        category: "breaking",
        title:
          "`text-primary`, `text-success`, `text-warning`, `text-info` and `text-destructive` are inks readable on the page, in every style, light and dark",
        detail: "For the raw fill use the variable, `var(--success)`.",
        ref: "theme",
      },
      {
        id: "300-6",
        category: "breaking",
        title:
          "Props renamed or removed in a few blocks (dashboard shell, page shell, team members, changelog) and in the inputs' `size`: the upgrade guide lists each one",
        ref: "dashboard-shell · page-shell · team-members · changelog-timeline · input",
      },
      {
        id: "300-7",
        category: "added",
        title:
          "One import path per component, `@bibzshop/ui/button`, and lighter CSS by parts: `theme.css`, `skins/<id>.css`, `<family>.css`",
      },
      {
        id: "300-8",
        category: "added",
        title:
          "`themeScript()` paints the visitor's theme before the first paint: no flash on reload or under server rendering",
        ref: "theme",
      },
      {
        id: "300-9",
        category: "added",
        title: "Filter bar and Virtual list",
        ref: "filter-bar · virtual-list",
      },
      {
        id: "300-10",
        category: "added",
        title: "Action bar, Relative time, Show more and Table of contents",
        ref: "action-bar · relative-time · show-more · table-of-contents",
      },
      {
        id: "300-11",
        category: "added",
        title: "Seven blocks: Inbox, File manager, Billing, Command center, and a landing page in three parts",
        ref: "inbox · file-manager · billing · command-center · landing-hero · landing-features · landing-footer",
      },
      {
        id: "300-12",
        category: "added",
        title:
          "Dialogs, sheets and drawers have a body that scrolls between a fixed header and footer, and a `container` to open inside a part of the page",
        ref: "dialog · sheet · drawer",
      },
      {
        id: "300-13",
        category: "added",
        title: "A new palette, Lagoon",
        ref: "theme",
      },
      {
        id: "300-14",
        category: "improved",
        title:
          "The twenty styles were redrawn, each with its own light, handle, tray, switch and chart line, and no text under the AA contrast ratio",
        ref: "theme",
      },
      {
        id: "300-15",
        category: "improved",
        title: "Fields and buttons share one height scale, 32, 36 and 40 px, in every style",
        ref: "input · select · button · date-picker · time-field",
      },
      {
        id: "300-16",
        category: "improved",
        title:
          "Data table: half the JavaScript, sticky header and first column, density, loading and empty states, and edits that show at once",
        ref: "data-table",
      },
      {
        id: "300-17",
        category: "improved",
        title: "Sidebar: half the JavaScript; the phone version loads when it is needed",
        ref: "sidebar",
      },
      {
        id: "300-18",
        category: "improved",
        title:
          "Chat, tools, plans and approvals share one quiet row; code takes its colours from the theme; a streaming answer keeps your place",
        ref: "chat · message · tool · prompt-input · code-block · approval-card",
      },
      {
        id: "300-19",
        category: "improved",
        title: "Dashboard tiles move and resize from the keyboard; every chart has an empty state",
        ref: "dashboard · chart",
      },
      {
        id: "300-20",
        category: "improved",
        title: "Animations share one frame loop, stop when they are off screen and follow reduced motion",
        ref: "theme",
      },
      {
        id: "300-21",
        category: "improved",
        title: "All blocks redone, with loading, empty and error states",
      },
      {
        id: "300-22",
        category: "improved",
        title: "Site: new home, Blocks page, search and navigation. The first load is 70 % lighter",
      },
      {
        id: "300-23",
        category: "improved",
        title:
          "Studio: a live stage with real screens. Pick a look, type a word or shuffle, lock what you like, and export a command, CSS, JSON or a link",
      },
      {
        id: "300-24",
        category: "improved",
        title: "Lab: any component at any width and in any style, two styles side by side, every state at once",
      },
      {
        id: "300-25",
        category: "improved",
        title: "MCP: search gives fewer, better lines and names the packages to add; the skill is a third shorter",
      },
      {
        id: "300-26",
        category: "fixed",
        title: "Names, roles, contrast and focus: 121 demos had an accessibility finding, 2 are left",
      },
      {
        id: "300-27",
        category: "fixed",
        title: "Components work from Next server components, with webpack and Turbopack",
      },
      {
        id: "300-28",
        category: "fixed",
        title: "The arrow keys move through a calendar in every library, and the UI SDK drawer opens on touch screens",
        ref: "calendar · drawer",
      },
      {
        id: "300-29",
        category: "fixed",
        title: "Dialogs, sheets and drawers return focus to what opened them, even without a trigger",
        ref: "dialog · sheet · drawer · alert-dialog",
      },
      {
        id: "300-30",
        category: "fixed",
        title: "A rolling number reads in the right order on a right-to-left page",
        ref: "number-roll",
      },
      {
        id: "300-31",
        category: "fixed",
        title: "A disabled field is no longer sent with its form; a long value in a select ends with an ellipsis",
        ref: "select · multi-select · combobox · money-field · date-picker",
      },
      {
        id: "300-32",
        category: "fixed",
        title: "Environment variables: pasting a development file no longer changes a value shared with production",
        ref: "env-editor",
      },
      {
        id: "300-33",
        category: "breaking",
        title:
          "A style no longer proposes an `effect`: dots and dither are a render now. A saved theme that asked for them keeps them",
        ref: "theme",
      },
      {
        id: "300-34",
        category: "breaking",
        title:
          "Charts, gauges and progress bars follow the page's render; `ChartPatternDefs` ignores `dotRadius`, `dotSpacing`, `ditherPixel` and `washOpacity`",
        detail: 'Flat colour again: `"render": "plain"` in the theme, or `mode="default"` on one chart.',
        ref: "chart · progress · meter",
      },
      {
        id: "300-35",
        category: "breaking",
        title: "`effectFill`, `resolveFillMode`, `DashSparkline` and `DashDonut` are gone",
        detail: "Use `fillMask` and `chartFill`, and `Sparkline` and `Donut` from the micro charts.",
        ref: "chart · dashboard · micro-chart",
      },
      {
        id: "300-36",
        category: "added",
        title:
          "Nerves, how the parts answer a hand: slide, liquid, elastic, snap, ink, soft or still. A mark stretches, snaps or flows, a pressed button pushes its neighbours",
        ref: "theme · selection-mark",
      },
      {
        id: "300-37",
        category: "added",
        title:
          "Render, what a tone is drawn with: dots, pixels, dither, halftone, lines or grain, on one lattice, strong on a landing page and silent in a table",
        detail: '`data-render-role="hero"` turns it up, `data-render="plain"` turns it off.',
        ref: "theme · chart · progress · button",
      },
      {
        id: "300-38",
        category: "added",
        title: "Liquid, the twentieth style: clear drops with a bright rim over vivid colour",
        ref: "style-liquid",
      },
      {
        id: "300-39",
        category: "added",
        title:
          "Form roles: a style sets the shape of the small parts, from a slider's handle to a chart's line, without touching a component",
        ref: "theme · slider · switch · tabs",
      },
      {
        id: "300-40",
        category: "added",
        title: "Four button variants, `gradient`, `inverse`, `glass` and `keycap`, the `xl` size, and a `shape`",
        ref: "button",
      },
      {
        id: "300-theme-scope",
        category: "feature",
        title:
          "ThemeScope: a region wears a style of its own, charts and pictures included, and the page's style stops at its edge",
        ref: "theme",
      },
      {
        id: "300-41",
        category: "added",
        title: "Picture: an image drawn in the page's render, dots, pixels or one bit",
        ref: "picture",
      },
      {
        id: "300-42",
        category: "improved",
        title:
          "Site: one screen cut in several styles on the home page, every component in all twenty styles on its own page, and Behaviour and Render in the Studio and the Lab",
      },
    ],
    technicalNotes: ["Follow the upgrade guide, /docs/upgrade: packages to add, names that changed, new defaults."],
  },
  {
    id: "v1-15-0",
    version: "1.15.0",
    date: "Dec 21, 2026",
    title: "Pick, move, animate",
    summary:
      "The model viewer learns what an assembly tool needs: the point, normal and triangle under the pointer (world and part frames), fast at half a million triangles through a light BVH; highlighted faces; parts moved every frame without React renders; and a gizmo to move or turn the selected part. The parameter panel's header fits a 280 px column in French.",
    changes: [
      {
        id: "1150-1",
        category: "added",
        title:
          "Model viewer: `onPick` and `onHover` with `{ partId, faceIndex, point, normal, partPoint, partNormal, event }`, through a BVH (78 ms to build, 0.01 ms per ray at 500k triangles); hover costs nothing unwired; `coplanarFaces` finds the flat face around a triangle",
        ref: "model-viewer",
      },
      {
        id: "1150-2",
        category: "added",
        title: "Model viewer: `highlightedFaces` per part, drawn in the accent colour from the part's own vertices",
        ref: "model-viewer",
      },
      {
        id: "1150-3",
        category: "added",
        title:
          "Model viewer: `apiRef` with `setTransforms` and `getTransform` to animate parts every frame without React renders or new geometries; `ModelViewerGizmo` moves or turns the selected part (`onTransformChange`)",
        ref: "model-viewer",
      },
      {
        id: "1150-4",
        category: "fixed",
        title:
          "Model viewer: a section's caps read the part's world matrix up to date, and a new plane asks for its own frame, so the first frame after cutting is right",
        ref: "model-viewer",
      },
      {
        id: "1150-5",
        category: "improved",
        title:
          "Parameter panel: below 24rem the presets and reset buttons shrink to icons (the count kept) with tooltips; `labels.presets` names the presets button",
        ref: "parameter-panel",
      },
      {
        id: "1150-6",
        category: "added",
        title: "Icons: Move, in the five sets",
        ref: "icons",
      },
    ],
  },
  {
    id: "v1-14-0",
    version: "1.14.0",
    date: "Dec 21, 2026",
    title: "Printed parts in 3D",
    summary:
      "A new 3D family on react-three-fiber, for apps that design parts to print: a model viewer that takes triangles and shows them on a printer's bed, the look of a printed filament as a material, swatches by the dozen from one shared renderer, and a panel of declared parameters. The scene takes its colours from the style, light and dark; nothing in it knows an app, an API or a CAD engine.",
    changes: [
      {
        id: "1140-1",
        category: "added",
        title:
          "Model viewer: parts as arrays (mm, Z up) with their material, matrix and vertex colours; orbit, framing, preset views, bed grid and build volume, dimensions, section with filled caps, exploded view, click to select; a toolbar of parts",
        ref: "model-viewer",
      },
      {
        id: "1140-2",
        category: "added",
        title:
          "Print material: matte, glossy, silk (anisotropy along the layers), translucent, carbon and metallic finishes with layer lines, as a factory, a hook and an element",
        ref: "print-material",
      },
      {
        id: "1140-3",
        category: "added",
        title:
          "Material swatch: sphere, cube or thin wall, drawn once per look by one shared renderer and kept as an image",
        ref: "material-swatch",
      },
      {
        id: "1140-4",
        category: "added",
        title:
          "Parameter panel: numbers (slider and typed field), switches, text and choices from declared parameters, modified marks, resets, named presets, live and committed changes",
        ref: "parameter-panel",
      },
      {
        id: "1140-5",
        category: "added",
        title: "Icons: Ruler, Expand and Rotate3d, in the five sets",
        ref: "icons",
      },
      {
        id: "1140-6",
        category: "improved",
        title:
          "Package: three, @react-three/fiber, @react-three/drei and @types/three are optional peers of @bibzshop/ui; install them to use @bibzshop/ui/three (the registry items bring them)",
        ref: "model-viewer · print-material · material-swatch",
      },
      {
        id: "1140-7",
        category: "added",
        title:
          "Model viewer and parameter panel: `labels` for every text (to translate) and digits in a `locale`; `formatMillimetres(mm, locale)`",
        ref: "model-viewer · parameter-panel",
      },
      {
        id: "1140-8",
        category: "added",
        title:
          "Model viewer: `creaseAngle` (30° by default) splits the normals of a welded mesh at sharp edges, and framing fits the content's box to the view's aspect",
        ref: "model-viewer",
      },
      {
        id: "1140-9",
        category: "improved",
        title:
          "Material swatch: a rim light and a hairline in the style's strong line colour, so black and white filaments stand out",
        ref: "material-swatch",
      },
      {
        id: "1140-10",
        category: "fixed",
        title:
          "Number field: `aria-label`, `aria-labelledby` and `aria-describedby` on the root now name the input, on the three primitive libraries",
        ref: "number-field",
      },
      {
        id: "1140-11",
        category: "improved",
        title:
          "Color picker: documented that values are normalised to lowercase `#rrggbb`, without rewriting a controlled value",
        ref: "color-picker",
      },
    ],
  },
  {
    id: "v1-13-0",
    version: "1.13.0",
    date: "Dec 17, 2026",
    title: "The engine, redrawn",
    summary:
      "Materials, reveals, motion and atmosphere reworked from design references. Pixel becomes an 8-bit game interface, clay and paper are rebuilt, liquid bends light only at its edge, and the holographic material is gone. The atmosphere is now a finish per part of the interface, and data follows it. Radius, shadow and colour tweaks reach every style, brands included, and a colour scheme is an eight-step scale built from one primary.",
    changes: [
      {
        id: "1130-1",
        category: "breaking",
        title:
          "Material: `holo` and the Holo preset are removed (a stored `holo` reads as the style's own); pixel takes `cell`, `steps` and `depth` instead of `dither`",
        ref: "theme",
      },
      {
        id: "1130-2",
        category: "improved",
        title:
          "Materials: pixel with stepped corners and hard shadows on every control, clay as lit volumes, paper as stacked sheets, legible riso, liquid with an edge lens, dark-mode values and a chrome mercury; drop, inflate and print reveals redone",
        ref: "theme · preset-pixel · preset-arcade · preset-screen · preset-clay · preset-editorial · preset-riso · preset-mercury",
      },
      {
        id: "1130-3",
        category: "breaking",
        title:
          "Atmosphere: `targets` gives each part (ground, blocks, primary, secondary, data, film) its own texture and amount, with `vignette` and `glow` beside them; the former `shaders` and `layer` are still read",
        ref: "theme",
      },
      {
        id: "1130-4",
        category: "improved",
        title:
          "Atmosphere: progress, meters, charts and status bars take their part's texture; grain, paper, dots, lines and a new pixel texture redrawn; dot grid and gradients redrawn",
        ref: "theme",
      },
      {
        id: "1130-5",
        category: "improved",
        title:
          "Animation: glitch redone (channel split, slices, lock-on) with a restrained page version, wipes leave forwards, faster cinema, capped stagger and overlay times, reduced motion honoured by every preset",
        ref: "theme",
      },
      {
        id: "1130-6",
        category: "fixed",
        title:
          "Tweaks: radius, shadow and exact colours apply on every style, brands included; effects add to a shadow instead of replacing it; a light preview inside a dark page stays light",
        ref: "theme · styles-all",
      },
      {
        id: "1130-7",
        category: "improved",
        title:
          "Neumorphism: real paired relief, distinct button variants, pressed states, wells for fields; Ocean, Forest, Amber and the custom palette pass AA on their primary",
        ref: "style-neumorph · theme",
      },
    ],
  },
  {
    id: "v1-12-0",
    version: "1.12.0",
    date: "Dec 15, 2026",
    title: "Personas, the full kit",
    summary:
      "Every persona design now draws the whole wardrobe: thirteen parts, from the body shape to the legs, the arms, what is worn on the back and an aura around. Morph is rebuilt as a living mass of glossy goo, paper and line are redrawn, pixel and bitmap gain everything they lacked, and a fifth kind arrives, the entity: a presence made of night sky. The Persona Creator becomes a real character configurator. Low poly and clay are gone, and so is the creature.",
    changes: [
      {
        id: "1120-1",
        category: "improved",
        title:
          "Persona: every design (pixel, bitmap, morph, paper, line) draws all thirteen parts — shape, face, eyes, mouth, hat, hands, item, feet, pattern, faceAcc, neck and the new `back` and `aura`",
        ref: "persona · agent-mascot",
      },
      {
        id: "1120-2",
        category: "added",
        title:
          "Persona: the `entity` kind, new hats (helmet, hood), tentacle hands and feet, hover feet; morph is a shaded mass of goo",
        ref: "persona",
      },
      {
        id: "1120-3",
        category: "improved",
        title:
          "PersonaCreator: a picker for every part, by category, tone, second colour and glow, presets, random and reset",
        ref: "persona-creator · agent-editor",
      },
      {
        id: "1120-4",
        category: "breaking",
        title:
          "Persona: the `lowpoly` and `clay` designs and the `creature` kind; `readPersonaLook` reads them as `morph` and `entity`",
        ref: "persona",
      },
    ],
  },
  {
    id: "v1-11-0",
    version: "1.11.0",
    date: "Dec 15, 2026",
    title: "Personas, a calmer dashboard, carved selection corners",
    summary:
      "Agents get personas: six art directions, each drawn its own way, five kinds and the eight moods, picked in a Persona Creator that plugs into the agent editor. The dashboard is rebuilt on composable tiles that scroll, with four interaction modes. Cards can carve a corner around their selection dot, file uploads stack, and shells hide the sidebar trigger with its separator.",
    changes: [
      {
        id: "1110-1",
        category: "added",
        title:
          "Persona: low poly, morph, clay, paper, line and bitmap designs × robot, creature, spirit, orb, humanoid",
        ref: "persona",
      },
      {
        id: "1110-2",
        category: "added",
        title: "PersonaCreator, and the agent editor stores a persona that every avatar and card follows",
        ref: "persona-creator · agent-editor · agent-avatar · agent-card",
      },
      {
        id: "1110-3",
        category: "improved",
        title:
          'Dashboard: composable tiles (header, content, footer) whose content scrolls; `interaction` static, reorder, resize or free; no hover line; drag from the header (`dragFrom="tile"` for the old way)',
        ref: "dashboard · dashboard-analytics",
      },
      {
        id: "1110-4",
        category: "added",
        title: '`indicator="notch"`: the selection dot carves the card\'s corner and the border wraps around it',
        ref: "image-select · choice-cards",
      },
      {
        id: "1110-5",
        category: "added",
        title: "File upload `layout`: list, a stack of cards or a row of overlapping thumbnails",
        ref: "file-upload",
      },
      {
        id: "1110-6",
        category: "fixed",
        title:
          "`SidebarTriggerGroup` and `useSidebarLayout()`: the trigger's separator goes with it in flyout design; the effective layout is exposed as a hook and `data-sidebar-*` attributes",
        ref: "sidebar · app-shell · dashboard-shell",
      },
    ],
  },
  {
    id: "v1-10-0",
    version: "1.10.0",
    date: "Dec 15, 2026",
    title: "Open the Dial any way",
    summary:
      "The Dial no longer needs its round button. A DialHotspot opens it from a corner or a strip of the side on a tap, a double tap, a held press or a swipe in from the edge, and a handle opens or closes it from any event of your own; a floating dial then opens right where the event happened.",
    changes: [
      {
        id: "1100-1",
        category: "added",
        title:
          "dial: DialHotspot (gesture tap, double-tap, hold or swipe; layer; reach) and handle on Dial (open(layer, at), close(), toggle())",
        ref: "dial",
      },
      {
        id: "1100-2",
        category: "improved",
        title:
          "dial: without a button the rings start closer to the corner or side; a floating dial keeps room for its first ring",
        ref: "dial",
      },
    ],
  },
  {
    id: "v1-9-0",
    version: "1.9.0",
    date: "Dec 15, 2026",
    title: "A Dial that spins",
    summary:
      "The Dial's rings now spin: a scroll turns them as far as you go and a fling coasts on, then both land on the nearest notch, picking every name they pass. An oval's rings keep their thickness all the way round, every name takes the same room on every ring (a short list loops instead of stretching), and a new veil backdrop fades the page out like a dialog while each pick can show its own block.",
    changes: [
      {
        id: "190-1",
        category: "added",
        title:
          "dial: backdrop (scrim, veil, none); content on a ring's items, a block shown in the free corner while that name is picked",
        ref: "dial",
      },
      {
        id: "190-2",
        category: "improved",
        title:
          "dial: a scroll turns a ring freely and a fling coasts with inertia, both snapping to a notch; a tap still moves one notch; DialSlider scrolls smoothly too",
        ref: "dial",
      },
      {
        id: "190-3",
        category: "fixed",
        title:
          "dial: oval rings were stretched (thick at the ends, thin at the sides); every ring now has the same tile size, and the pick's chip no longer covers the lens on a phone",
        ref: "dial",
      },
    ],
  },
  {
    id: "v1-8-0",
    version: "1.8.0",
    date: "Dec 15, 2026",
    title: "Shape the Dial",
    summary:
      "The Dial takes more settings: its rings can be arcs, ovals or straight rows; turn the whole fan, set how much it covers, how thick each ring is, the gap between rings and the room each name takes. A new DialSlider is a ring you drag a number along. Rings fold in when the dial closes, and holding the button while it is open folds one set away and fans the other out. The site's switcher now picks what to change on an inner ring and its options on the outer one, with radius and effect sliders on hold.",
    changes: [
      {
        id: "180-1",
        category: "added",
        title:
          "dial: shape (arc, oval, line), span, rotate, thickness, gap, itemSize and squash on Dial; thickness and itemSize per ring; DialSlider, a ring for a number",
        ref: "dial",
      },
      {
        id: "180-2",
        category: "improved",
        title:
          "dial: rings fold in on close, outermost first; a hold while open swaps layers (fold, then fan out); the pick pulses at each notch and names pop in as a ring opens",
        ref: "dial",
      },
    ],
  },
  {
    id: "v1-7-1",
    version: "1.7.1",
    date: "Dec 15, 2026",
    title: "Turn the Dial, not the page",
    summary:
      "A swipe or a scroll over the Dial's rings turns the ring instead of scrolling the page behind; past the rings the page scrolls as usual.",
    changes: [
      {
        id: "171-1",
        category: "fixed",
        title: "dial: a touch swipe or a mouse wheel over the rings no longer scrolls the page under the open dial",
        ref: "dial",
      },
    ],
  },
  {
    id: "v1-7-0",
    version: "1.7.0",
    date: "Dec 15, 2026",
    title: "A Dial worth turning",
    summary:
      "The Dial gets a real design pass. Four appearances (segments, a toothed track under a lens, frosted glass, minimal names on a rail), three sizes, rings that fan out from the lens, a chip or a hub naming the pick, a floating wheel that turns its back to the nearest edge, and a cog that turns into a close button.",
    changes: [
      {
        id: "170-1",
        category: "added",
        title:
          "dial: appearance (segments, track, glass, minimal) and size (sm, md, lg); items take an icon and a colour swatch; a readout chip, or a hub in fullscreen, names the pick",
        ref: "dial",
      },
      {
        id: "170-2",
        category: "fixed",
        title:
          "dial: names centred on their tiles, the pick kept under the lens when the stage resizes, frosted rings no longer blur a square, a floating wheel near an edge opens as a half or a quarter",
        ref: "dial",
      },
    ],
  },
  {
    id: "v1-6-0",
    version: "1.6.0",
    date: "Dec 15, 2026",
    title: "The Dial turns into a radial menu",
    summary:
      "The Dial is now what it was meant to be: a round button that opens rings of options around itself. Tap for one set of rings, hold for another, turn any ring and the pick applies live. It opens as a quarter from a corner, half a wheel along a side, whole wheels over the page, or around a button you drag anywhere. The site's design button is one.",
    changes: [
      {
        id: "160-1",
        category: "breaking",
        title:
          "dial: rebuilt as a radial menu: Dial, DialTrigger, DialLayer (on tap or hold) and DialRing; variants corner, edge, fullscreen and floating; DialMenu and its popover are gone",
        ref: "dial",
      },
    ],
  },
  {
    id: "v1-5-0",
    version: "1.5.0",
    date: "Dec 15, 2026",
    title: "Spin the design",
    summary:
      "A new Dial: a cogwheel you spin to pick a value, live. The site's design button is now a round cog that opens one wheel per layer (look, style, material, motion, backdrop, mode). The engine got a performance pass, and the looks a contrast pass.",
    changes: [
      {
        id: "150-1",
        category: "added",
        title:
          "Dial: a looping cogwheel picker (drag, scroll, arrow keys or tap) with live and settled callbacks; DialMenu puts one wheel per category behind a round button",
        ref: "dial",
      },
      {
        id: "150-2",
        category: "improved",
        title:
          "Performance: the aurora drifts on the compositor instead of repainting the page, the pointer no longer restyles the whole document on every move, entrances cost one reflow per container, the goo layer sleeps until used, dither and ascii stop drawing off screen",
        ref: "theme · dither · ascii",
      },
      {
        id: "150-3",
        category: "fixed",
        title:
          "Contrast: toast descriptions follow the theme in dark looks; brutalist and bitmap selected rows and soft buttons read; clay, riso, crystal, frost and mercury colours retuned so text over them reads",
        ref: "sonner · theme",
      },
      {
        id: "150-4",
        category: "fixed",
        title: "Site: on a phone, swiping inside a component that drags sideways itself no longer also changes page",
      },
    ],
  },
  {
    id: "v1-4-0",
    version: "1.4.0",
    date: "Dec 15, 2026",
    title: "Every corner, and a phone that swipes",
    summary:
      "A second polish pass reaches the components and templates the first one missed, looked at in four themes and on phones. On a phone the site is now the component alone: its variants stack as full-screen cards as you scroll, the docs follow, and a swipe brings the next component.",
    changes: [
      {
        id: "140-1",
        category: "fixed",
        title:
          "Glass, afterglow and shimmer effects no longer override a component's positioning; big-calendar time-grid events sit at their times again; tooltips read on translucent materials",
        ref: "theme · big-calendar · tooltip · image-compare · image-viewer",
      },
      {
        id: "140-2",
        category: "improved",
        title:
          "Data table keeps locked columns pinned on phones, Gantt opens readable on phones, flow graphs never fit below 45%, flow and graph templates fill the stage",
        ref: "data-table · gantt · flow · flow-layout · dashboard",
      },
      {
        id: "140-3",
        category: "improved",
        title:
          "Templates: app-shell, onboarding and error pages fill the stage, pricing aligns with subgrid, richer dashboard, kanban, tables, team members and email composer",
        ref: "app-shell · onboarding · error-pages · pricing · dashboard-analytics · kanban-issues · table-users · team-members · email-composer · calendar-planning",
      },
      {
        id: "140-4",
        category: "improved",
        title:
          "Components: realistic demos and state fixes for menubar, navigation-menu, scroll-area, carousel, media-player, tree, choice-cards, time-field, date and colour pickers; denser floating panes in liquid",
        ref: "menubar · navigation-menu · scroll-area · carousel · media-player · tree · choice-cards · time-field · date-picker · color-picker",
      },
      {
        id: "140-5",
        category: "added",
        title: "AlignCenter and AlignRight icons",
        ref: "icons",
      },
    ],
  },
  {
    id: "v1-3-0",
    version: "1.3.0",
    date: "Dec 15, 2026",
    title: "Layers you can feel",
    summary:
      "The engine gets its punch: glass and liquid now refract colourful orbs or poster shapes, controls react in the material's own way (liquid swells and squashes, clay lifts and sinks, pixel snaps), pages and panels cascade in, fields land their focus and shake when invalid, pages cross-fade with the animation preset, and seedTheme draws a whole theme from a word. Every family got a polish pass.",
    changes: [
      {
        id: "130-1",
        category: "added",
        title:
          "Engine: orbs and shapes backdrops, data-enter entrance cascade, field motion (focus, invalid shake, check draw), progress grow-in, view transitions, per-material control interactions, seedTheme; liquid refracts live only on floating panes",
        ref: "theme",
      },
      {
        id: "130-2",
        category: "added",
        title:
          "Five themes: Crystal, Mercury, Fanzine, Clay, Screen; Liquid, Holo, Riso, Frost, Poster, Soft and Arcade retuned",
        ref: "preset-crystal · preset-mercury · preset-fanzine · preset-clay · preset-screen · preset-liquid · preset-riso",
      },
      {
        id: "130-3",
        category: "improved",
        title:
          "Tabs slide a stretching indicator (a lens in liquid); the segmented control thumb stretches the same way; card gains CardMedia and an aligned CardAction; table gains numeric and sticky options",
        ref: "tabs · segmented-control · card · table",
      },
      {
        id: "130-4",
        category: "improved",
        title:
          "Overlays and feedback: opaque alert and banner tints, larger dialog and sheet close targets, aligned menu indicators, shimmer skeleton, coloured toast icons; the mobile sidebar no longer pops the keyboard",
        ref: "alert · banner · dialog · sheet · dropdown-menu · context-menu · skeleton · sonner · empty · sidebar",
      },
      {
        id: "130-5",
        category: "improved",
        title:
          "Forms: radio indicator pops in, native-select stretches, every demo with labels and hints; collapsible animates; resizable grip, breadcrumb ellipsis and loading buttons fixed",
        ref: "radio-group · native-select · recurrence-picker · shortcut-recorder · collapsible · resizable · breadcrumb · button",
      },
      {
        id: "130-6",
        category: "improved",
        title:
          "Motion, data and AI: number-roll follows the motion roles, text-rotate and typewriter and canvas loops pause offscreen, flow editor usable on phones, editor prose balanced, missing surface utilities added",
        ref: "number-roll · text-rotate · text-typewriter · constellation-grid · flex-carousel · flow-editor · rich-text-editor · whiteboard-toolbar · status-capsule · settings",
      },
    ],
  },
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
        ref: "preset-liquid · preset-pixel · preset-riso · preset-editorial",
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
