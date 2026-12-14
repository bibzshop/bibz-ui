import { useState } from "react";

import { RotateCcw, Wind } from "@/registry/core/lib/icons";
import { MediaGrid, type MediaGridItem, type MediaGridLayout } from "@/registry/data/ui/media-grid";

const svg = (markup: string) => `data:image/svg+xml,${encodeURIComponent(markup)}`;

const plate = (h1: number, h2: number, accent: number) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="hsl(${h1} 46% 14%)"/>
        <stop offset="100%" stop-color="hsl(${h2} 40% 22%)"/>
      </linearGradient>
    </defs>
    <rect width="640" height="480" fill="url(#g)"/>
    <circle cx="420" cy="180" r="110" fill="hsl(${accent} 86% 70%)" opacity="0.82"/>
    <path d="M0 360 Q170 280 330 345 T640 315 L640 480 L0 480 Z" fill="hsl(${h1} 42% 10%)" opacity="0.8"/>
  </svg>`);

const INITIAL: readonly MediaGridItem[] = [
  {
    id: "g1",
    title: "Solaris Meridian",
    subtitle: "Editorial hero card spanning 2×2 in Bento layout.",
    badge: "Hero",
    meta: "2026 · 4K",
    tags: ["Spatial", "Cinema"],
    image: plate(224, 256, 36),
    span: "hero",
    aspectRatio: "4 / 5",
  },
  {
    id: "g2",
    title: "Pavilion Light Study",
    subtitle: "Reflected limestone arches at twilight.",
    badge: "Architecture",
    meta: "2025",
    tags: ["Light"],
    image: plate(188, 214, 168),
    span: "sm",
    aspectRatio: "16 / 10",
  },
  {
    id: "g3",
    title: "Phase Drift",
    subtitle: "Tall acoustic waterfall specimen.",
    badge: "Sound",
    meta: "42 min",
    tags: ["Ambient", "Modular"],
    image: plate(278, 310, 336),
    span: "tall",
    aspectRatio: "3 / 4",
  },
  {
    id: "g4",
    title: "Telemetry Deck",
    subtitle: "Wide panoramic bento panel with subtle hover lift.",
    badge: "System",
    meta: "v2.4",
    tags: ["UI", "Grid"],
    image: plate(204, 232, 186),
    span: "wide",
    aspectRatio: "16 / 10",
  },
  {
    id: "g5",
    title: "Dune Horizon",
    subtitle: "Warm grain study built for SandAway transitions.",
    badge: "Film",
    meta: "70mm",
    tags: ["Analog"],
    image: plate(24, 42, 48),
    span: "sm",
    aspectRatio: "1 / 1",
  },
  {
    id: "g6",
    title: "Glasshouse Ribbing",
    subtitle: "Fluted botanical conservatory.",
    badge: "Optics",
    meta: "2026",
    tags: ["Glass"],
    image: plate(152, 178, 90),
    span: "sm",
    aspectRatio: "4 / 5",
  },
];

const LAYOUTS: readonly MediaGridLayout[] = ["bento", "masonry", "cards", "list"];

export default function MediaGridDemo() {
  const [layoutMode, setLayoutMode] = useState<MediaGridLayout>("bento");
  const [selected, setSelected] = useState<Set<string>>(() => new Set(["g1"]));
  const [dissolving, setDissolving] = useState<Set<string>>(() => new Set());
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());

  const items = INITIAL.filter((i) => !removed.has(i.id));

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {LAYOUTS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLayoutMode(l)}
              className={
                layoutMode === l
                  ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
                  : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
              }
            >
              {l}
            </button>
          ))}
        </div>

        {removed.size > 0 ? (
          <button
            type="button"
            onClick={() => {
              setRemoved(new Set());
              setDissolving(new Set());
            }}
            className="inline-flex items-center gap-1 rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 text-xs font-medium press hover:bg-accent"
          >
            <RotateCcw className="size-3" />
            Restore {removed.size}
          </button>
        ) : (
          <span className="text-xs text-muted-foreground">Click the wind icon on any tile to sand it away</span>
        )}
      </div>

      <MediaGrid
        layout={layoutMode}
        items={items}
        selectable
        selectedIds={selected}
        onToggleSelect={toggle}
        dissolvingIds={dissolving}
        onDissolveComplete={(id) => {
          setRemoved((prev) => new Set(prev).add(id));
          setDissolving((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        }}
        renderActions={(item) => (
          <button
            type="button"
            aria-label={`Sand away ${item.title}`}
            onClick={() => setDissolving((prev) => new Set(prev).add(item.id))}
            className="flex size-6 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md press hover:bg-black/70"
          >
            <Wind className="size-3" />
          </button>
        )}
      />
    </div>
  );
}

export const layout = "padded";

export const variants = {
  Masonry: () => <MediaGrid layout="masonry" columns={3} items={INITIAL} />,
  CompactList: () => <MediaGrid layout="list" items={INITIAL} selectable />,
};

export const props = [
  { name: "items", type: "MediaGridItem[]", description: "Items to display across Bento, Masonry, Cards, or List." },
  {
    name: "layout",
    type: '"bento" | "masonry" | "cards" | "list"',
    default: '"bento"',
    description: "Editorial layout mode.",
  },
  { name: "columns", type: "2 | 3 | 4", default: "4", description: "Column count for cards & masonry." },
  { name: "selectable", type: "boolean", default: "false", description: "Show selection toggle per item." },
  { name: "dissolvingIds", type: "ReadonlySet<string>", description: "Ids currently dissolving with SandAway." },
  { name: "onDissolveComplete", type: "(id: string) => void", description: "Fires after a tile finishes dissolving." },
];
