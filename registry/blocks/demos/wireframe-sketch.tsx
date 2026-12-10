import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { WireframeSketch } from "@/registry/blocks/ui/wireframe-sketch";

export const layout = "padded";

export default function WireframeSketchDemo() {
  return <WireframeSketch assetPath="/excalidraw/" />;
}

export const props = [
  { name: "assetPath", type: "string", description: "Where Excalidraw's fonts are served (self-hosting)." },
  { name: "title", type: "string", default: '"Landing page"', description: "Page name, also the export file name." },
  { name: "scene", type: "WhiteboardScene", description: "Initial wireframe; defaults to a landing page." },
  {
    name: "kit",
    type: "WhiteboardLibraryEntry[]",
    default: "wireframeKit",
    description: "Blocks offered in the UI kit panel.",
  },
  { name: "onSceneChange", type: "(scene) => void", description: "Every change to the wireframe." },
];
