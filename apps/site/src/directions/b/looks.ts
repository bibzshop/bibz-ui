/**
 * How the field draws itself under each Bibz style: the mark, the cell size
 * and the solid shown in the restyle window. Shared by the page (labels) and
 * the lazy engine (numbers).
 */
export interface Look {
  /** Mark program in the shader (see shaders.ts). */
  readonly mark: number;
  /** Cell pitch in CSS px on a desktop screen. */
  readonly cell: number;
  /** Signed-distance solid shown in regime 2. */
  readonly solid: number;
  /** What the visitor reads in the readout. */
  readonly marks: string;
  readonly object: string;
}

export const LOOKS: Readonly<Record<string, Look>> = {
  flat: { mark: 1, cell: 11, solid: 0, marks: "vector lines", object: "box frame" },
  glass: { mark: 2, cell: 14, solid: 1, marks: "frosted panes", object: "octahedron" },
  neumorph: { mark: 3, cell: 13, solid: 2, marks: "embossed dots", object: "torus" },
  clay: { mark: 0, cell: 12, solid: 3, marks: "halftone", object: "three blobs" },
  bitmap: { mark: 4, cell: 12, solid: 4, marks: "5x7 glyphs", object: "cube" },
  nothing: { mark: 5, cell: 10, solid: 5, marks: "dot matrix", object: "ringed sphere" },
};

export const lookOf = (skin: string | undefined): Look => LOOKS[skin ?? "flat"] ?? (LOOKS.flat as Look);

/** The four regimes, in scroll order: one per section of the page. */
export const REGIMES = ["noise", "scanlines", "solid", "terrain"] as const;
