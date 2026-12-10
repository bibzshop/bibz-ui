import { useState } from "react";

import { SlidersHorizontal } from "@/registry/core/lib/icons";
import {
  ConstellationGrid,
  type ConstellationItem,
  type SheetLayout,
  type SpatialMode,
  type TileShape,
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
  {
    id: "c1",
    title: "Solaris Meridian",
    subtitle: "Orbital glass observatory",
    badge: "Sci-Fi",
    meta: "2026",
    group: "sci-fi",
    image: poster(222, 256, 36, "01"),
  },
  {
    id: "c2",
    title: "Kuroshio Current",
    subtitle: "Deep thermal plumes",
    badge: "Doc",
    meta: "2026",
    group: "doc",
    image: poster(198, 224, 174, "02"),
  },
  {
    id: "c3",
    title: "Dune Echoes",
    subtitle: "70mm desert studies",
    badge: "Sci-Fi",
    meta: "2024",
    group: "sci-fi",
    image: poster(24, 38, 48, "03"),
  },
  {
    id: "c4",
    title: "Nocturne Tape",
    subtitle: "Analog synth diaries",
    badge: "Music",
    meta: "2025",
    group: "music",
    image: poster(280, 314, 340, "04"),
  },
  {
    id: "c5",
    title: "Brutalist Pavilion",
    subtitle: "Limestone colonnade",
    badge: "Design",
    meta: "2025",
    group: "design",
    image: poster(210, 196, 168, "05"),
  },
  {
    id: "c6",
    title: "Glasshouse 04",
    subtitle: "Reeded conservatory",
    badge: "Design",
    meta: "2026",
    group: "design",
    image: poster(150, 176, 88, "06"),
  },
  {
    id: "c7",
    title: "Chromatic Atlas",
    subtitle: "Print color archive",
    badge: "Design",
    meta: "2026",
    group: "design",
    image: poster(246, 212, 194, "07"),
  },
  {
    id: "c8",
    title: "Subzero Harmonics",
    subtitle: "Arctic ice acoustics",
    badge: "Music",
    meta: "2025",
    group: "music",
    image: poster(196, 218, 200, "08"),
  },
  {
    id: "c9",
    title: "Monolith Zero",
    subtitle: "E-ink instrument",
    badge: "Sci-Fi",
    meta: "2026",
    group: "sci-fi",
    image: poster(232, 260, 184, "09"),
  },
  {
    id: "c10",
    title: "Sunken Courtyard",
    subtitle: "Coastal cliff library",
    badge: "Doc",
    meta: "2024",
    group: "doc",
    image: poster(28, 18, 44, "10"),
  },
  {
    id: "c11",
    title: "Kinetic Loom",
    subtitle: "Sand grain physics",
    badge: "Design",
    meta: "2026",
    group: "design",
    image: poster(264, 236, 52, "11"),
  },
  {
    id: "c12",
    title: "Drift & Refraction",
    subtitle: "Spatial soundscape",
    badge: "Music",
    meta: "2026",
    group: "music",
    image: poster(318, 286, 26, "12"),
  },
];

const SHAPES: readonly { id: TileShape; label: string }[] = [
  { id: "rounded", label: "Rounded" },
  { id: "square", label: "Square" },
  { id: "squircle", label: "Squircle" },
  { id: "circle", label: "Circle" },
  { id: "hexagon", label: "Hexagon" },
  { id: "organic", label: "Organic" },
  { id: "morph", label: "Morph" },
];

interface TuningState {
  layout: SheetLayout;
  tileShape: TileShape;
  tileGap: number;
  lensBulge: number;
  elasticity: number;
  edgeCurl: number;
  dispersion: number;
  friction: number;
  snap: boolean;
}

const PRESETS: Record<string, TuningState> = {
  Balanced: {
    layout: "brick",
    tileShape: "rounded",
    tileGap: 12,
    lensBulge: 0.65,
    elasticity: 0.15,
    edgeCurl: 0.25,
    dispersion: 0.35,
    friction: 5.5,
    snap: true,
  },
  Honeycomb: {
    layout: "brick",
    tileShape: "hexagon",
    tileGap: 10,
    lensBulge: 0.5,
    elasticity: 0.1,
    edgeCurl: 0.18,
    dispersion: 0.2,
    friction: 6.5,
    snap: true,
  },
  Organic: {
    layout: "brick",
    tileShape: "morph",
    tileGap: 14,
    lensBulge: 0.75,
    elasticity: 0.25,
    edgeCurl: 0.3,
    dispersion: 0.45,
    friction: 5,
    snap: true,
  },
  FlatGrid: {
    layout: "grid",
    tileShape: "square",
    tileGap: 16,
    lensBulge: 0,
    elasticity: 0,
    edgeCurl: 0,
    dispersion: 0,
    friction: 7.5,
    snap: false,
  },
};

export default function ConstellationGridDemo() {
  const [mode, setMode] = useState<SpatialMode>("constellation");
  const [filter, setFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showTuning, setShowTuning] = useState(true);
  const [tuning, setTuning] = useState<TuningState>(PRESETS.Balanced!);

  const items = TITLES.map((item) => ({
    ...item,
    lit: filter === "all" || item.group === filter,
  }));

  const slider = (label: string, key: keyof TuningState, min: number, max: number, step: number, unit = "") => (
    <label className="flex flex-col gap-1 text-[11px]">
      <span className="flex items-center justify-between font-mono text-muted-foreground">
        <span>{label}</span>
        <span className="text-foreground tabular-nums">
          {Number(tuning[key]).toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0)}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Number(tuning[key])}
        onChange={(e) => setTuning((t) => ({ ...t, [key]: Number(e.target.value) }))}
        className="h-1.5 w-full cursor-pointer accent-primary"
      />
    </label>
  );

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
        <div className="flex flex-wrap items-center gap-1.5">
          {Object.entries(PRESETS).map(([label, preset]) => (
            <button
              key={label}
              type="button"
              onClick={() => setTuning(preset)}
              className="rounded-(--button-radius) border border-line bg-surface-raised px-2 py-1 font-mono text-[11px] text-muted-foreground press hover:text-foreground"
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={showTuning}
            onClick={() => setShowTuning((v) => !v)}
            className={
              showTuning
                ? "inline-flex items-center gap-1.5 rounded-(--button-radius) border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-xs font-medium text-primary press"
                : "inline-flex items-center gap-1.5 rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
            }
          >
            <SlidersHorizontal className="size-3" />
            Tune
          </button>
        </div>
      </div>

      {showTuning ? (
        <div className="flex flex-col gap-3 rounded-(--card-radius) border border-line bg-surface-raised p-3">
          {/* Shape selector row */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-2.5">
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 font-mono text-[11px] text-muted-foreground">shape</span>
              {SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setTuning((t) => ({ ...t, tileShape: s.id }))}
                  className={
                    tuning.tileShape === s.id
                      ? "rounded-(--button-radius) bg-primary px-2 py-0.5 font-mono text-[11px] font-medium text-primary-foreground press"
                      : "rounded-(--button-radius) border border-line bg-background px-2 py-0.5 font-mono text-[11px] text-muted-foreground press hover:text-foreground"
                  }
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTuning((t) => ({ ...t, layout: t.layout === "brick" ? "grid" : "brick" }))}
                className="h-6 rounded-(--button-radius) border border-line bg-background px-2 font-mono text-[11px] text-foreground hover:bg-accent"
              >
                layout:{tuning.layout}
              </button>
              <button
                type="button"
                onClick={() => setTuning((t) => ({ ...t, snap: !t.snap }))}
                className={
                  tuning.snap
                    ? "h-6 rounded-(--button-radius) border border-primary/40 bg-primary/10 px-2 font-mono text-[11px] text-primary"
                    : "h-6 rounded-(--button-radius) border border-line bg-background px-2 font-mono text-[11px] text-muted-foreground"
                }
              >
                snap:{tuning.snap ? "on" : "off"}
              </button>
            </div>
          </div>

          {/* Numeric tuning sliders */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {slider("tileGap", "tileGap", 0, 40, 2, "px")}
            {slider("lensBulge", "lensBulge", 0, 1.4, 0.05)}
            {slider("elasticity", "elasticity", 0, 1.2, 0.05)}
            {slider("edgeCurl", "edgeCurl", 0, 1.2, 0.05)}
            {slider("dispersion", "dispersion", 0, 1.5, 0.05)}
            {slider("friction", "friction", 1.5, 12, 0.5)}
          </div>
        </div>
      ) : null}

      <ConstellationGrid
        items={items}
        mode={mode}
        onModeChange={setMode}
        selectedId={selectedId}
        onSelect={(item) => setSelectedId((prev) => (prev === item.id ? null : item.id))}
        layout={tuning.layout}
        tileShape={tuning.tileShape}
        tileGap={tuning.tileGap}
        lensBulge={tuning.lensBulge}
        elasticity={tuning.elasticity}
        edgeCurl={tuning.edgeCurl}
        dispersion={tuning.dispersion}
        friction={tuning.friction}
        snap={tuning.snap}
        height={520}
      />
    </div>
  );
}

export const layout = "padded";

export const variants = {
  PoleFreeSphere: () => (
    <ConstellationGrid items={TITLES} defaultMode="sphere" tileShape="squircle" tileGap={14} height={460} />
  ),
  HexagonSphere: () => (
    <ConstellationGrid items={TITLES} defaultMode="sphere" tileShape="hexagon" tileGap={10} height={460} />
  ),
  OrganicMorph: () => <ConstellationGrid items={TITLES} tileShape="morph" tileGap={14} height={440} />,
  FlatRigidGrid: () => (
    <ConstellationGrid
      items={TITLES}
      layout="grid"
      tileShape="square"
      tileGap={16}
      lensBulge={0}
      elasticity={0}
      edgeCurl={0}
      dispersion={0}
      height={420}
    />
  ),
  DitherEffect: () => <ConstellationGrid items={TITLES} defaultMode="constellation" effect="dither" height={440} />,
};

export const props = [
  {
    name: "items",
    type: "ConstellationItem[]",
    description: "Tiles rendered in the spatial WebGL2 stage (supports lit filter dimming).",
  },
  {
    name: "mode",
    type: '"constellation" | "sphere"',
    description:
      "Controlled spatial geometry; morphs continuously between Constellation sheet and pole-free 3D Sphere.",
  },
  {
    name: "tileShape",
    type: '"rounded" | "square" | "squircle" | "circle" | "hexagon" | "organic" | "morph"',
    default: '"rounded"',
    description: "Anti-aliased SDF silhouette for every tile (morph cycles smoothly between shapes).",
  },
  {
    name: "tileGap",
    type: "number",
    default: "12",
    description: "Spacing gap between adjacent cards in px (applies to both Sheet and Sphere modes).",
  },
  {
    name: "layout",
    type: '"brick" | "grid"',
    default: '"brick"',
    description: "Staggered brick or aligned orthogonal sheet layout.",
  },
  {
    name: "lensBulge",
    type: "number",
    default: "0.65",
    description: "Central optical dome magnification (0 = flat crisp grid, up to 1.5).",
  },
  {
    name: "lensRadius",
    type: "number",
    default: "110",
    description: "Central lens plateau radius in grid px.",
  },
  {
    name: "elasticity",
    type: "number",
    default: "0.15",
    description: "Damped velocity-reactive stretch during drag (0 = completely rigid).",
  },
  {
    name: "edgeCurl",
    type: "number",
    default: "0.25",
    description: "Subtle barrel curvature near viewport edges (0–1.5).",
  },
  {
    name: "dispersion",
    type: "number",
    default: "0.35",
    description: "Chromatic RGB refraction at bent edges (0–2).",
  },
  {
    name: "friction",
    type: "number",
    default: "5.5",
    description: "Inertia decay rate after releasing drag (higher stops faster).",
  },
  {
    name: "snap",
    type: "boolean",
    default: "true",
    description: "Settle smoothly onto the nearest tile center when coasting stops.",
  },
  {
    name: "sphereAutoRotate",
    type: "number",
    default: "0.12",
    description: "Weightless diagonal idle drift speed in sphere mode (rad/s; 0 disables).",
  },
  {
    name: "selectedId",
    type: "string | null",
    description: "Focused item id; parts neighboring tiles outward in both Sheet and Sphere modes.",
  },
  {
    name: "onSelect",
    type: "(item, index) => void",
    description: "Fires when clicking the crest item or pressing Enter.",
  },
];
