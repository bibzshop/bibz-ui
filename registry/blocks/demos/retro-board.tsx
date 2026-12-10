import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { RetroBoard } from "@/registry/blocks/ui/retro-board";

export const layout = "padded";

export default function RetroBoardDemo() {
  return <RetroBoard assetPath="/excalidraw/" />;
}

export const variants = {
  "Start, stop, continue": () => (
    <RetroBoard
      assetPath="/excalidraw/"
      title="Team health check"
      columns={[
        { id: "start", title: "Start", fill: "#b2f2bb", stroke: "#2f9e44", notes: ["Demo days"] },
        { id: "stop", title: "Stop", fill: "#ffc9c9", stroke: "#e03131", notes: ["Friday deploys"] },
        { id: "continue", title: "Continue", fill: "#ffec99", stroke: "#f08c00", notes: ["Async standups"] },
      ]}
    />
  ),
};

export const props = [
  { name: "assetPath", type: "string", description: "Where Excalidraw's fonts are served (self-hosting)." },
  { name: "title", type: "string", default: '"Sprint 24 retro"', description: "Board title and export name." },
  {
    name: "columns",
    type: "RetroColumn[]",
    description: "{ id, title, fill, stroke, notes } — note colours are drawing content.",
  },
  { name: "team", type: "WhiteboardPresence[]", description: "People shown in the header." },
  { name: "onSceneChange", type: "(scene) => void", description: "Every change to the board." },
];
