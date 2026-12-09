import { useState } from "react";

import {
  ConstellationGrid,
  type ConstellationItem,
  type SpatialMode,
} from "@/registry/data/ui/constellation-grid/constellation-grid";

const svg = (markup: string) => `data:image/svg+xml,${encodeURIComponent(markup)}`;

const poster = (h1: number, h2: number, accent: number, num: string) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" width="420" height="580" viewBox="0 0 420 580">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="hsl(${h1} 48% 15%)"/>
        <stop offset="55%" stop-color="hsl(${h2} 44% 25%)"/>
        <stop offset="100%" stop-color="hsl(${h1} 54% 9%)"/>
      </linearGradient>
    </defs>
    <rect width="420" height="580" fill="url(#g)"/>
    <circle cx="210" cy="235" r="102" fill="hsl(${accent} 88% 72%)" opacity="0.88"/>
    <circle cx="210" cy="235" r="142" fill="none" stroke="hsl(${accent} 90% 86%)" stroke-opacity="0.32" stroke-width="2"/>
    <rect x="44" y="428" width="128" height="8" rx="4" fill="hsl(${accent} 85% 78%)" opacity="0.7"/>
    <text x="44" y="510" fill="rgba(255,255,255,0.88)" font-family="ui-monospace, monospace" font-size="34" font-weight="700">${num}</text>
  </svg>`);

const TITLES: readonly (ConstellationItem & { group: string })[] = [
  { id: "c1", title: "Solaris Meridian", subtitle: "Orbital glass observatory", badge: "Sci-Fi", meta: "2026", group: "sci-fi", image: poster(222, 256, 36, "01") },
  { id: "c2", title: "Kuroshio Current", subtitle: "Deep thermal plumes", badge: "Doc", meta: "2026", group: "doc", image: poster(198, 224, 174, "02") },
  { id: "c3", title: "Dune Echoes", subtitle: "70mm desert studies", badge: "Sci-Fi", meta: "2024", group: "sci-fi", image: poster(24, 38, 48, "03") },
  { id: "c4", title: "Nocturne Tape", subtitle: "Analog synth diaries", badge: "Music", meta: "2025", group: "music", image: poster(280, 314, 340, "04") },
  { id: "c5", title: "Brutalist Pavilion", subtitle: "Limestone colonnade", badge: "Design", meta: "2025", group: "design", image: poster(210, 196, 168, "05") },
  { id: "c6", title: "Glasshouse 04", subtitle: "Reeded conservatory", badge: "Design", meta: "2026", group: "design", image: poster(150, 176, 88, "06") },
  { id: "c7", title: "Chromatic Atlas", subtitle: "Print color archive", badge: "Design", meta: "2026", group: "design", image: poster(246, 212, 194, "07") },
  { id: "c8", title: "Subzero Harmonics", subtitle: "Arctic ice acoustics", badge: "Music", meta: "2025", group: "music", image: poster(196, 218, 200, "08") },
  { id: "c9", title: "Monolith Zero", subtitle: "E-ink instrument", badge: "Sci-Fi", meta: "2026", group: "sci-fi", image: poster(232, 260, 184, "09") },
  { id: "c10", title: "Sunken Courtyard", subtitle: "Coastal cliff library", badge: "Doc", meta: "2024", group: "doc", image: poster(28, 18, 44, "10") },
  { id: "c11", title: "Kinetic Loom", subtitle: "Sand grain physics", badge: "Design", meta: "2026", group: "design", image: poster(264, 236, 52, "11") },
  { id: "c12", title: "Drift & Refraction", subtitle: "Spatial soundscape", badge: "Music", meta: "2026", group: "music", image: poster(318, 286, 26, "12") },
];

export default function ConstellationGridDemo() {
  const [mode, setMode] = useState<SpatialMode>("constellation");
  const [filter, setFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const items = TITLES.map((item) => ({
    ...item,
    lit: filter === "all" || item.group === filter,
  }));

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {["all", "sci-fi", "design", "music", "doc"].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setFilter(g)}
              className={
                filter === g
                  ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
                  : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
              }
            >
              {g}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">
          Drag or scroll · toggle Constellation ↔ Sphere · click Random to spin
        </span>
      </div>

      <ConstellationGrid
        items={items}
        mode={mode}
        onModeChange={setMode}
        selectedId={selectedId}
        onSelect={(item) => setSelectedId((prev) => (prev === item.id ? null : item.id))}
        height={500}
      />
    </div>
  );
}

export const layout = "padded";

export const variants = {
  SphereStart: () => <ConstellationGrid items={TITLES} defaultMode="sphere" height={440} />,
  DitherEffect: () => <ConstellationGrid items={TITLES} defaultMode="constellation" effect="dither" height={440} />,
};

export const props = [
  { name: "items", type: "ConstellationItem[]", description: "Tiles rendered in the spatial WebGL2 stage (supports lit filter dimming)." },
  { name: "mode", type: '"constellation" | "sphere"', description: "Controlled spatial geometry; morphs continuously on change." },
  { name: "defaultMode", type: '"constellation" | "sphere"', default: '"constellation"', description: "Uncontrolled initial spatial mode." },
  { name: "selectedId", type: "string | null", description: "Focused item id; parts neighboring tiles outward." },
  { name: "onSelect", type: "(item, index) => void", description: "Fires when clicking the crest item or pressing Enter." },
  { name: "height", type: "number | string", default: "540", description: "Stage height." },
  { name: "showControls", type: "boolean", default: "true", description: "Show floating Constellation / Sphere morph pill." },
  { name: "showRandomButton", type: "boolean", default: "true", description: "Show Random dice spin button." },
];
