# The style contract

A **style** is a design language: Flat, Modern, Notion, Glass, Neumorphism, Myne… Picking one changes how every component looks and moves, without touching a component. This page is what a style may do, and how to write a new one.

## How it works

Components are flat and neutral. They never state a colour, a radius or a shadow: they read **roles** (`bg-surface-raised`, `border-line`, `rounded-(--card-radius)`, `shadow-(--card-shadow)`, `duration-base`). The base (`registry/core/styles/roles.css`) gives every role a neutral value. A style is one CSS file, `registry/core/styles/skins/<id>.css`, that gives some roles another value, on the element that carries `data-skin="<id>"` — `<html>`, or any subtree.

Three things a style owns, from the most to the least common:

1. **Values** — the roles. This is 95% of a style, and it is enough for most looks: Glass, Neumorphism, Clay and Bitmap are roles only.
2. **Recipes** — a few CSS rules on a component's parts, for the rare case where the _structure_ of a component changes (underlined tabs instead of a pill, a field that is only a bottom line). Kept short on purpose.
3. **Defaults for the other axes** — the palette, icon set, fonts and effect loudness the style proposes when it is picked. The user's own choice still wins.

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
  [data-skin="notion"] [data-slot="tabs-list"] {
    /* a structural change, on a part */
  }
}
```

The role defaults live in three files: `roles.css` (look), `roles.motion.css` (tempo), `roles.effects.css` (textures).

`@font-*` and `--type-*` are two different things. `--type-body|display|code` in the rule is the style's OWN stack: what shows when the theme's font is "the style's own" (always write it, with fallbacks). `@font-*` in the header only names the font the builder proposes when the style is picked; it must be an id of `lib/fonts.ts` whose roles include that slot.

Header: `@id` (the file name), `@name`, `@description` (one line), `@swatch` (2 or 3 colours for the picker chip: page, a surface or line, the ink) and `@kind` (`aesthetic` for general design styles like Flat, Glass or Clay, or `brand` for recognizable product/brand design systems like Apple, Claude, Linear or Notion) are required. `@palette`, `@icons <set> [light|regular|bold]`, `@font-body`, `@font-display`, `@font-code` (ids from `registry/core/lib/fonts.ts`) and `@texture` (0–2.2) are the optional defaults.

The selector is written twice on purpose (`[data-skin="x"][data-skin]`): it buys the specificity that beats the base from any import position, and it matches a nested element, so a preview tile can wear a style of its own. The dark rule is `:is(.dark, .dark :not([data-light], [data-light] *))[data-skin="x"][data-skin]`: inside a dark page, an element marked `data-light` (a preview tile in light mode, set by `applyTheme`) is a light island no dark rule reaches.

## The roles

A root rule may set only these (the lists live in `registry/core/lib/roles.ts`; `pnpm style:check` enforces them), plus private variables named `--<id>-*`.

| Group            | Roles                                                                                                                                                                                                                                                   | What they are                                                                                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces         | `--surface-page`, `-sunken`, `-base`, `-raised`, `-overlay`, `-floating`                                                                                                                                                                                | By elevation: the ground; wells; the rail and flush rows; cards; menus and popovers; dialogs, sheets, toasts                                                                                                                                          |
| Depth            | `--surface-<level>-shadow`, `-sheen`, `-backdrop`                                                                                                                                                                                                       | Per elevation: box-shadow (never `none`: use `0 0 0 0 transparent`), background-image, backdrop-filter                                                                                                                                                |
| Ground           | `--page-backdrop`, `--page-backdrop-size`, `--scrim`, `--scrim-backdrop`, `--rail-sheen`                                                                                                                                                                | The page's own image; the layer behind a modal; the rail's wash                                                                                                                                                                                       |
| Text             | `--text`, `--text-muted`, `--text-subtle`, `--text-inverse`                                                                                                                                                                                             | Strongest to faintest; the ink on the inverse surface                                                                                                                                                                                                 |
| Inks             | `--ink-floor`, `--ink-ceiling`, `--primary-ink`, `--success-ink`, `--warning-ink`, `--info-ink`, `--destructive-ink`                                                                                                                                    | The accent and the status colours used as TEXT: their fill, held to a readable lightness. A style moves them with `--ink-floor` and `--ink-ceiling` (a ground neither near white nor near black); the `--*-ink` variables are results, for custom CSS |
| Seeds            | `--shade`, `--accent-seed`                                                                                                                                                                                                                              | What every shadow is mixed from (the ground in its own shade); what a style reads to tint its own surfaces and text with the accent                                                                                                                   |
| Lines            | `--line-subtle`, `--line`, `--line-strong`, `--line-control`                                                                                                                                                                                            | Rules and borders; `control` is a field's outline                                                                                                                                                                                                     |
| Fills            | `--fill-secondary`, `--fill-muted`, `--fill-hover`, `--fill-hover-text`, `--fill-selected`, `--fill-selected-text`, `--fill-selected-muted`, `--fill-thumb`, `--field-fill`, `--control-fill-outline`, `--control-fill-outline-hover`, `--fill-destructive`, `--surface-inverse` | A secondary control, a well, a hovered row and its ink, a selected row with its ink and its quiet ink, a segmented control's thumb, a field, the outline button, a destructive fill, a tooltip                                                                                       |
| Shape            | `--shape-sm`, `-md`, `-lg`, `-xl`, `-2xl`, `--shape-pill`                                                                                                                                                                                               | The radius scale: `rounded-sm…2xl` map onto it                                                                                                                                                                                                        |
| Controls         | `--control-shadow`, `--control-shadow-pressed`, `--control-shadow-quiet`, `--selected-shadow`                                                                                                                                                           | A button at rest, pressed; a ghost button; a selected nav row                                                                                                                                                                                         |
| Type             | `--type-body`, `--type-display`, `--type-code`, `--type-code-adjust`, `--type-tracking`, `--type-tracking-display`, `--type-case-display`, `--type-weight-display`                                                                                      | Faces (always with fallbacks), a `font-size-adjust` for a code face with a small x-height, tracking, the case and weight of titles                                                                                                                    |
| Motion           | `--motion-duration-instant…slower`, `--motion-ease-standard`, `-enter`, `-exit`, `-emphasized`, `-spring`, `--motion-bounce`, `--motion-distance`, `--motion-scale-enter`, `--motion-press-scale`, `--motion-lift`, `--motion-stagger`                  | The style's tempo; CSS and the animation libraries both read them                                                                                                                                                                                     |
| Effects          | `--fx-pattern`, `--fx-ink`, `--fx-<slot>`, `--fx-<slot>-gain`                                                                                                                                                                                           | Which engine (`dither`, `ascii`, `gradient`, `solid`, `liquid-glass`, `none`) paints each slot (`page`, `header`, `hero`, `chat-backdrop`, `card-corner`, `empty-state`, `dialog`, `activity`), in which trame (`dot`, `block`, `ascii`, `led`)       |
| Component tokens | `--card-radius`, `--card-shadow`, `--button-radius`, `--button-shadow`, `--field-radius`, `--badge-radius`, `--overlay-radius`, `--nav-radius`…                                                                                                         | Where a role is the wrong grain: a pill button on square cards. Each defaults to a role                                                                                                                                                               |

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
  [data-skin="notion"] [data-slot="tabs-list"] {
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

Found by the first styles written against this contract; each needs a change in the components, so each is a decision for the library:

- **Line width**: no role. Components draw 1px borders; a 2px outline is faked with a ring in a shadow.
- **Focus ring**: its width and strength are written in the components (`ring-[3px] ring-ring/50`).
- **A press that moves** (not scales), and a **hover shadow on controls**.
- **Density**: control heights and paddings are fixed.
- **Tab thumb shadow**, **card border colour**, **menu item corners**, **a font weight for selected rows**: no token.
- **A component's default variant** (underlined tabs): only a recipe can change it.

## What a style must hold

- Text on every surface at **4.5:1** (WCAG AA), secondary and hint text included, and the inks on a 15% tint of their own fill. Light and dark, with every palette.
- Every state visible: hover, focus ring, pressed, selected, disabled, invalid.
- An overlay must read as above the page (a shadow, a ring, or a tone), a field as something to type in.
- It works with **every palette** and both modes.
- Reduced motion is not a style's concern: the base clamps the spatial roles.

## Writing one

1. Write the idea (the header paragraph). Pick the closest existing style and read it.
2. Create `registry/core/styles/skins/<id>.css`. Start from the roles the idea changes.
3. `pnpm gen` (registers the style: the picker, the index, its registry item `style-<id>`).
4. `pnpm style:check <id>` — the static rules above. `pnpm style:audit all --palette all` measures every style with every palette in a few seconds.
5. `pnpm dev`, then `pnpm style:audit <id>` (add `--palette ocean` to try another accent) — contrast in light and dark, and one screenshot per shelf of the style lab (`/lab?skin=<id>`) in `.style-audit/<id>/`: `light-actions.png`, `dark-forms.png`… **Read them all**: actions, forms, menus and overlays, navigation, display, feedback, layout. Open a dialog, a menu, a select by hand at least once.
6. Iterate until the whole lab is right, not only the buttons.
7. Optional: a preset in `registry/themes/presets/<name>.json` that wears the style, then `pnpm gen`.

In Claude Code, `/new-style <a description>` runs these steps.
