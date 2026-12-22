# The procedural engine

A Bibz theme is a stack of independent layers. Each one is plain data, each one changes every component at once, and none of them knows about the others.

| Layer                     | What it decides                                                      | Where it lives                  | Set by                                |
| ------------------------- | -------------------------------------------------------------------- | ------------------------------- | ------------------------------------- |
| **Primitives**            | Which headless library the components run on: Radix, Base UI, UI SDK | install time (`/r/<library>/…`) | the registry URL                      |
| **Style** (`skin`)        | The design language: colours, lines, shapes, type, depth             | `styles/skins/<id>.css`         | `data-skin`                           |
| **Tweaks**                | Radius, shadow and colours over the style                            | `lib/engine/tweaks.ts`          | inline roles                          |
| **Material**              | What surfaces are made of, and how overlays materialise              | `lib/engine/material.ts`        | `data-material`, inline roles         |
| **Animation**             | How things move                                                      | `lib/engine/animation.ts`       | `data-animation`, motion roles        |
| **Atmosphere**            | Backdrop, and what each part of the UI is made of                    | `lib/engine/atmosphere.ts`      | `data-backdrop`, `data-atmosphere`    |
| **Palette, icons, fonts** | The accent, the icon set, the faces                                  | unchanged                       | `data-palette`, lib/icons, `--type-*` |

`texture` (0 to 2.2) is the effect level: it scales a material's decoration, the shaders and the style's own effects. `motion: "reduced"` wins over any animation.

## A theme is JSON

```json
{
  "name": "Liquid",
  "skin": "modern",
  "palette": "ocean",
  "mode": "dark",
  "texture": 1,
  "animation": "spring",
  "material": { "id": "liquid", "params": { "variant": "organic", "liquidity": 60 } },
  "atmosphere": { "backdrop": "aurora", "targets": { "blocks": "paper", "data": { "texture": "halftone", "amount": 0.8 } } },
  "tweaks": {
    "radius": 26,
    "dark": { "page": "#0b1d2c", "surface": "#173a55", "text": "#f2f8ff", "accent": "#7fdcff" }
  }
}
```

Every field is optional and parsed tolerantly (`parseTheme`): an unknown value falls back on its default, so a hand-written or generated theme never breaks the page. Ready-made themes are in `registry/themes/presets/*.json`.

### Animation

A preset id (`calm`, `spring`, `cinema`, `glitch`, `typewriter`, `origami`, `punk`), `"auto"` (the style's own motion roles), or a spec:

```json
{
  "id": "mine",
  "name": "Mine",
  "duration": 420,
  "stagger": 60,
  "easing": { "type": "spring", "bounce": 0.3 },
  "enter": { "opacity": 0, "distance": 16, "scale": 0.95 },
  "overlay": { "opacity": 0, "scale": 0.85, "rotate": -3 },
  "wipe": "none",
  "glitch": 0,
  "press": { "scale": 0.94 },
  "lift": 3
}
```

`easing` is `bezier` (`value: [x1, y1, x2, y2]`), `spring` (`bounce` 0-1, sampled into `linear()`) or `steps` (`count`). A pose is relative to rest: `opacity`, `distance` (px, along the opening direction), `scale`, `rotate`, `rotateX`, `skew` (deg) and `blur` (px, dropped on backdrop materials). `wipe` is `none | left | top | letterbox | iris`: a clip reveal on top of the pose. The moving edge sweeps the element's own box, so every step uncovers content; `left` and `top` leave the way they came in (a typed line is wiped on to the right, never un-typed), the bars and the iris close on themselves. `glitch` (0-1) replaces the pose with a signal locking on: held frames (whatever the easing) of split colour channels, torn slices, scanlines and two flickers, then rest; overlays closing and the old page of a transition drop out the same way. Every offset scales with `glitch`, and the colour fringe around boxes (a filter) is left out on backdrop materials. A page transition gets a restrained version: one jump with scanlines and one thin tear, no flicker, in about 120ms. Under reduced motion a preset only fades or appears: no travel, wipe, glitch or stagger. Whatever the preset, a few limits hold, taken from common interface-motion guidance (exits shorter than entrances, menus well under half a second, short staggers): a cascade waits at most `max(3 × stagger, 650ms − duration)` before the last item (`staggerMax`), so a long list is in within about two thirds of a second; a menu, popover or dialog opens within 300ms and closes in 60% of that; a dialog travels, turns and zooms half as much as a menu; a page leaves within 250ms and arrives within 500ms. `animationVars` compiles it to the motion roles (`--motion-duration-*`, `--motion-ease-*`, `--motion-distance`…), so `duration-base`, `ease-enter`, `press`, `lift` and the `motion` library follow, plus `--anim-*` for the keyframes of `engine.css`.

### Material

`{ "id": <material>, "params": {…}, "reveal": "auto" | <reveal> }`. `MATERIALS` lists each material with its params (name, range, default): the theme studio builds its sliders from that list, and so can any editor.

| Material | What it is                                                                                         | Params                                                                                 | Reveal    |
| -------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------- |
| `solid`  | The style as designed                                                                              | none                                                                                   | none      |
| `glass`  | Frosted translucent panes with a lit rim                                                           | `frost` px, `fill` %                                                                   | none      |
| `liquid` | Thick lit glass after Apple's Liquid Glass: overlays are lenses, clear in the middle and bending light along a bezel at the edge; filled buttons are tinted drops (mercury: chrome), quiet ones clear glass | `variant` organic/crystal/mercury, `liquidity`, `chroma` (dispersion), `frost`, `fill` | `drop`    |
| `pixel`  | An 8-bit game screen: stepped corners, painted ink frames, hard shadows; gauges are framed bars, knobs framed blocks, the chosen tab and menu row in inverse video | `cell` (pixel size, px), `steps` (corner steps, 0-4), `depth` (shadow, pixels)         | `pixel`   |
| `riso`   | Two inks: crisp text and lines, a colour plate off register behind the shapes, never behind text; on dark stock the plate turns fluorescent | `misregister` px, `grain`                                                              | `print`   |
| `paper`  | Sheets on a desk: warm, even stock with a fine tooth, ink-line edges, a tight ink-tinted contact shadow; cards lie on one more sheet, dialogs on two | `grain` (tooth)                                                                        | `ink`     |
| `clay`   | Soft lumps (the claymorphism recipe): a short tight drop, a dark inner shadow at the bottom right and a light one at the top left, generous corners; holds on white, on colour and in dark | `puff`                                                                                 | `inflate` |

A material that does not exist any more (`holo` was removed) falls back on `auto`, like any unknown value.

A reveal is how an overlay appears from its trigger: `drop` (liquid wells up from the button's edge, beads, and spreads into the panel with a slight swell; closing, it drains back), `pixel` (cells deploy from the trigger), `ink` (a rule is drawn, the panel printed under it), `inflate` (the panel puffs out of the trigger, round and small, stretched along its travel, squashed as it lands, and settles), `print` (two ink passes drawn as outlines, the accent then the text ink, slide in from either side and land in register; the sheet prints as they meet). Any material can take any reveal.

How the materials reach controls: a button is `data-slot="button"` or the trigger it became through `asChild` (which keeps its `data-variant`); the materials restyle them by variant and keep the focus ring Tailwind composes into `box-shadow`. Pixel corners are a mask (union of rectangles, the shadow's rectangles included) and a frame painted as background, so the shadow and the frame follow the stairs; the pixel reveal hands the mask back when it ends.

### Atmosphere

```json
{
  "backdrop": "grid",
  "colors": [],
  "targets": {
    "blocks": { "texture": "paper", "amount": 0.4 },
    "primary": { "texture": "noise", "amount": 0.6 },
    "data": "halftone"
  },
  "vignette": 0.3,
  "glow": 0
}
```

What the whole interface is made of, independent of the style: it works on flat, Notion, glass alike.

- **Backdrop** paints the page ground: `style`, `plain`, `gradient`, `mesh`, `aurora` (drifts, still under reduced motion), `orbs` (three saturated orbs: what glass and liquid refract), `shapes` (flat poster shapes), `grid` (a 1px dot every 18px at a fifth of the text colour, under a faint light, fading out). Without `colors` it uses the chart colours (a palette's first chart colour is its accent), mixed in Oklab so two hues never meet through grey.
- **Targets**: each part picks its own finish, `{ texture, amount 0-1 }` (a bare texture name means amount 0.6; absent means plain). Textures: `noise` (film grain, light and dark specks), `paper` (lit fibre), `halftone` (a dot screen at 45°), `scan` (scanlines), `pixel` (an ordered dither shading the bottom edge).
- **The screen**: `vignette` (on the film, over everything) and `glow` (a pointer light on the ground), 0-1 each.

| Target      | Reaches                                                                                    | How                                          |
| ----------- | ------------------------------------------------------------------------------------------ | -------------------------------------------- |
| `ground`    | the page behind everything                                                                 | over the backdrop, `--atmosphere-under`      |
| `blocks`    | cards, panels, menus, popovers, dialogs: every `surface-*`                                  | in the surface sheen, `--atmosphere-surface` |
| `primary`   | primary and destructive buttons, the selected tab, checked switches, default badges, slider ranges | background image, `--atmosphere-primary`     |
| `secondary` | outline, secondary and soft buttons, fields, tab bars, quiet badges                        | background image, `--atmosphere-secondary`   |
| `data`      | chart bars, areas and slices, sparklines, progress, meters, status bars, rings, donuts      | a mask on the fill, `--atmosphere-data`      |
| `film`      | a fixed layer over the whole screen, text included                                         | `html::after`, `--atmosphere-over`           |

Overlays are drawn in `currentColor`, so a finish reads on a light card, a dark one and an accent button alike, and sits under the label. Data takes its finish as a mask: the bar itself becomes dots, grain, fibre, lines or pixels in its own colour; lines and labels stay whole, and a chart the style already draws in dot or dither mode (the `effect` below) keeps it. Each variable has a `-size` list, and `-position` / `-repeat` when a finish needs them (the pixel ramp). `data-atmosphere` lists the in-page targets that have a finish; the effect level (`texture`) scales every amount.

How the textures are drawn, and where the recipes come from: grain is fractal noise at 0.65 with three octaves pushed to near black and white (the "grainy gradients" recipe), keeping both polarities so it reads on dark controls; paper is fractal noise lit by a distant light from the top left (the classic SVG paper recipe), stretched three to one and kept low so it reads as fibre under text; dots are a 45° screen, the angle print uses because it hides the grid; pixel renders a ramp rather than a flat tint, because an ordered dither only looks deliberate when it shades something.

Older themes are still read: the first model (`shaders` amounts with a `reach` per target, or a single `layer`: `under` → ground, `surfaces` → blocks, `over` → film) becomes one finish per target, the strongest texture at the amount it reached; `shaders.vignette` and `shaders.glow` become `vignette` and `glow`.

The theme's `effect` (`dither`, `dot`, `glass`, `afterglow`, `grainient`, `shimmer`, `auto` = the style's) stays a separate signature for media, hover edges and reveals, and for the dot or dither drawing of the data components that support it; fills, surfaces and controls take their finish from the atmosphere.

### A theme from a word

`seedTheme(seed)` draws a whole coherent theme from any string (a name, a mood): a material, a style that suits it, a hue, fonts, an animation, an atmosphere (a backdrop and a finish for some parts) and a radius. Same seed, same theme. The site's design switcher uses it ("Draw").

### Tweaks

`{ "radius": px, "shadow": "none" | "soft" | "float" | "hard" | "glow", "colors": { "page", "surface", "text", "accent", "accentText", "fill", "line", "muted" }, "dark": { …same } }`; `fill`, `line` and `muted` are optional steps a scale may give instead of letting them derive. Lines, fills, muted text, fields and the sunken surface are derived from the colours given. With `colors` and no `dark`, both modes use them. Tweaks write the component tokens too (`--card-radius`, `--button-shadow`, `--field-fill`…), so they win on every style, brands included (the rule is in `docs/style-contract.md`, "Tweaks over a style"). The Studio's colour schemes (`apps/site/src/studio/schemes.ts`) are tweaks: one primary, five eight-step scales (`colors` + `dark`), text at 7:1, muted text and labels at 4.5:1.

## How it applies

`applyTheme(element, theme)` writes the engine's output on the element like every other axis: custom properties inline (the roles: `--surface-<level>-sheen|backdrop|shadow`, the motion roles, `--shape-*`…) and `data-*` attributes. `engineOutput(config, dark)` is pure, so the export (`themeToCss`, `themeToRegistryItem`) produces the same values without JavaScript. Only three things need the runtime (`mountEngine`, started by `ThemeProvider`): the overlay reveals, the liquid lenses (a refraction filter cut to each open overlay's size; without it, and in every browser but Chromium, liquid falls back on a blur), the pointer (`--mx`/`--my` on the hovered surface, `--pointer-x`/`--pointer-y` on `<html>`) and the entrance cascade below. The runtime sleeps when the theme needs none of this: no pointer listener and no document observer for a plain theme. Liquid refracts live on overlays, floating panes and the first quiet buttons of the page (32 lenses at most); resting cards are frosted. `prefers-reduced-transparency` makes every translucent surface solid.

### Motion the engine plays for you

- **Entrances.** Any container with `data-enter` cascades its items in (the preset's pose, staggered) when it mounts or when the attribute's value changes: set it on a page, a panel, a demo. A lone wrapper is walked through to its children.
- **Fields.** A focused input, textarea or select trigger lands its focus ring; `aria-invalid="true"` shakes once; a checkbox draws its check.
- **Progress and meters** grow in from zero.
- **Page transitions.** With an animation preset, `document.startViewTransition` (React Router: `viewTransition` on `Link`/`NavLink`) crossfades with the preset's timing.
- **Controls follow the material.** Liquid buttons swell and squash on press, clay ones lift and sink, pixel ones drop onto their shadow in steps, riso ones land on their colour plate: no prop, only `data-slot` and the material.

### Browser fallbacks

The styles are drawn on current Chromium. What an older or another engine may lack is behind `@supports`: without relative colours (`oklch(from …)`) shadows are neutral, and the inks are the plain accents; without `linear()` a spring is a cubic curve; without an SVG `backdrop-filter` a lens is a blur. Safari and Firefox have not been tested.

## The component contract

A component gets every layer for free when it follows four rules. `pnpm engine:audit` lists the files that do not.

1. **A surface says its level.** Anything with a ground of its own carries the matching utility next to its colour: `bg-card surface-card` or `bg-surface-raised surface-raised` (cards, panels), `bg-popover surface-overlay` (menus, popovers, selects), `bg-surface-floating surface-floating` (dialogs, sheets), `surface-base` (rails, toolbars), `surface-sunken` (wells). The utility is what carries the sheen, the backdrop and, on translucent materials, the fill.
2. **An overlay part animates on `data-state`.** `data-slot="<name>-content"` with `data-[state=open]:animate-in data-[state=closed]:animate-out` plus the tw-animate pose classes (`fade-in-0 zoom-in-95 slide-in-from-*`) as the fallback, and `duration-base ease-enter` / `duration-fast ease-exit`. The animation preset replaces the pose; the runtime replaces it with the reveal.
3. **Content that arrives uses `animate-enter`.** Lists, grids, messages, toasts: `animate-enter` with `style={{ "--stagger": index }}` on siblings.
4. **Tokens only.** Roles and shadcn names, never raw colours, radii or shadows, so tweaks and materials reach them. Motion through the roles (`duration-base`, `ease-enter`, `press`, `lift`, `useMotionPreset`), never hard-coded timings.
