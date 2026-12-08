/**
 * The font axis: about fifty faces, sorted by genre.
 *
 * Every face is a Fontsource package (self-hosted, no Google request at run
 * time), the variable one when it exists. `family` is what lands in
 * `--type-body` / `--type-display` / `--type-code`; `style` (the default)
 * keeps the design style's own faces.
 *
 * Loading a face is the app's job: import its package once (`import
 * "@fontsource-variable/inter"`), or on demand when it is picked
 * (`import("@fontsource-variable/inter")`, one loader per package, as the
 * showcase does). Each face is also a registry item, `@bibz/font-<id>`.
 */
export type FontRole = "body" | "display" | "code";
export type FontGenre = "sans" | "serif" | "mono" | "display" | "pixel";
export const FONT_GENRES: readonly { readonly id: FontGenre; readonly name: string }[] = [
  { id: "sans", name: "Sans serif" },
  { id: "serif", name: "Serif" },
  { id: "mono", name: "Monospace" },
  { id: "display", name: "Display" },
  { id: "pixel", name: "Pixel" },
];

export interface FontOption {
  readonly id: string;
  readonly name: string;
  readonly genre: FontGenre;
  /** CSS font-family value, fallbacks included. */
  readonly family: string;
  /** npm package that ships the face (import it once in the app). */
  readonly pkg: string;
  readonly roles: readonly FontRole[];
}

const FALLBACK: Record<FontGenre, string> = {
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  serif: 'ui-serif, Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "SF Mono", Menlo, monospace',
  display: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  pixel: "ui-monospace, monospace",
};
const TEXT: readonly FontRole[] = ["body", "display"];

/** A face from `@fontsource-variable/<id>` (family "<name> Variable"). */
function variable<const I extends string>(id: I, name: string, genre: FontGenre, roles: readonly FontRole[]) {
  return {
    id,
    name,
    genre,
    roles,
    pkg: `@fontsource-variable/${id}`,
    family: `"${name} Variable", "${name}", ${FALLBACK[genre]}`,
  };
}
/** A face from `@fontsource/<id>`: no variable version, or a style names it plainly ("Pixelify Sans"). */
function fixed<const I extends string>(id: I, name: string, genre: FontGenre, roles: readonly FontRole[]) {
  return { id, name, genre, roles, pkg: `@fontsource/${id}`, family: `"${name}", ${FALLBACK[genre]}` };
}

export const FONTS = [
  // Sans: UI faces.
  variable("inter", "Inter", "sans", TEXT),
  variable("geist", "Geist", "sans", TEXT),
  variable("manrope", "Manrope", "sans", TEXT),
  variable("dm-sans", "DM Sans", "sans", TEXT),
  variable("ibm-plex-sans", "IBM Plex Sans", "sans", TEXT),
  variable("figtree", "Figtree", "sans", TEXT),
  variable("onest", "Onest", "sans", TEXT),
  variable("plus-jakarta-sans", "Plus Jakarta Sans", "sans", TEXT),
  variable("outfit", "Outfit", "sans", TEXT),
  variable("nunito", "Nunito", "sans", TEXT),
  variable("rubik", "Rubik", "sans", TEXT),
  variable("sora", "Sora", "sans", TEXT),
  variable("lexend", "Lexend", "sans", TEXT),
  variable("instrument-sans", "Instrument Sans", "sans", TEXT),
  variable("mona-sans", "Mona Sans", "sans", TEXT),
  variable("roboto", "Roboto", "sans", TEXT),
  variable("space-grotesk", "Space Grotesk", "sans", ["display"]),
  // Serif: editorial, Notion-like reading.
  variable("source-serif-4", "Source Serif 4", "serif", TEXT),
  variable("merriweather", "Merriweather", "serif", TEXT),
  variable("lora", "Lora", "serif", TEXT),
  variable("playfair-display", "Playfair Display", "serif", ["display"]),
  variable("fraunces", "Fraunces", "serif", TEXT),
  variable("newsreader", "Newsreader", "serif", TEXT),
  variable("literata", "Literata", "serif", TEXT),
  variable("eb-garamond", "EB Garamond", "serif", TEXT),
  variable("crimson-pro", "Crimson Pro", "serif", TEXT),
  variable("libre-baskerville", "Libre Baskerville", "serif", TEXT),
  fixed("instrument-serif", "Instrument Serif", "serif", ["display"]),
  fixed("dm-serif-display", "DM Serif Display", "serif", ["display"]),
  fixed("ibm-plex-serif", "IBM Plex Serif", "serif", TEXT),
  // Mono: code.
  variable("geist-mono", "Geist Mono", "mono", ["code", "body"]),
  variable("jetbrains-mono", "JetBrains Mono", "mono", ["code"]),
  variable("fira-code", "Fira Code", "mono", ["code"]),
  fixed("ibm-plex-mono", "IBM Plex Mono", "mono", ["code"]),
  fixed("space-mono", "Space Mono", "mono", ["code", "display"]),
  variable("roboto-mono", "Roboto Mono", "mono", ["code"]),
  variable("source-code-pro", "Source Code Pro", "mono", ["code"]),
  variable("martian-mono", "Martian Mono", "mono", ["code", "display"]),
  fixed("dm-mono", "DM Mono", "mono", ["code"]),
  fixed("commit-mono", "Commit Mono", "mono", ["code"]),
  // Display: headings only.
  variable("bricolage-grotesque", "Bricolage Grotesque", "display", ["display"]),
  variable("syne", "Syne", "display", ["display"]),
  variable("unbounded", "Unbounded", "display", ["display"]),
  variable("big-shoulders-display", "Big Shoulders Display", "display", ["display"]),
  variable("orbitron", "Orbitron", "display", ["display"]),
  fixed("bebas-neue", "Bebas Neue", "display", ["display"]),
  fixed("anton", "Anton", "display", ["display"]),
  // Pixel: bitmap faces, as Myne's styles use them.
  fixed("pixelify-sans", "Pixelify Sans", "pixel", TEXT),
  fixed("silkscreen", "Silkscreen", "pixel", ["display"]),
  fixed("vt323", "VT323", "pixel", ["code", "display"]),
  fixed("doto", "Doto", "pixel", ["display"]),
  fixed("press-start-2p", "Press Start 2P", "pixel", ["display"]),
  fixed("jersey-10", "Jersey 10", "pixel", ["display"]),
  fixed("tiny5", "Tiny5", "pixel", ["display"]),
] as const satisfies readonly FontOption[];

export type FontId = (typeof FONTS)[number]["id"];
/** `style` = the design style's own face for that role. */
export type FontChoice = FontId | "style";

export function fontsFor(role: FontRole): readonly FontOption[] {
  return FONTS.filter((f) => (f.roles as readonly FontRole[]).includes(role));
}

export function fontFamily(id: FontChoice): string | undefined {
  if (id === "style") return undefined;
  return FONTS.find((f) => f.id === id)?.family;
}
