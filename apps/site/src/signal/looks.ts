/**
 * How the field draws itself under each Bibz style: the mark, the cell size
 * and the solid shown in the home page's window. Shared by the pages (labels)
 * and the lazy engine (numbers). One entry per style in `SKINS`.
 */
export interface Look {
  /** Mark program in the shader (see shaders.ts). */
  readonly mark: number;
  /** Cell pitch in CSS px on a desktop screen. */
  readonly cell: number;
  /** Signed-distance solid shown in the solid regime. */
  readonly solid: number;
  /** What the visitor reads in the readout. */
  readonly marks: string;
  readonly object: string;
}

export const LOOKS: Readonly<Record<string, Look>> = {
  // Design styles (aesthetic)
  flat: { mark: 1, cell: 11, solid: 0, marks: "vector lines", object: "box frame" },
  modern: { mark: 6, cell: 12, solid: 6, marks: "registration ticks", object: "rounded slab" },
  tonal: { mark: 8, cell: 14, solid: 8, marks: "tone blocks", object: "stepped discs" },
  glass: { mark: 2, cell: 14, solid: 1, marks: "frosted panes", object: "octahedron" },
  neumorph: { mark: 3, cell: 13, solid: 9, marks: "embossed dots", object: "pebble" },
  clay: { mark: 0, cell: 12, solid: 3, marks: "halftone", object: "three blobs" },
  brutalist: { mark: 9, cell: 16, solid: 10, marks: "offset blocks", object: "cross" },
  bitmap: { mark: 10, cell: 12, solid: 4, marks: "1-bit pixels", object: "cube" },
  // Brands (brand)
  apple: { mark: 2, cell: 14, solid: 6, marks: "frosted glass", object: "squircle slab" },
  claude: { mark: 7, cell: 13, solid: 7, marks: "warm editorial", object: "parchment folio" },
  perplexity: { mark: 1, cell: 12, solid: 1, marks: "citation lines", object: "prism" },
  linear: { mark: 6, cell: 11, solid: 6, marks: "hairline ticks", object: "machined slab" },
  vercel: { mark: 1, cell: 11, solid: 0, marks: "monochrome grid", object: "pyramid frame" },
  stripe: { mark: 8, cell: 13, solid: 8, marks: "layered planes", object: "stepped card" },
  raycast: { mark: 2, cell: 12, solid: 5, marks: "obsidian frost", object: "command lens" },
  supabase: { mark: 6, cell: 12, solid: 4, marks: "schema ticks", object: "data cube" },
  notion: { mark: 7, cell: 12, solid: 7, marks: "pencil hatching", object: "stack of pages" },
  nothing: { mark: 5, cell: 10, solid: 5, marks: "dot matrix", object: "ringed sphere" },
  myne: { mark: 4, cell: 12, solid: 2, marks: "ascii dither", object: "torus" },
};

export const lookOf = (skin: string | undefined): Look => LOOKS[skin ?? "flat"] ?? (LOOKS.flat as Look);

/** The four regimes of the field. */
export const REGIMES = ["noise", "scanlines", "solid", "terrain"] as const;

/**
 * The field is the site's design, not a decoration, so the theme's Texture
 * dial (0–2.2) cannot switch it off, nor dim it: three styles set the dial to
 * 0 for their own textures, and a 1-bit mark drawn at half strength no longer
 * reads as a shape. Below 1 ("as designed") the dial is ignored; above 1 the
 * field gets louder with it, as everything else does.
 */
export const FIELD_FLOOR = 1;
export const fieldGain = (texture: number) =>
  Math.min(Math.max(Number.isFinite(texture) ? texture : 1, FIELD_FLOOR), 2.2);
