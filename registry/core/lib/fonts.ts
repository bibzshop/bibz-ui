/**
 * The font axis: a short list, taken from Myne and Maestro.
 *
 * Every face is a Fontsource package (self-hosted, no Google request at run
 * time). `family` is what lands in `--type-body` / `--type-display` /
 * `--type-code`; `style` (the default) keeps the design style's own faces.
 */
export type FontRole = "body" | "display" | "code";

export interface FontOption {
  readonly id: string;
  readonly name: string;
  /** CSS font-family value, fallbacks included. */
  readonly family: string;
  /** npm package that ships the face (import it once in the app). */
  readonly pkg: string;
  readonly roles: readonly FontRole[];
}

const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';

export const FONTS = [
  {
    id: "inter",
    name: "Inter",
    family: `"Inter Variable", "Inter", ${SANS}`,
    pkg: "@fontsource-variable/inter",
    roles: ["body", "display"],
  },
  {
    id: "geist",
    name: "Geist",
    family: `"Geist Variable", "Geist", ${SANS}`,
    pkg: "@fontsource-variable/geist",
    roles: ["body", "display"],
  },
  {
    id: "manrope",
    name: "Manrope",
    family: `"Manrope Variable", "Manrope", ${SANS}`,
    pkg: "@fontsource-variable/manrope",
    roles: ["body", "display"],
  },
  {
    id: "dm-sans",
    name: "DM Sans",
    family: `"DM Sans Variable", "DM Sans", ${SANS}`,
    pkg: "@fontsource-variable/dm-sans",
    roles: ["body", "display"],
  },
  {
    id: "ibm-plex-sans",
    name: "IBM Plex Sans",
    family: `"IBM Plex Sans Variable", "IBM Plex Sans", ${SANS}`,
    pkg: "@fontsource-variable/ibm-plex-sans",
    roles: ["body", "display"],
  },
  {
    id: "figtree",
    name: "Figtree",
    family: `"Figtree Variable", "Figtree", ${SANS}`,
    pkg: "@fontsource-variable/figtree",
    roles: ["body", "display"],
  },
  {
    id: "onest",
    name: "Onest",
    family: `"Onest Variable", "Onest", ${SANS}`,
    pkg: "@fontsource-variable/onest",
    roles: ["body", "display"],
  },
  {
    id: "space-grotesk",
    name: "Space Grotesk",
    family: `"Space Grotesk Variable", "Space Grotesk", ${SANS}`,
    pkg: "@fontsource-variable/space-grotesk",
    roles: ["display"],
  },
  {
    id: "geist-mono",
    name: "Geist Mono",
    family: `"Geist Mono Variable", "Geist Mono", ${MONO}`,
    pkg: "@fontsource-variable/geist-mono",
    roles: ["code", "body"],
  },
  {
    id: "jetbrains-mono",
    name: "JetBrains Mono",
    family: `"JetBrains Mono Variable", "JetBrains Mono", ${MONO}`,
    pkg: "@fontsource-variable/jetbrains-mono",
    roles: ["code"],
  },
  {
    id: "fira-code",
    name: "Fira Code",
    family: `"Fira Code Variable", "Fira Code", ${MONO}`,
    pkg: "@fontsource-variable/fira-code",
    roles: ["code"],
  },
  {
    id: "ibm-plex-mono",
    name: "IBM Plex Mono",
    family: `"IBM Plex Mono", ${MONO}`,
    pkg: "@fontsource/ibm-plex-mono",
    roles: ["code"],
  },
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
