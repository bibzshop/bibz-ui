/** The site's sections, in the order the top bar shows them. */
export const NAV = [
  { to: "/components", label: "Components" },
  { to: "/icons", label: "Icons" },
  { to: "/fonts", label: "Fonts" },
  { to: "/theme", label: "Theme" },
  { to: "/docs", label: "Docs" },
  { to: "/lab", label: "Lab" },
] as const;

/** The regime the field takes behind each section (see signal/looks.ts). */
export function regimeOf(pathname: string): number {
  if (pathname.startsWith("/components/")) return 0;
  if (pathname.startsWith("/components")) return 1;
  if (pathname.startsWith("/icons")) return 0;
  if (pathname.startsWith("/fonts")) return 1;
  if (pathname.startsWith("/theme")) return 0;
  if (pathname.startsWith("/lab")) return 1;
  return 3;
}
