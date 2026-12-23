/**
 * The semantic roles a style may set — mirrored from `roles.css`, which holds
 * their default values and the aliases that map the shadcn/component tokens
 * onto them. `scripts/style-check.mjs` checks that no style
 * declares anything outside {@link THEME_ROLES} ∪ {@link STYLE_COMPONENT_TOKENS}.
 */

/** Elevation levels, flattest to highest. `page` is the ground under them. */
export const ELEVATIONS = ["sunken", "base", "raised", "overlay", "floating"] as const;
export type Elevation = (typeof ELEVATIONS)[number];

/**
 * How a style moves — defaults in `roles.motion.css`, read by the Tailwind
 * motion utilities in bibz.css and, parsed, by `lib/motion.ts`.
 */
export const MOTION_ROLES = [
  "--motion-duration-instant",
  "--motion-duration-fast",
  "--motion-duration-base",
  "--motion-duration-slow",
  "--motion-duration-slower",
  "--motion-ease-standard",
  "--motion-ease-enter",
  "--motion-ease-exit",
  "--motion-ease-emphasized",
  "--motion-ease-spring",
  "--motion-bounce",
  "--motion-distance",
  "--motion-scale-enter",
  "--motion-press-scale",
  "--motion-lift",
  "--motion-stagger",
] as const;
export type MotionRole = (typeof MOTION_ROLES)[number];

/**
 * How the small parts are built — defaults in `roles.form.css`, which says what each
 * one is. Read by the controls (button, tray, slider, switch, checkbox, progress,
 * badge) and by the charts.
 */
export const FORM_ROLES = [
  "--button-px",
  "--button-weight",
  "--button-tracking",
  "--button-case",
  "--button-sheen",
  "--button-line",
  "--button-press-x",
  "--button-press-y",

  "--tray-fill",
  "--tray-line",
  "--tray-shadow",
  "--tray-radius",
  "--tray-pad",
  "--tray-gap",
  "--mark-fill",
  "--mark-sheen",
  "--mark-line",
  "--mark-shadow",
  "--mark-radius",
  "--mark-text",
  "--underline-size",
  "--underline-radius",
  "--underline-fill",

  "--slider-track",
  "--slider-track-radius",
  "--slider-track-fill",
  "--slider-track-line",
  "--slider-track-line-width",
  "--slider-track-shadow",
  "--slider-range-fill",
  "--slider-range-sheen",
  "--slider-gap",
  "--slider-thumb-w",
  "--slider-thumb-h",
  "--slider-thumb-radius",
  "--slider-thumb-fill",
  "--slider-thumb-sheen",
  "--slider-thumb-line",
  "--slider-thumb-line-width",
  "--slider-thumb-shadow",
  "--slider-thumb-press",

  "--switch-w",
  "--switch-h",
  "--switch-pad",
  "--switch-radius",
  "--switch-line",
  "--switch-line-width",
  "--switch-fill",
  "--switch-fill-on",
  "--switch-sheen",
  "--switch-shadow",
  "--switch-thumb-w",
  "--switch-thumb-h",
  "--switch-thumb-radius",
  "--switch-thumb-fill",
  "--switch-thumb-fill-on",
  "--switch-thumb-shadow",
  "--switch-thumb-off",
  "--switch-thumb-stretch",

  "--check-size",
  "--check-radius",
  "--check-line-width",
  "--check-line",
  "--check-fill",
  "--check-shadow",
  "--check-stroke",

  "--progress-size",
  "--progress-radius",
  "--progress-line",
  "--progress-line-width",
  "--progress-shadow",
  "--progress-sheen",
  "--progress-mask",

  "--badge-weight",
  "--badge-tracking",
  "--badge-case",
  "--badge-line",

  "--chart-line-width",
  "--chart-line-cap",
  "--chart-curve",
  "--chart-wash",
  "--chart-glow",
  "--chart-grid",
  "--chart-bar-radius",
  "--chart-bar-line",
] as const;
export type FormRole = (typeof FORM_ROLES)[number];

/** How the parts work together — set by a personality (`nerves.css`), not by a style. */
export const NERVE_ROLES = [
  "--nerve-lead",
  "--nerve-trail",
  "--nerve-ease-lead",
  "--nerve-ease-trail",
  "--nerve-squash",
  "--nerve-dip",
  "--nerve-squash-time",
  "--nerve-press",
  "--nerve-release",
  "--nerve-ease-release",
  "--nerve-press-light",
  "--nerve-push",
  "--nerve-pop-scale",
  "--nerve-pop-y",
  "--nerve-pop",
  "--nerve-pop-out",
  "--nerve-ease-pop",
] as const;

/**
 * The places an effect can be painted, named by WHERE they are rather than by
 * what draws them — the style decides that. `components/effects/slots.ts` holds
 * each slot's description, its call sites and the Myne recipe; the CSS defaults
 * live in `roles.effects.css`.
 */
export const EFFECT_SLOTS = [
  "page",
  "header",
  "hero",
  "chat-backdrop",
  "card-corner",
  "empty-state",
  "dialog",
  "activity",
] as const;
export type EffectSlot = (typeof EFFECT_SLOTS)[number];

/**
 * What can render in a slot. Written into CSS as a bare custom ident
 * (`--fx-hero: gradient;`), so the ids stay lowercase-and-dashes.
 */
export const EFFECT_ENGINES = ["dither", "ascii", "gradient", "solid", "liquid-glass", "none"] as const;
export type EffectEngine = (typeof EFFECT_ENGINES)[number];

/**
 * How a `dither` slot is drawn — the style's trame (`--fx-pattern`), which the
 * user may override (`data-pattern` on <html>). Bare idents in CSS.
 */
export const EFFECT_PATTERNS = ["dot", "block", "ascii", "led"] as const;
export type EffectPattern = (typeof EFFECT_PATTERNS)[number];

/** Per slot: which engine (`--fx-<slot>`) and how loud (`--fx-<slot>-gain`),
 *  plus the style-wide trame and ink (`--fx-ink`: `auto` = the accent). */
export const EFFECT_ROLES = [
  "--fx-pattern",
  "--fx-ink",
  ...EFFECT_SLOTS.flatMap((slot) => [`--fx-${slot}`, `--fx-${slot}-gain`]),
];

/**
 * The accent and the status colours as TEXT (`text-primary`, `text-success`…). Derived in
 * `roles.css` from the fill, clamped between a floor and a ceiling lightness; a style whose
 * surfaces are unusual moves the clamp, and sets an ink itself only for a one-ink look.
 */
export const INK_ROLES = [
  "--ink-floor",
  "--ink-ceiling",
  "--primary-ink",
  "--destructive-ink",
  "--success-ink",
  "--warning-ink",
  "--info-ink",
] as const;

export const THEME_ROLES = [
  "--surface-page",
  ...ELEVATIONS.map((level) => `--surface-${level}`),
  ...ELEVATIONS.flatMap((level) => [
    `--surface-${level}-shadow`,
    `--surface-${level}-sheen`,
    `--surface-${level}-backdrop`,
  ]),
  "--shade",
  "--accent-seed",
  "--page-backdrop",
  "--page-backdrop-size",
  "--scrim",
  "--scrim-backdrop",
  "--rail-sheen",

  "--text",
  "--text-muted",
  "--text-subtle",
  ...INK_ROLES,

  "--line-subtle",
  "--line",
  "--line-strong",
  "--line-control",

  "--fill-secondary",
  "--fill-muted",
  "--fill-hover",
  "--fill-hover-text",
  "--fill-selected",
  "--fill-selected-text",
  "--fill-selected-muted",
  "--fill-thumb",
  "--field-fill",
  "--control-fill-outline",
  "--control-fill-outline-hover",
  "--fill-destructive",
  "--surface-inverse",
  "--text-inverse",

  "--shape-sm",
  "--shape-md",
  "--shape-lg",
  "--shape-xl",
  "--shape-2xl",
  "--shape-pill",

  "--control-shadow",
  "--control-shadow-pressed",
  "--control-shadow-quiet",
  "--selected-shadow",

  "--type-body",
  "--type-display",
  "--type-code",
  "--type-code-adjust",
  "--type-tracking",
  "--type-tracking-display",
  "--type-case-display",
  "--type-weight-display",

  ...FORM_ROLES,
  ...MOTION_ROLES,
  ...EFFECT_ROLES,
] as const;

/**
 * Component tokens a style may override directly, where a role is the wrong
 * granularity — a pill button on square cards, a badge that keeps a small drop
 * while flush rows stay flat. Every one of them defaults to a role in
 * `roles.css`; a style states only the ones it moves away from that default.
 */
export const STYLE_COMPONENT_TOKENS = [
  "--card-radius",
  "--card-shadow",
  "--card-sheen",
  "--card-backdrop",
  "--overlay-radius",
  "--overlay-shadow",
  "--overlay-sheen",
  "--overlay-backdrop",
  "--button-radius",
  "--button-shadow",
  "--button-shadow-active",
  "--field-radius",
  "--field-shadow",
  "--badge-radius",
  "--badge-shadow",
  "--rail-radius",
  "--rail-shadow",
  "--rail-backdrop",
  "--nav-radius",
  "--nav-shadow",
  "--nav-shadow-active",
] as const;

/**
 * The shadcn and component tokens `roles.css` derives from roles. A role value
 * must never reference one of these: the alias points back at a role, so the
 * reference is at best indirect and at worst a cycle (`--surface-page:
 * var(--background)` is invalid at computed time, and silently so).
 */
export const ALIAS_TOKENS = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--secondary",
  "--secondary-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--accent-foreground",
  "--border",
  "--input",
  "--sidebar",
  "--sidebar-foreground",
  "--sidebar-accent",
  "--sidebar-accent-foreground",
  "--sidebar-border",
  "--font-sans",
  "--font-serif",
  "--font-mono",
  "--tracking-normal",
  "--radius",
  "--shadow-2xs",
  "--shadow-xs",
  "--shadow-sm",
  "--shadow",
  "--shadow-md",
  "--shadow-lg",
  "--shadow-xl",
  "--shadow-2xl",
  "--card-radius",
  "--card-shadow",
  "--card-sheen",
  "--card-backdrop",
  "--overlay-radius",
  "--overlay-shadow",
  "--overlay-sheen",
  "--overlay-backdrop",
  "--button-radius",
  "--button-shadow",
  "--button-shadow-active",
  "--field-radius",
  "--field-shadow",
  "--badge-radius",
  "--badge-shadow",
  "--rail-radius",
  "--rail-shadow",
  "--rail-backdrop",
  "--nav-radius",
  "--nav-shadow",
  "--nav-shadow-active",
] as const;
