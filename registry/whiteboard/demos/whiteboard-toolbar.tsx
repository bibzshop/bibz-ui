import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { Trash2 } from "@/registry/core/lib/icons";
import {
  Whiteboard,
  WhiteboardCanvas,
  WhiteboardOverlay,
  useWhiteboard,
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
    <Whiteboard assetPath={ASSETS} nativeToolbar={false} className="h-[480px]">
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
