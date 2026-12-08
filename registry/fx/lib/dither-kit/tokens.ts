/**
 * The dither engine's numbers — the one place they are written. Colours come
 * from the theme's CSS variables, read at run time (colors.ts). Copied from
 * Maestro (`packages/ui/src/tokens/effects.ts`), mapped onto the Bibz roles.
 */
export const ditherTokens = {
  // CSS variables read (names only; values are the current theme's).
  vars: {
    /** The style's ink (`auto` = the accent). */
    ink: "--fx-ink",
    accent: "--primary",
    /** The brightest level blooms toward this colour. */
    hot: "--foreground",
    muted: "--muted-foreground",
    /** The user's Texture dial, multiplied into every field's gain. */
    dither: "--texture-gain",
    /** Optional soft glow 0–1 a style may set; 0 when absent. */
    glow: "--fx-glow",
  },
  /** How far the brightest level moves from the accent toward `vars.hot`. */
  hotMix: 0.45,

  // Default intensity of a field (0–1), before the Texture dial.
  defaultIntensity: 0.6,

  // Fallback colours (sRGB 0–1) when a CSS variable is missing or unreadable.
  fallbackInk: [0.85, 0.85, 0.85, 1],
  fallbackHot: [1, 1, 1, 1],
  fallbackAccent: [0.85, 0.85, 0.85, 1],
  fallbackMuted: [0.6, 0.6, 0.6, 1],
  // Fallback theme intensities.
  fallbackDither: 1,
  fallbackGlow: 0,

  // Engine
  levels: 4,
  cellSize: 5,
  cellSizeFallback: 7,
  fpsActive: 30,
  fpsRest: 8,
  fpsBackground: 10,
  frozenTime: 12,
  clockWrap: 3600,
  maxDelta: 0.1,
  // How early the timer wakes the loop before the target frame (ms).
  wakeLeadMs: 20,
  maxPixels: 4_000_000,
  maxDpr: 2,
  dotScale: 0.46,
  dotMin: 0.38,
  edgeSoftness: 1,
  glowSoftness: 0.35,
  deepFactor: 0.5,
  alphaBase: 0.7,
  alphaRange: 0.3,

  // Cell patterns: dots, squares, crosses, ASCII. A cross needs a longer arm and a fixed
  // thickness (share of the radius) to cover as much as a dot; ASCII (canvas 2D only) draws one
  // glyph per level on a wider cell to stay legible.
  pattern: {
    crossScale: 1.08,
    crossThickness: 0.34,
    asciiRamp: " .:+#",
    asciiCell: 8,
    asciiFontScale: 1.5,
    asciiFont: "ui-monospace, Menlo, Consolas, monospace",
    // Share of the field kept inside a spared zone when `zoneFloor` is on.
    terminalFloor: 0.12,
  },

  // A quiet backdrop behind everything.
  background: { gain: 0.22, cell: 6 },

  // The ambient window field: embers rising from the bottom and the sides.
  ambient: {
    // Intensity giving a gain of 1 (the default intensity); capped at 1.5.
    referenceIntensity: 0.6,
    maxGain: 1.5,
    // `--texture-gain` of reference: the theme modulates the gain around it.
    themeReference: 1,
    // Frames per second: working, resting, window in the background (working or not).
    fps: { work: 24, rest: 10, background: 6, backgroundWork: 4 },
    // Calm before freezing (0 fps): foreground, background.
    calmDelay: 4,
    calmDelayBackground: 1,
    // Calm in the foreground while work or attention is on: with no gesture nor state change
    // for this long (seconds) the field freezes; the next gesture restarts it.
    calmDelayWork: 30,
    // Full-window canvas resolution: the field is soft by nature, and 1 pixel per CSS pixel
    // costs four times less than 2 on a Retina screen.
    maxDpr: 1,
    // Spared zone insets: side, top, bottom (CSS px).
    zoneInset: { side: 0, top: 0, bottom: 0 },
    // Attention amber (sRGB 0–1): the ink is pulled toward it as attention rises.
    amber: [1, 0.76, 0.28],
    // The hot end warms toward this as attention rises.
    attentionHot: [1, 0.9, 0.62],
    // Attention pulse: rad/s (≈ 0.67 Hz).
    pulseRate: 4.19,
  },

  // Embers: activity smoothing (fast attack, slow decay) and resting gain.
  embers: {
    attackTau: 0.12,
    decayTau: 0.8,
    quietActivity: 0.06,
    workFrom: 0.2,
    workTo: 0.6,
  },

  // Gauge
  gauge: {
    pitchMax: 4,
    height: 8,
    bodyValue: 0.62,
    trackOpacity: 0.12,
    dotScale: 0.48,
    trackDot: 0.2,
    edgeMin: 0.04,
    edgeCells: 3,
    hotValue: 1,
    hotSlope: 1.2,
    hotThreshold: 0.5,
    animateMs: 700,
  },

  // 5×7 dot-matrix logo
  logo: {
    pitch: 3,
    gradientBase: 0.28,
    gradientRange: 0.72,
    dimOpacity: 0.45,
    dotRadius: 0.38,
    glowBlur: 0.9,
    text: "BIBZ",
  },

  // Empty state: a dithered motif
  emptyState: { size: 14, scale: 2, offset: 6.5, spread: 9, base: 0.3, range: 0.7 },
} as const;
