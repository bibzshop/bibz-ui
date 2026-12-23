import { ImageViewer, type ImageViewerItem } from "@/registry/base/ui/image-viewer";

const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

const OBSERVATORY_ART =
  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560">
  <defs>
    <linearGradient id="night" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(226 52% 9%)"/>
      <stop offset="56%" stop-color="hsl(242 40% 20%)"/>
      <stop offset="100%" stop-color="hsl(20 74% 46%)"/>
    </linearGradient>
    <radialGradient id="moon" cx="74%" cy="28%" r="28%">
      <stop offset="0%" stop-color="hsl(48 100% 94%)"/>
      <stop offset="42%" stop-color="hsl(34 94% 72%)" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="hsl(20 74% 46%)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="dome" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(34 44% 72%)"/>
      <stop offset="48%" stop-color="hsl(232 28% 28%)"/>
      <stop offset="100%" stop-color="hsl(224 44% 10%)"/>
    </linearGradient>
  </defs>
  <rect width="900" height="560" fill="url(#night)"/>
  <rect width="900" height="420" fill="url(#moon)"/>
  <g fill="hsl(48 100% 92%)" opacity="0.72">
    <circle cx="110" cy="84" r="1.8"/><circle cx="196" cy="52" r="1.4"/><circle cx="288" cy="112" r="1.6"/>
    <circle cx="380" cy="64" r="2"/><circle cx="512" cy="96" r="1.4"/><circle cx="792" cy="86" r="1.6"/>
    <circle cx="152" cy="176" r="1.2"/><circle cx="446" cy="148" r="1.4"/><circle cx="826" cy="186" r="1.5"/>
  </g>
  <circle cx="666" cy="156" r="38" fill="hsl(48 100% 93%)"/>
  <path d="M0 404 L164 300 L312 364 L490 276 L690 356 L900 288 L900 560 L0 560 Z" fill="hsl(228 42% 13%)"/>
  <path d="M352 384 A118 118 0 0 1 588 384 Z" fill="url(#dome)"/>
  <rect x="336" y="384" width="268" height="84" fill="hsl(226 38% 15%)"/>
  <path d="M462 266 L486 266 L496 384 L452 384 Z" fill="hsl(226 46% 9%)"/>
  <line x1="474" y1="266" x2="650" y2="164" stroke="hsl(46 98% 86%)" stroke-opacity="0.34" stroke-width="1.5" stroke-dasharray="5 7"/>
  <path d="M0 468 L900 468 L900 560 L0 560 Z" fill="hsl(224 52% 8%)"/>
</svg>`);

const ATRIUM_ART = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(34 38% 82%)"/>
      <stop offset="52%" stop-color="hsl(28 24% 48%)"/>
      <stop offset="100%" stop-color="hsl(224 28% 14%)"/>
    </linearGradient>
    <linearGradient id="shaft" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(44 98% 92%)" stop-opacity="0.86"/>
      <stop offset="100%" stop-color="hsl(26 88% 60%)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="900" height="560" fill="url(#wall)"/>
  <polygon points="180,0 520,0 780,560 320,560" fill="url(#shaft)"/>
  <g fill="none" stroke="hsl(226 32% 16%)" stroke-opacity="0.32" stroke-width="2">
    <rect x="90" y="64" width="720" height="432"/>
    <line x1="270" y1="64" x2="270" y2="496"/>
    <line x1="450" y1="64" x2="450" y2="496"/>
    <line x1="630" y1="64" x2="630" y2="496"/>
  </g>
  <path d="M180 496 V236 A135 135 0 0 1 450 236 V496 Z" fill="hsl(226 32% 16%)" opacity="0.82"/>
  <path d="M490 496 V286 A110 110 0 0 1 710 286 V496 Z" fill="hsl(226 32% 16%)" opacity="0.56"/>
  <circle cx="315" cy="236" r="52" fill="hsl(42 96% 84%)" opacity="0.84"/>
</svg>`);

const TOPOGRAPHY_ART =
  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560">
  <defs>
    <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(204 46% 12%)"/>
      <stop offset="60%" stop-color="hsl(186 52% 20%)"/>
      <stop offset="100%" stop-color="hsl(162 46% 16%)"/>
    </linearGradient>
  </defs>
  <rect width="900" height="560" fill="url(#sea)"/>
  <g fill="none" stroke="hsl(168 84% 72%)" stroke-width="1.5">
    <ellipse cx="450" cy="280" rx="370" ry="205" stroke-opacity="0.22"/>
    <ellipse cx="450" cy="280" rx="310" ry="170" stroke-opacity="0.34"/>
    <ellipse cx="450" cy="280" rx="250" ry="136" stroke-opacity="0.48"/>
    <ellipse cx="450" cy="280" rx="190" ry="102" stroke-opacity="0.62"/>
    <ellipse cx="450" cy="280" rx="130" ry="70" stroke-opacity="0.78"/>
    <ellipse cx="450" cy="280" rx="70" ry="38" stroke-opacity="0.92"/>
  </g>
  <circle cx="450" cy="280" r="14" fill="hsl(164 92% 78%)"/>
  <line x1="450" y1="36" x2="450" y2="524" stroke="hsl(168 84% 72%)" stroke-opacity="0.22" stroke-dasharray="4 6"/>
  <line x1="60" y1="280" x2="840" y2="280" stroke="hsl(168 84% 72%)" stroke-opacity="0.22" stroke-dasharray="4 6"/>
</svg>`);

const GALLERY_ITEMS: ImageViewerItem[] = [
  {
    src: OBSERVATORY_ART,
    alt: "High-altitude observatory dome beneath a warm moonlit horizon",
    title: "Summit observatory",
    caption: "First exposure at dusk, 2,840 m",
    metadata: { Lens: "50 mm", Aperture: "f/1.4", ISO: "800" },
  },
  {
    src: ATRIUM_ART,
    alt: "Sunlit brutalist stone atrium with arched colonnade shadows",
    title: "Solar atrium",
    caption: "Midday light across the arches",
    metadata: { Lens: "35 mm", Aperture: "f/2", ISO: "100" },
  },
  {
    src: TOPOGRAPHY_ART,
    alt: "Concentric bathymetric elevation rings plotted on a dark maritime grid",
    title: "Contour map",
    caption: "Sea floor survey, one line every 20 m",
    metadata: { Scale: "1:25,000", Datum: "WGS84" },
  },
];

export default function ImageViewerDemo() {
  return (
    <div className="w-full max-w-xl">
      <ImageViewer images={GALLERY_ITEMS} aspectRatio="16 / 10" />
    </div>
  );
}

export const layout = "center";

export const variants = {
  "Single image": () => (
    <div className="w-full max-w-xl">
      <ImageViewer
        src={ATRIUM_ART}
        alt="Sunlit brutalist stone atrium with arched colonnade shadows"
        title="Solar Atrium"
        caption="Double-click to zoom, or turn the loupe on"
        metadata={["35 mm", "f/2", "ISO 100"]}
        aspectRatio="16 / 10"
      />
    </div>
  ),
  "Rendering modes": () => (
    <div className="w-full max-w-xl">
      <ImageViewer
        src={OBSERVATORY_ART}
        alt="Observatory dome inspected in live Bayer dither mode"
        title="Summit observatory"
        caption="The same photo, drawn with dots"
        defaultMediaMode="dither"
        showMediaModes
        effect="dither"
        aspectRatio="16 / 10"
      />
    </div>
  ),
  "Glass frame": () => (
    <div className="w-full max-w-xl">
      <ImageViewer
        src={TOPOGRAPHY_ART}
        alt="Bathymetric contour rings framed in frosted specular glass"
        title="Contour map"
        caption="A frosted frame around the picture"
        defaultMediaMode="glass"
        effect="glass"
        aspectRatio="16 / 10"
      />
    </div>
  ),
};

export const props = [
  { name: "src", type: "string", description: "Single image URL or inline SVG/data URI." },
  { name: "alt", type: "string", description: "Accessible alternative text for single-image mode." },
  {
    name: "images",
    type: "ImageViewerItem[]",
    description: "Gallery array with src, alt, optional title, caption, and metadata.",
  },
  {
    name: "index",
    type: "number",
    description: "Controlled active image index when using a gallery array.",
  },
  { name: "defaultIndex", type: "number", default: "0", description: "Initial gallery index." },
  { name: "onIndexChange", type: "(index: number) => void", description: "Callback fired when active slide changes." },
  { name: "minZoom", type: "number", default: "1", description: "Minimum magnification level." },
  { name: "maxZoom", type: "number", default: "4", description: "Maximum magnification level." },
  { name: "loupeZoom", type: "number", default: "2.5", description: "Magnification factor inside the circular loupe." },
  {
    name: "effect",
    type: '"inherit" | "none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"inherit"',
    description: "Material finish resolved via useActiveEffect(); auto-enables Bayer dithering under 'dither'.",
  },
  {
    name: "defaultMediaMode",
    type: '"auto" | "original" | "dither" | "glass"',
    default: '"auto"',
    description: "How the image is drawn at first.",
  },
  {
    name: "showMediaModes",
    type: "boolean",
    default: "false",
    description: "Shows a switch between the drawing modes on the image.",
  },
  {
    name: "allowFullscreen",
    type: "boolean",
    default: "true",
    description: "Shows the fullscreen expand action opening a Dialog modal.",
  },
];
