# The style contract

A **style** is a design language: Flat, Modern, Notion, Glass, Neumorphism, Myne… Picking one changes how every component looks and moves, without touching a component. This page is what a style may do, and how to write a new one.

## How it works

Components are flat and neutral. They never state a colour, a radius or a shadow: they read **roles** (`bg-surface-raised`, `border-line`, `rounded-(--card-radius)`, `shadow-(--card-shadow)`, `duration-base`). The base (`registry/core/styles/roles.css`) gives every role a neutral value. A style is one CSS file, `registry/core/styles/skins/<id>.css`, that gives some roles another value, on the element that carries `data-skin="<id>"` — `<html>`, or any subtree.

A component is drawn by four layers, and a style owns the second:

| Layer    | Says                                                                                     | Written in       | A style                 |
| -------- | ---------------------------------------------------------------------------------------- | ---------------- | ----------------------- |
| Skeleton | the parts, the states, the height of a control                                           | the component    | never touches it        |
| **Skin** | the value of every role: colour, line, depth, type, and the **shape of the small parts** | `skins/<id>.css` | is this                 |
| Nerves   | what happens between two states                                                          | `nerves.css`     | proposes one: `@nerves` |
| Render   | what a tone is drawn with                                                                | `render.css`     | proposes one: `@render` |

`docs/engine.md` describes the last two. A style writes neither their tokens nor their marks: it names the one that suits it, and the user may choose another.

Three things a style owns, from the most to the least common:

1. **Values** — the roles. This is 95% of a style. The form roles are where it is recognised first: a handle, a tray and a mark say "clay" or "instrument" before any colour does.
2. **Recipes** — a few CSS rules on a component's parts, for the rare case where the _structure_ of a component changes (underlined tabs instead of a pill, a field that is only a bottom line). Kept short on purpose.
3. **Defaults for the other axes** — the palette, icon set, fonts, nerves, render and effect level the style proposes when it is picked. The user's own choice still wins.

A style never sets the accent colour (`--primary`): that is the **palette**'s job, and the two compose. A style must look right with every palette.

## The file

```css
/*
 * @id notion
 * @name Notion
 * @description One line: what it looks like and what it is for.
 * @swatch oklch(1 0 0) oklch(0.93 0.004 80) oklch(0.25 0.006 60)
 * @kind brand
 * @palette graphite
 * @icons lucide regular
 * @font-body inter
 * @font-display source-serif
 * @font-code jetbrains-mono
 * @nerves ink
 * @texture 0
 *
 * The idea, in a paragraph: what the style separates with (tone, lines, depth),
 * its corners, its type, how it moves. Write it first; the values follow from it.
 */
[data-skin="notion"][data-skin] {
  /* roles, light */
}

:is(.dark, .dark :not([data-light], [data-light] *))[data-skin="notion"][data-skin] {
  /* only the roles whose value differs in dark */
}

@layer bibz-recipes {
  /* inside: @scope ([data-skin="notion"]) to ([data-skin]:not([data-skin="notion"])) { … } */
  :scope [data-slot="tabs-list"] {
    /* a structural change, on a part */
  }
}
```

The role defaults live in four files: `roles.css` (look), `roles.form.css` (the small parts), `roles.motion.css` (tempo), `roles.effects.css` (textures).

`@font-*` and `--type-*` are two different things. `--type-body|display|code` in the rule is the style's OWN stack: what shows when the theme's font is "the style's own" (always write it, with fallbacks). `@font-*` in the header only names the font the builder proposes when the style is picked; it must be an id of `lib/fonts.ts` whose roles include that slot.

Header: `@id` (the file name), `@name`, `@description` (one line), `@swatch` (2 or 3 colours for the picker chip: page, a surface or line, the ink) and `@kind` (`aesthetic` for general design styles like Flat, Glass or Clay, or `brand` for recognizable product/brand design systems like Apple, Claude, Linear or Notion) are required. `@palette`, `@icons <set> [light|regular|bold]`, `@font-body`, `@font-display`, `@font-code` (ids from `registry/core/lib/fonts.ts`) `@nerves` (`slide`, `liquid`, `elastic`, `snap`, `ink`, `soft`, `still`), `@render` (`plain`, `dot`, `pixel`, `dither`, `halftone`, `lines`, `noise`), `@material` and `@texture` (0–2.2) are the optional defaults. Without them a style is `slide`, `plain`, and its own surfaces. `@render` shows only when `@texture` is above 0: write both.

The selector is written twice on purpose (`[data-skin="x"][data-skin]`): it buys the specificity that beats the base from any import position, and it matches a nested element, so a preview tile can wear a style of its own. The dark rule is `:is(.dark, .dark :not([data-light], [data-light] *))[data-skin="x"][data-skin]`: inside a dark page, an element marked `data-light` (a preview tile in light mode, set by `applyTheme`) is a light island no dark rule reaches.

## The roles

A root rule may set only these (the lists live in `registry/core/lib/roles.ts`; `pnpm style:check` enforces them), plus private variables named `--<id>-*`.

| Group            | Roles                                                                                                                                                                                                                                                                            | What they are                                                                                                                                                                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces         | `--surface-page`, `-sunken`, `-base`, `-raised`, `-overlay`, `-floating`                                                                                                                                                                                                         | By elevation: the ground; wells; the rail and flush rows; cards; menus and popovers; dialogs, sheets, toasts                                                                                                                                          |
| Depth            | `--surface-<level>-shadow`, `-sheen`, `-backdrop`                                                                                                                                                                                                                                | Per elevation: box-shadow (never `none`: use `0 0 0 0 transparent`), background-image, backdrop-filter                                                                                                                                                |
| Ground           | `--page-backdrop`, `--page-backdrop-size`, `--scrim`, `--scrim-backdrop`, `--rail-sheen`                                                                                                                                                                                         | The page's own image; the layer behind a modal; the rail's wash                                                                                                                                                                                       |
| Text             | `--text`, `--text-muted`, `--text-subtle`, `--text-inverse`                                                                                                                                                                                                                      | Strongest to faintest; the ink on the inverse surface                                                                                                                                                                                                 |
| Inks             | `--ink-floor`, `--ink-ceiling`, `--primary-ink`, `--success-ink`, `--warning-ink`, `--info-ink`, `--destructive-ink`                                                                                                                                                             | The accent and the status colours used as TEXT: their fill, held to a readable lightness. A style moves them with `--ink-floor` and `--ink-ceiling` (a ground neither near white nor near black); the `--*-ink` variables are results, for custom CSS |
| Seeds            | `--shade`, `--accent-seed`                                                                                                                                                                                                                                                       | What every shadow is mixed from (the ground in its own shade); what a style reads to tint its own surfaces and text with the accent                                                                                                                   |
| Lines            | `--line-subtle`, `--line`, `--line-strong`, `--line-control`                                                                                                                                                                                                                     | Rules and borders; `control` is a field's outline                                                                                                                                                                                                     |
| Fills            | `--fill-secondary`, `--fill-muted`, `--fill-hover`, `--fill-hover-text`, `--fill-selected`, `--fill-selected-text`, `--fill-selected-muted`, `--fill-thumb`, `--field-fill`, `--control-fill-outline`, `--control-fill-outline-hover`, `--fill-destructive`, `--surface-inverse` | A secondary control, a well, a hovered row and its ink, a selected row with its ink and its quiet ink, a segmented control's thumb, a field, the outline button, a destructive fill, a tooltip                                                        |
| Shape            | `--shape-sm`, `-md`, `-lg`, `-xl`, `-2xl`, `--shape-pill`                                                                                                                                                                                                                        | The radius scale: `rounded-sm…2xl` map onto it                                                                                                                                                                                                        |
| Controls         | `--control-shadow`, `--control-shadow-pressed`, `--control-shadow-quiet`, `--selected-shadow`                                                                                                                                                                                    | A button at rest, pressed; a ghost button; a selected nav row                                                                                                                                                                                         |
| Type             | `--type-body`, `--type-display`, `--type-code`, `--type-code-adjust`, `--type-tracking`, `--type-tracking-display`, `--type-case-display`, `--type-weight-display`                                                                                                               | Faces (always with fallbacks), a `font-size-adjust` for a code face with a small x-height, tracking, the case and weight of titles                                                                                                                    |
| Motion           | `--motion-duration-instant…slower`, `--motion-ease-standard`, `-enter`, `-exit`, `-emphasized`, `-spring`, `--motion-bounce`, `--motion-distance`, `--motion-scale-enter`, `--motion-press-scale`, `--motion-lift`, `--motion-stagger`                                           | The style's tempo; CSS and the animation libraries both read them                                                                                                                                                                                     |
| Effects          | `--fx-pattern`, `--fx-ink`, `--fx-<slot>`, `--fx-<slot>-gain`                                                                                                                                                                                                                    | Which engine (`dither`, `ascii`, `gradient`, `solid`, `liquid-glass`, `none`) paints each slot (`page`, `header`, `hero`, `chat-backdrop`, `card-corner`, `empty-state`, `dialog`, `activity`), in which trame (`dot`, `block`, `ascii`, `led`)       |
| Component tokens | `--card-radius`, `--card-shadow`, `--button-radius`, `--button-shadow`, `--field-radius`, `--badge-radius`, `--overlay-radius`, `--nav-radius`…                                                                                                                                  | Where a role is the wrong grain: a pill button on square cards. Each defaults to a role                                                                                                                                                               |

### The form roles

How the small parts are built. Defaults and one comment per role in `roles.form.css`; the list is `FORM_ROLES`. This is the first place to work after the surfaces.

| Part            | Roles                                                                                                                                                                                            | What they are                                                                                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button          | `--button-px`, `-weight`, `-tracking`, `-case`, `-sheen`, `-line`, `-press-x`, `-press-y`                                                                                                        | `px` multiplies the side padding of every size; `line` outlines a **filled** button; `press-x/y` is where it goes under the finger (a hard-shadow button lands on its shadow) |
| Tray            | `--tray-fill`, `-line`, `-shadow`, `-radius`, `-pad`, `-gap`                                                                                                                                     | What holds a set of choices: tabs, a segmented control, a toggle group                                                                                                        |
| Mark            | `--mark-fill`, `-sheen`, `-line`, `-shadow`, `-radius`, `-text`                                                                                                                                  | The piece that shows the chosen one. Its corner follows the tray's, less the pad                                                                                              |
| Underline       | `--underline-size`, `-radius`, `-fill`                                                                                                                                                           | The line under a tab, in the variants that have one                                                                                                                           |
| Slider track    | `--slider-track` (its thickness), `-track-radius`, `-track-fill`, `-track-line`, `-track-line-width`, `-track-shadow`, `--slider-range-fill`, `-range-sheen`, `--slider-gap`                     | `gap` opens the track on each side of the handle                                                                                                                              |
| Slider handle   | `--slider-thumb-w`, `-h`, `-radius`, `-fill`, `-sheen`, `-line`, `-line-width`, `-shadow`, `-press`                                                                                              | `w` along the track, `h` across it: 16 by 16 is a ball, 4 by 36 a bar, 3 by 26 a needle. `press` is its scale while held                                                      |
| Switch          | `--switch-w`, `-h`, `-pad`, `-radius`, `-line`, `-line-width`, `-fill`, `-fill-on`, `-sheen`, `-shadow`, `--switch-thumb-w`, `-h`, `-radius`, `-fill`, `-fill-on`, `-shadow`, `-off`, `-stretch` | The thumb travels what the track leaves it, so any size works. `off` is its scale at rest, `stretch` how much it widens under the press                                       |
| Checkbox, radio | `--check-size`, `-radius`, `-line-width`, `-line`, `-fill`, `-shadow`, `-stroke`                                                                                                                 | `stroke` is the weight of the tick                                                                                                                                            |
| Progress, meter | `--progress-size`, `-radius`, `-line`, `-line-width`, `-shadow`, `-sheen`, `-mask`                                                                                                               | `mask` cuts the fill into blocks or ticks; the render then stands aside                                                                                                       |
| Badge           | `--badge-weight`, `-tracking`, `-case`, `-line`                                                                                                                                                  |                                                                                                                                                                               |
| Chart           | `--chart-line-width`, `-line-cap`, `-curve`, `-wash`, `-glow`, `-grid`, `-bar-radius`, `-bar-line`                                                                                               | `curve` is `monotone`, `linear`, `step` or `natural`; `wash` the opacity at the top of an area; `grid` a dash                                                                 |

- `*-fill` and `*-line` are colours, `*-sheen` a background-image, `*-shadow` a box-shadow (never `none`: `0 0 0 0 transparent`), the others lengths or numbers.
- **The height of a button, a field or a tray is not a role.** Two styles never disagree on the height of a row. A style changes padding, weight, corner, line, sheen and depth.
- The parts nest: a mark's corner is its tray's less the pad. If you set `--tray-radius`, leave `--mark-radius` alone.
- A handle keeps an edge that reads on the track **and** on the page, at 3:1.

Rules for values:

- Reference **roles**, the palette (`var(--primary)`) or your private variables — never a shadcn alias (`var(--background)`, `var(--border)`): the alias points back at a role, and the reference becomes a cycle.
- A shadow is mixed from `--shade`, never from black: `0 4px 8px -2px color-mix(in oklab, var(--shade) 6%, transparent)`.
- A style that derives its **text or surfaces** from the accent reads `var(--accent-seed)`, not `var(--primary)`: two palettes (Ink, Signal) use the text as their accent, and the pair would be circular.
- Derive rather than repeat: `color-mix(in oklab, var(--text) 8%, transparent)` for a line keeps working in dark and with any palette.
- Colours in `oklch()`.
- `--page-backdrop` is painted on `<body>`, fixed: a page or a shell that paints its own opaque ground hides it.
- In dark, restate only what differs.

## Recipes

Use one only when no role can express the change. They go in `@layer bibz-recipes`, are scoped to the style, and target a part by its `data-slot` (every component part has one: `[data-slot="tabs-trigger"]`, `[data-slot="input"]`, `[data-slot="card-header"]`):

```css
@layer bibz-recipes {
  /* inside: @scope ([data-skin="notion"]) to ([data-skin]:not([data-skin="notion"])) { … } */
  :scope [data-slot="tabs-list"] {
    background: transparent;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
  }
}
```

That layer sits after Tailwind's utilities, so a recipe beats a component's own classes — and a `className` passed by a project too, unless it is marked important (`!rounded-full`). That is the price of a recipe; it is why there should be few.

A recipe draws its corners, shadows and colours from roles (`var(--line)`, `var(--shape-md)`, `var(--control-shadow)`), or `0` / `none` / `transparent`; never a literal. `pnpm style:check` refuses `border-radius: 14px` or `box-shadow: 0 1px 2px black` in a recipe. A recipe that changes a control's depth on hover or press sets a role on the element (`--control-shadow-quiet`, `--button-shadow-active`), not a raw `box-shadow`, so the focus ring survives.

## Tweaks over a style

A theme's `tweaks` (corner radius, shadow kind, exact colours; `lib/engine/tweaks.ts`) are written inline on the themed element, so they outrank every style rule. They write the whole chain, not only its top:

- the radius sets the shape scale **and** `--card-radius`, `--overlay-radius`, `--button-radius`, `--field-radius`, `--nav-radius`, `--badge-radius`;
- a shadow kind sets the surface shadows **and** `--card-shadow`, `--overlay-shadow`, `--button-shadow`, `--field-shadow`, `--badge-shadow`;
- exact colours set every surface, text, line and fill role, fields, outline buttons, the segmented thumb, the selected row and the inverse surface included.

So a style may pin any of these to a literal (`--card-radius: 14px` is fine) and the user's tweak still wins, on every style. What a style must not do is draw a corner, shadow or colour where a tweak cannot reach it: a literal in a recipe, or a recipe that sets `--button-shadow` / `--badge-shadow` on a component at rest without deferring to the tweak. A style that wants its own depth for one variant (a flat outline button, a raised filled badge) reads the tweak first: `--button-shadow: var(--tweak-control-shadow, <its own>)`; the tweaks write `--tweak-control-shadow`, `--tweak-field-shadow` and `--tweak-badge-shadow` only when a shadow kind is set. A disabled control flattened by its style is fine. An effect that lights a component (`data-effect`) appends Tailwind's composed ring and shadow to its own `box-shadow`, so the focus ring and the tweak's shadow stay under it.

## Known limits

Each needs a change in the components, so each is a decision for the library:

- **The width of a surface's border**: components draw 1px. A 2px frame on a card is still a ring in its shadow; the small parts have their own `*-line-width`.
- **Focus ring**: its width and strength are written in the components (`ring-[3px] ring-ring/50`).
- **A shadow that answers the hover** on controls.
- **Density**: control heights are fixed, on purpose.
- **A component's default variant** (underlined tabs): only a recipe can change it.
- **A style inside another**: recipes live in `@scope ([data-skin="<id>"]) to ([data-skin]:not([data-skin="<id>"]))` and start with `:scope`, so a page's recipes stop where a subtree wears a style of its own (`<ThemeScope theme={{ skin: "clay" }}>`). `pnpm style:check` refuses a recipe outside it.
- **Charts inside such a subtree** take their curve and their render from the page: pass `mode` to the chart.

## What a style must hold

- Text on every surface at **4.5:1** (WCAG AA), secondary and hint text included, and the inks on a 15% tint of their own fill. Light and dark, with every palette.
- Every state visible: hover, focus ring, pressed, selected, disabled, invalid.
- An overlay must read as above the page (a shadow, a ring, or a tone), a field as something to type in.
- It works with **every palette** and both modes.
- Beside two other styles, with the colour removed, it is still recognised: by its handle, its tray, its mark, its titles.
- Reduced motion is not a style's concern: the base clamps the spatial roles.

## Writing one

1. **Write the idea** (the header paragraph): what is it made of, where does the light come from, what does it never do? Pick the closest existing style and read it.
2. **Name its nerves and its render.** How would this thing answer a finger? Would it be printed, engraved, or neither? Most styles are `plain`.
3. Create `registry/core/styles/skins/<id>.css`. Surfaces and text first, then lines and shapes, then the **form roles**, in this order: button, tray and mark, slider, switch, checkbox, progress, chart. Dark is a design of its own: decide where the light comes from again.
4. `pnpm gen` (registers the style: the picker, the index, its registry item `style-<id>`).
5. `pnpm style:check <id>` — the static rules above. `pnpm style:audit all --palette all` measures every style with every palette in a few seconds.
6. `pnpm dev`, then `node scripts/specimen.mjs <id>`: one photograph in light, one in dark, of a real screen with everything the style proposes (`.sheets/specimen/`). Look at it beside three other styles: if yours could be one of them, the form roles are too shy.
7. `pnpm style:audit <id>` (add `--palette ocean` to try another accent) — contrast in light and dark, and one screenshot per shelf of the style lab (`/lab?skin=<id>`) in `.style-audit/<id>/`: `light-actions.png`, `dark-forms.png`… **Read them all**: actions, forms, menus and overlays, navigation, display, feedback, layout. `node scripts/sheet.mjs --skin <id>` puts every demo of the library on contact sheets.
8. **Use it by hand**: press a button, drag a slider, change a tab, open a menu, a dialog and a select. A screenshot does not show nerves.
9. Iterate until the whole lab is right, not only the buttons.
10. Optional: a preset in `registry/themes/presets/<name>.json` that wears the style, then `pnpm gen`.

In Claude Code, `/new-style <a description>` runs these steps.
