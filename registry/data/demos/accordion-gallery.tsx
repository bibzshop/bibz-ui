import { useState } from "react";

import { AccordionGallery, type AccordionGalleryItem } from "@/registry/data/ui/accordion-gallery";

const svg = (markup: string) => `data:image/svg+xml,${encodeURIComponent(markup)}`;

const art = (h1: number, h2: number, accent: number) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="hsl(${h1} 46% 14%)"/>
        <stop offset="60%" stop-color="hsl(${h2} 42% 24%)"/>
        <stop offset="100%" stop-color="hsl(${h1} 52% 9%)"/>
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#bg)"/>
    <circle cx="520" cy="220" r="140" fill="hsl(${accent} 88% 72%)" opacity="0.82"/>
    <path d="M0 420 Q240 310 470 395 T800 355 L800 600 L0 600 Z" fill="hsl(${h1} 44% 11%)" opacity="0.88"/>
  </svg>`);

const ITEMS: readonly AccordionGalleryItem[] = [
  {
    id: "p1",
    title: "Obsidian Pavilion",
    subtitle: "Cantilevered volcanic stone over still alpine water.",
    badge: "Architecture",
    meta: "2026 · Kyoto",
    image: art(220, 248, 36),
  },
  {
    id: "p2",
    title: "Helios Conservatory",
    subtitle: "Fluted glass ribs diffusing zenith daylight across concrete.",
    badge: "Optics",
    meta: "2025 · Zurich",
    image: art(162, 188, 92),
  },
  {
    id: "p3",
    title: "Amber Horizon",
    subtitle: "70mm desert horizon studies captured after dusk.",
    badge: "Cinema",
    meta: "2026 · Atacama",
    image: art(22, 34, 48),
  },
  {
    id: "p4",
    title: "Subzero Atelier",
    subtitle: "Acoustic timber chamber nested inside a coastal glacier ridge.",
    badge: "Sound",
    meta: "2025 · Reykjavik",
    image: art(200, 224, 178),
  },
  {
    id: "p5",
    title: "Nocturne Prism",
    subtitle: "Interactive light installation tuned to ambient phase drift.",
    badge: "Spatial",
    meta: "2026 · Tokyo",
    image: art(276, 308, 340),
  },
];

export default function AccordionGalleryDemo() {
  const [orientation, setOrientation] = useState<"horizontal" | "vertical">("horizontal");
  const [trigger, setTrigger] = useState<"hover" | "click">("hover");
  const [grayscale, setGrayscale] = useState(true);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(["horizontal", "vertical"] as const).map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOrientation(o)}
              className={
                orientation === o
                  ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
                  : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
              }
            >
              {o}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTrigger((t) => (t === "hover" ? "click" : "hover"))}
            className="rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
          >
            trigger={trigger}
          </button>
          <button
            type="button"
            onClick={() => setGrayscale((g) => !g)}
            className="rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
          >
            grayscale={String(grayscale)}
          </button>
        </div>
      </div>

      <AccordionGallery
        items={ITEMS}
        orientation={orientation}
        trigger={trigger}
        grayscale={grayscale}
        height={orientation === "horizontal" ? 410 : 480}
      />
    </div>
  );
}

export const layout = "padded";

export const variants = {
  Vertical: () => <AccordionGallery items={ITEMS.slice(0, 4)} orientation="vertical" trigger="click" height={440} />,
  WithTilt: () => <AccordionGallery items={ITEMS} grayscale={false} tilt={6} height={360} />,
};

export const props = [
  {
    name: "items",
    type: "AccordionGalleryItem[]",
    description: "Panels with id, title, image, subtitle, badge, meta.",
  },
  { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "Expansion axis." },
  { name: "trigger", type: '"hover" | "click"', default: '"hover"', description: "Interaction that opens a panel." },
  { name: "expandRatio", type: "number", default: "4.2", description: "Flex-grow ratio of the expanded panel." },
  {
    name: "parallax",
    type: "boolean",
    default: "true",
    description: "Internal image drift & zoom while panels resize.",
  },
  { name: "tilt", type: "number", default: "0", description: "Optional 3D tilt angle (deg) on collapsed panels." },
  { name: "grayscale", type: "boolean", default: "true", description: "Desaturate collapsed panels until focused." },
];
