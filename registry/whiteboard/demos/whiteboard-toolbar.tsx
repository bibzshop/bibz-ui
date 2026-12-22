import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { Trash2 } from "@/registry/core/lib/icons";
import {
  useWhiteboard,
  Whiteboard,
  WhiteboardCanvas,
  WhiteboardOverlay,
} from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import {
  WhiteboardToolbar,
  WhiteboardToolbarButton,
  WhiteboardToolbarSeparator,
  WhiteboardTools,
  whiteboardTools,
} from "@/registry/whiteboard/ui/whiteboard-toolbar";

export const layout = "padded";

/** The site serves Excalidraw's fonts here (no CDN); in your app, wherever you copy them. */
const ASSETS = "/excalidraw/";

/** Something to pick, move and erase. */
const SCENE = {
  skeleton: [
    { type: "rectangle" as const, x: 40, y: 120, width: 180, height: 90, label: { text: "Search" } },
    { type: "ellipse" as const, x: 320, y: 110, width: 180, height: 110, label: { text: "Results" } },
    { type: "arrow" as const, x: 224, y: 165, width: 90, height: 0 },
  ],
};

function ClearButton() {
  const { api } = useWhiteboard();
  return (
    <WhiteboardToolbarButton tooltip="Clear the board" disabled={!api} onClick={() => api?.resetScene()}>
      <Trash2 />
    </WhiteboardToolbarButton>
  );
}

export default function WhiteboardToolbarDemo() {
  return (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} nativeToolbar={false} className="h-[480px]">
      <WhiteboardCanvas />
      <WhiteboardOverlay position="top">
        <WhiteboardToolbar>
          <WhiteboardTools />
          <WhiteboardToolbarSeparator />
          <ClearButton />
        </WhiteboardToolbar>
      </WhiteboardOverlay>
    </Whiteboard>
  );
}

const SKETCH = whiteboardTools.filter((t) => ["selection", "hand", "freedraw", "text", "eraser"].includes(t.tool));

export const variants = {
  "Vertical, a few tools": () => (
    <Whiteboard assetPath={ASSETS} nativeToolbar={false} className="h-[420px]">
      <WhiteboardCanvas />
      <WhiteboardOverlay position="left">
        <WhiteboardToolbar orientation="vertical">
          <WhiteboardTools tools={SKETCH} />
        </WhiteboardToolbar>
      </WhiteboardOverlay>
    </Whiteboard>
  ),
};

export const props = [
  {
    name: "orientation",
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "WhiteboardToolbar layout.",
  },
  {
    name: "tools",
    type: "WhiteboardToolDef[]",
    default: "whiteboardTools",
    description: "WhiteboardTools: { tool, label, icon, shortcut? }.",
  },
  { name: "tooltip", type: "string", description: "WhiteboardToolbarButton: tooltip and accessible name." },
];
