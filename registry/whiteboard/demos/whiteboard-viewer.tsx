import { WhiteboardViewer } from "@/registry/whiteboard/ui/whiteboard-viewer";

/** The site serves Excalidraw's fonts here (no CDN); in your app, wherever you copy them. */
const ASSETS = "/excalidraw/";

const LOGIN = {
  skeleton: [
    {
      type: "rectangle" as const,
      id: "a",
      x: 0,
      y: 0,
      width: 150,
      height: 64,
      roundness: { type: 3 as const },
      label: { text: "Sign in" },
    },
    { type: "diamond" as const, id: "b", x: 230, y: -20, width: 140, height: 104, label: { text: "2FA?" } },
    {
      type: "rectangle" as const,
      id: "c",
      x: 450,
      y: 0,
      width: 150,
      height: 64,
      roundness: { type: 3 as const },
      label: { text: "Home" },
    },
    { type: "arrow" as const, x: 150, y: 32, width: 80, height: 0, start: { id: "a" }, end: { id: "b" } },
    { type: "arrow" as const, x: 370, y: 32, width: 80, height: 0, start: { id: "b" }, end: { id: "c" } },
  ],
};

const LAUNCH = {
  skeleton: [
    {
      type: "ellipse" as const,
      id: "launch",
      x: 0,
      y: 40,
      width: 180,
      height: 90,
      backgroundColor: "#a5d8ff",
      fillStyle: "solid" as const,
      label: { text: "14 March" },
    },
    { type: "text" as const, x: 290, y: 0, text: "Pricing page", fontSize: 22 },
    { type: "text" as const, x: 290, y: 72, text: "Migration guide", fontSize: 22 },
    { type: "text" as const, x: 290, y: 144, text: "Changelog post", fontSize: 22 },
    { type: "line" as const, x: 184, y: 74, width: 92, height: -58 },
    { type: "line" as const, x: 186, y: 86, width: 90, height: 0 },
    { type: "line" as const, x: 184, y: 98, width: 92, height: 58 },
  ],
};

export default function WhiteboardViewerDemo() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-2">
      {[
        { title: "Login flow", meta: "Edited by Ines, yesterday", scene: LOGIN },
        { title: "Launch map", meta: "Edited by Marcus, 2 March", scene: LAUNCH },
      ].map(({ title, meta, scene }) => (
        <figure
          key={title}
          className="overflow-hidden rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow)"
        >
          <WhiteboardViewer
            assetPath={ASSETS}
            scene={scene}
            label={title}
            padding={28}
            className="aspect-video bg-surface-sunken"
          />
          <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line-subtle px-(--card-inset,1rem) py-3 text-sm">
            <span className="font-medium">{title}</span>
            <span className="text-xs text-muted-foreground">{meta}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export const variants = {
  "System fonts": () => <WhiteboardViewer assetPath={ASSETS} scene={LOGIN} inlineFonts={false} className="h-40" />,
};

export const props = [
  {
    name: "scene",
    type: "WhiteboardScene",
    description: "{ elements?, skeleton?, appState?, files? } (keep it stable).",
  },
  { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', description: "`auto` follows `.dark`." },
  { name: "padding", type: "number", default: "16", description: "Space around the drawing." },
  { name: "inlineFonts", type: "boolean", default: "true", description: "Embed the hand-drawn fonts in the SVG." },
  { name: "label", type: "string", default: '"Drawing"', description: "Accessible name." },
  { name: "fallback", type: "ReactNode", description: "Replaces the dotted placeholder." },
];
