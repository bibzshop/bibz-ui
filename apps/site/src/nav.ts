/** The site's sections, in the order the top bar shows them: five, and the rest under "More". */
export interface Section {
  readonly to: string;
  readonly label: string;
  /** What the page is for, in the menus and in the page's own description. */
  readonly line: string;
}

export const NAV: readonly Section[] = [
  { to: "/components", label: "Components", line: "Every component, live, by what you are looking for." },
  { to: "/blocks", label: "Blocks", line: "Whole screens, ready to fill with your data." },
  { to: "/theme", label: "Studio", line: "Compose a theme and see every component follow." },
  { to: "/lab", label: "Lab", line: "Real screens under any style, palette and effect." },
  { to: "/docs", label: "Docs", line: "Install, theme and update the library, in any app." },
];

export const MORE: readonly Section[] = [
  { to: "/icons", label: "Icons", line: "Five icon sets behind one import, and a pixel icon builder." },
  { to: "/fonts", label: "Fonts", line: "Self-hosted faces to explore, compare and pair." },
  { to: "/personas", label: "Personas", line: "A character for each of your agents." },
  { to: "/changelog", label: "Changelog", line: "What changed in each version of @bibzshop/ui." },
];

export const INSTALL = "npx shadcn@latest add @bibz/button";
