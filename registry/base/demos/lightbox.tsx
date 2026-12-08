import { Button } from "@/registry/base/ui/button";
import { Gallery, Lightbox, LightboxContent, LightboxTrigger, type LightboxImage } from "@/registry/base/ui/lightbox";
import { ImageIcon } from "@/registry/core/lib/icons";

/** Inline landscapes, so the demo needs no network. */
function landscape(hue: number, sun: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="hsl(${hue} 70% 78%)"/><stop offset="1" stop-color="hsl(${hue + 30} 80% 92%)"/>
</linearGradient></defs>
<rect width="1200" height="800" fill="url(#s)"/>
<circle cx="${sun}" cy="260" r="90" fill="hsl(${hue + 40} 90% 96%)"/>
<path d="M0 560 Q300 420 600 520 T1200 480 V800 H0Z" fill="hsl(${hue + 120} 30% 52%)"/>
<path d="M0 640 Q340 540 700 640 T1200 600 V800 H0Z" fill="hsl(${hue + 140} 35% 36%)"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const IMAGES: LightboxImage[] = [
  { src: landscape(200, 300), alt: "Blue morning over green hills", caption: "Morning, from the ridge" },
  { src: landscape(20, 820), alt: "Orange sunset over the valley", caption: "Sunset over the valley" },
  { src: landscape(260, 600), alt: "Violet dusk", caption: "Dusk" },
  { src: landscape(160, 950), alt: "Teal sky above dark hills" },
  { src: landscape(330, 420), alt: "Pink dawn", caption: "Dawn, before the wind" },
  { src: landscape(45, 700), alt: "Golden afternoon" },
];

export const layout = "padded";

export default function LightboxDemo() {
  return <Gallery images={IMAGES} columns={3} className="w-full max-w-xl" />;
}

export const variants = {
  "From a button": () => (
    <Lightbox images={IMAGES} defaultIndex={2}>
      <LightboxTrigger asChild>
        <Button variant="outline">
          <ImageIcon />
          View the photos
        </Button>
      </LightboxTrigger>
      <LightboxContent thumbnails={false} />
    </Lightbox>
  ),
  "Wide thumbnails": () => (
    <Gallery images={IMAGES.slice(0, 4)} columns={2} aspect="video" className="w-full max-w-md" />
  ),
};

export const props = [
  { name: "images", type: "{ src, alt, caption?, thumbnail? }[]", description: "On Lightbox and Gallery." },
  { name: "index / defaultIndex / onIndexChange", type: "number / number / (index) => void", default: "— / 0" },
  { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "— / false" },
  { name: "loop", type: "boolean", default: "true", description: "Next on the last image shows the first." },
  { name: "thumbnails", type: "boolean", default: "true", description: "On LightboxContent: the strip." },
  { name: "index", type: "number", description: "On LightboxTrigger: the image it opens." },
  { name: "columns", type: "2 | 3 | 4 | 5 | 6", default: "3", description: "On Gallery." },
  { name: "aspect", type: '"square" | "video" | "auto"', default: '"square"', description: "On Gallery." },
];
