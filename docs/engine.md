# The procedural engine

A Bibz theme is a stack of independent layers. Each one is plain data, each one changes every component at once, and none of them knows about the others.

| Layer                     | What it decides                                                      | Where it lives                  | Set by                                |
| ------------------------- | -------------------------------------------------------------------- | ------------------------------- | ------------------------------------- |
| **Primitives**            | Which headless library the components run on: Radix, Base UI, UI SDK | install time (`/r/<library>/…`) | the registry URL                      |
| **Style** (`skin`)        | The design language: colours, lines, shapes, type, depth             | `styles/skins/<id>.css`         | `data-skin`                           |
| **Tweaks**                | Radius, shadow and colours over the style                            | `lib/engine/tweaks.ts`          | inline roles                          |
| **Material**              | What surfaces are made of, and how overlays materialise              | `lib/engine/material.ts`        | `data-material`, inline roles         |
| **Animation**             | How things move                                                      | `lib/engine/animation.ts`       | `data-animation`, motion roles        |
| **Atmosphere**            | Backdrop and shaders, under, inside or over the UI                   | `lib/engine/atmosphere.ts`      | `data-backdrop`, `data-shade`         |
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
  "atmosphere": { "backdrop": "aurora", "shaders": { "noise": 0.3 }, "layer": "under" },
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

`easing` is `bezier` (`value: [x1, y1, x2, y2]`), `spring` (`bounce` 0-1, sampled into `linear()`) or `steps` (`count`). A pose is relative to rest: `opacity`, `distance` (px, along the opening direction), `scale`, `rotate`, `rotateX`, `skew` (deg) and `blur` (px, dropped on backdrop materials). `wipe` is `none | left | top | letterbox | iris`: a clip reveal on top of the pose; `left` and `top` leave the way they came in (a typed line is wiped on to the right, never un-typed), the bars and the iris close on themselves. `glitch` (0-1) replaces the pose with a signal locking on: held frames (whatever the easing) of split colour channels, torn slices, scanlines and two flickers, then rest; overlays closing and the old page of a transition drop out the same way. Every offset scales with `glitch`, and the colour fringe around boxes (a filter) is left out on backdrop materials. Under reduced motion a preset only fades or appears: no travel, wipe, glitch or stagger. `animationVars` compiles it to the motion roles (`--motion-duration-*`, `--motion-ease-*`, `--motion-distance`…), so `duration-base`, `ease-enter`, `press`, `lift` and the `motion` library follow, plus `--anim-*` for the keyframes of `engine.css`.

### Material

`{ "id": <material>, "params": {…}, "reveal": "auto" | <reveal> }`. `MATERIALS` lists each material with its params (name, range, default): the theme studio builds its sliders from that list, and so can any editor.

| Material | Params                                                                                 | Reveal    |
| -------- | -------------------------------------------------------------------------------------- | --------- |
| `solid`  | none: the style as designed                                                            | none      |
| `glass`  | `frost` px, `fill` %                                                                   | none      |
| `liquid` | `variant` organic/crystal/mercury, `liquidity`, `chroma` (dispersion), `frost`, `fill` | `drop`    |
| `pixel`  | `cell` px, `dither`                                                                    | `pixel`   |
| `holo`   | `iris`, `hue`, `fill`                                                                  | none      |
| `riso`   | `misregister` px, `grain`                                                              | `print`   |
| `paper`  | `grain`                                                                                | `ink`     |
| `clay`   | `puff`                                                                                 | `inflate` |

A reveal is how an overlay appears from its trigger: `drop` (a liquid drop grows out of the button and becomes the panel), `pixel` (cells deploy from the trigger), `ink` (a rule is drawn, the panel printed under it), `inflate`, `print` (two ink passes slide into register). Any material can take any reveal.

### Atmosphere

`{ "backdrop": "style" | "plain" | "gradient" | "mesh" | "aurora" | "grid" | "orbs" | "shapes", "colors": [up to 3 CSS colours], "shaders": { "noise": 0-1, "paper", "halftone", "scan", "vignette", "glow" }, "layer": "under" | "surfaces" | "over" }`. Shaders are a mode, not a style: noise works on flat, Notion, glass alike. `under` paints the page ground, `surfaces` adds them inside every surface's sheen, `over` lays a fixed layer over everything. Without `colors` the backdrop uses the accent and the chart colours. Glass and liquid need something to refract: `orbs` (three large saturated orbs) and `shapes` (flat poster shapes) are made for them.

### A theme from a word

`seedTheme(seed)` draws a whole coherent theme from any string (a name, a mood): a material, a style that suits it, a hue, fonts, an animation, an atmosphere, shaders and a radius. Same seed, same theme. The site's design switcher uses it ("Draw").

### Tweaks

`{ "radius": px, "shadow": "none" | "soft" | "float" | "hard" | "glow", "colors": { "page", "surface", "text", "accent", "accentText" }, "dark": { …same } }`. Lines, fills, muted text and the sunken surface are derived from the colours given. With `colors` and no `dark`, both modes use them.

## How it applies

`applyTheme(element, theme)` writes the engine's output on the element like every other axis: custom properties inline (the roles: `--surface-<level>-sheen|backdrop|shadow`, the motion roles, `--shape-*`…) and `data-*` attributes. `engineOutput(config, dark)` is pure, so the export (`themeToCss`, `themeToRegistryItem`) produces the same values without JavaScript. Only three things need the runtime (`mountEngine`, started by `ThemeProvider`): the overlay reveals, the liquid refraction filter (without it liquid falls back on a blur) the pointer (`--mx`/`--my` on the hovered surface, `--pointer-x`/`--pointer-y` on `<html>`) and the entrance cascade below. Liquid refracts live only on overlays and floating panes (menus, dialogs: few at a time); resting cards are frosted. `prefers-reduced-transparency` makes every translucent surface solid.

### Motion the engine plays for you

- **Entrances.** Any container with `data-enter` cascades its items in (the preset's pose, staggered) when it mounts or when the attribute's value changes: set it on a page, a panel, a demo. A lone wrapper is walked through to its children.
- **Fields.** A focused input, textarea or select trigger lands its focus ring; `aria-invalid="true"` shakes once; a checkbox draws its check.
- **Progress and meters** grow in from zero.
- **Page transitions.** With an animation preset, `document.startViewTransition` (React Router: `viewTransition` on `Link`/`NavLink`) crossfades with the preset's timing.
- **Controls follow the material.** Liquid buttons swell and squash on press, clay ones lift and sink, pixel ones snap in steps, holo primaries shimmer: no prop, only `data-slot` and the material.

## The component contract

A component gets every layer for free when it follows four rules. `pnpm engine:audit` lists the files that do not.

1. **A surface says its level.** Anything with a ground of its own carries the matching utility next to its colour: `bg-card surface-card` or `bg-surface-raised surface-raised` (cards, panels), `bg-popover surface-overlay` (menus, popovers, selects), `bg-surface-floating surface-floating` (dialogs, sheets), `surface-base` (rails, toolbars), `surface-sunken` (wells). The utility is what carries the sheen, the backdrop and, on translucent materials, the fill.
2. **An overlay part animates on `data-state`.** `data-slot="<name>-content"` with `data-[state=open]:animate-in data-[state=closed]:animate-out` plus the tw-animate pose classes (`fade-in-0 zoom-in-95 slide-in-from-*`) as the fallback, and `duration-base ease-enter` / `duration-fast ease-exit`. The animation preset replaces the pose; the runtime replaces it with the reveal.
3. **Content that arrives uses `animate-enter`.** Lists, grids, messages, toasts: `animate-enter` with `style={{ "--stagger": index }}` on siblings.
4. **Tokens only.** Roles and shadcn names, never raw colours, radii or shadows, so tweaks and materials reach them. Motion through the roles (`duration-base`, `ease-enter`, `press`, `lift`, `useMotionPreset`), never hard-coded timings.
