import { useState } from "react";

import { FlexCarousel, type FlexCarouselItem } from "@/registry/data/ui/flex-carousel/flex-carousel";

const svg = (markup: string) => `data:image/svg+xml,${encodeURIComponent(markup)}`;

const card = (h1: number, h2: number, accent: number, tag: string) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="600" viewBox="0 0 460 600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="hsl(${h1} 48% 14%)"/>
        <stop offset="55%" stop-color="hsl(${h2} 44% 25%)"/>
        <stop offset="100%" stop-color="hsl(${h1} 52% 9%)"/>
      </linearGradient>
    </defs>
    <rect width="460" height="600" fill="url(#g)"/>
    <circle cx="230" cy="245" r="108" fill="hsl(${accent} 88% 72%)" opacity="0.86"/>
    <path d="M0 440 Q150 355 290 430 T460 390 L460 600 L0 600 Z" fill="hsl(${h1} 46% 10%)" opacity="0.82"/>
    <text x="36" y="546" fill="rgba(255,255,255,0.85)" font-family="ui-monospace, monospace" font-size="22" font-weight="600">${tag}</text>
  </svg>`);

const ITEMS: readonly FlexCarouselItem[] = [
  { id: "f1", title: "Liquid Horizon", subtitle: "Curved glass refraction at screen edges", badge: "01", meta: "WebGL2", image: card(224, 258, 36, "HORIZON") },
  { id: "f2", title: "Chromatic Rim", subtitle: "Velocity-driven RGB dispersion", badge: "02", meta: "Shader", image: card(194, 224, 174, "PRISM") },
  { id: "f3", title: "Solaris Deck", subtitle: "Click any card to center and part neighbors", badge: "03", meta: "Focus", image: card(24, 42, 48, "SOLARIS") },
  { id: "f4", title: "Nocturne Glass", subtitle: "Infinite drag & trackpad inertia stream", badge: "04", meta: "Ribbon", image: card(276, 308, 340, "NOCTURNE") },
  { id: "f5", title: "Botanical Flute", subtitle: "Zero-dependency GPU quad bending", badge: "05", meta: "Optics", image: card(152, 178, 92, "FLUTE") },
  { id: "f6", title: "Monolith Echo", subtitle: "Canvas2D fallback when WebGL2 is absent", badge: "06", meta: "Adaptive", image: card(242, 212, 196, "ECHO") },
];

export default function FlexCarouselDemo() {
  const [edgeBend, setEdgeBend] = useState(1);
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-xs text-muted-foreground">edgeBend</span>
          {[0.4, 1, 1.4].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setEdgeBend(v)}
              className={
                edgeBend === v
                  ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
                  : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
              }
            >
              {v}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">
          {picked ? `Inspected: ${picked}` : "Drag, scroll wheel, or click a card to expand & melt edge distortion"}
        </span>
      </div>

      <FlexCarousel
        items={ITEMS}
        edgeBend={edgeBend}
        height={420}
        onSelect={(item) => setPicked(item.title)}
      />
    </div>
  );
}

export const layout = "padded";

export const variants = {
  Autoplay: () => <FlexCarousel items={ITEMS} autoplay interval={2600} height={380} />,
};

export const props = [
  { name: "items", type: "FlexCarouselItem[]", description: "Cards flowing along the infinite stream." },
  { name: "edgeBend", type: "number", default: "1", description: "Liquid-glass edge curvature intensity (0–1.5)." },
  { name: "dispersion", type: "number", default: "1", description: "Chromatic RGB split intensity at bent edges." },
  { name: "autoplay", type: "boolean", default: "false", description: "Automatically advance cards when unfocused." },
  { name: "interval", type: "number", default: "3600", description: "Autoplay interval in milliseconds." },
  { name: "captureWheel", type: "boolean", default: "true", description: "Capture trackpad/mouse wheel scrolling." },
  { name: "onChange", type: "(index, item) => void", description: "Fires when the centered card changes." },
  { name: "onSelect", type: "(item, index) => void", description: "Fires when inspecting a focused card." },
];
