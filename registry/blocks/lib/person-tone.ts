/**
 * Person tone — the tint of a face without a photo: one of the palette's five chart colours, always
 * the same for the same name, so a board reads by person at a glance.
 *
 *   <AvatarFallback className={personTone(name)}>{personInitials(name)}</AvatarFallback>
 */
const TONES = [
  "bg-chart-1/18 text-[color-mix(in_oklab,var(--chart-1)_45%,var(--text))]",
  "bg-chart-2/18 text-[color-mix(in_oklab,var(--chart-2)_45%,var(--text))]",
  "bg-chart-3/18 text-[color-mix(in_oklab,var(--chart-3)_45%,var(--text))]",
  "bg-chart-4/18 text-[color-mix(in_oklab,var(--chart-4)_45%,var(--text))]",
  "bg-chart-5/18 text-[color-mix(in_oklab,var(--chart-5)_45%,var(--text))]",
] as const;

export function personTone(name: string): string {
  // FNV-1a: two names that differ by a letter are far apart.
  let hash = 2166136261;
  for (let i = 0; i < name.length; i++) hash = Math.imul(hash ^ name.charCodeAt(i), 16777619) >>> 0;
  return TONES[(hash >>> 8) % TONES.length] ?? TONES[0];
}

/** Two letters at most: "Mei Lin" is ML. */
export const personInitials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
