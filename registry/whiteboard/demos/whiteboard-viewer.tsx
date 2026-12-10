import { WhiteboardViewer } from "@/registry/whiteboard/ui/whiteboard-viewer";

export const layout = "padded";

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

const MAP = {
  skeleton: [
    { type: "ellipse" as const, x: 0, y: 0, width: 160, height: 80, label: { text: "Launch" } },
    { type: "text" as const, x: 200, y: -40, text: "• Pricing\n• Docs\n• Blog post", fontSize: 18 },
  ],
};

export default function WhiteboardViewerDemo() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {[
        { title: "Login flow", scene: LOGIN },
        { title: "Launch map", scene: MAP },
      ].map(({ title, scene }) => (
        <figure
          key={title}
          className="overflow-hidden rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow)"
        >
          <WhiteboardViewer assetPath={ASSETS} scene={scene} label={title} className="aspect-video bg-surface-sunken" />
          <figcaption className="border-t border-line px-3 py-2 text-sm font-medium">{title}</figcaption>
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
