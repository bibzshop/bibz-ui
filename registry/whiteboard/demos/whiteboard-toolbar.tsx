import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { Trash2 } from "@/registry/core/lib/icons";
import {
  useWhiteboard,
  Whiteboard,
  WhiteboardCanvas,
  WhiteboardOverlay,
} from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import {
  WhiteboardStrokeColors,
  WhiteboardStrokeWidths,
  WhiteboardToolbar,
  WhiteboardToolbarButton,
  WhiteboardToolbarSeparator,
  WhiteboardTools,
  whiteboardStrokeColors,
  whiteboardTools,
} from "@/registry/whiteboard/ui/whiteboard-toolbar";

export const layout = "padded";

/** The site serves Excalidraw's fonts here (no CDN); in your app, wherever you copy them. */
const ASSETS = "/excalidraw/";

/** A search page, half drawn: something to pick, recolour and erase. */
const SCENE = {
  skeleton: [
    {
      type: "rectangle" as const,
      id: "query",
      x: 0,
      y: 40,
      width: 200,
      height: 84,
      roundness: { type: 3 as const },
      label: { text: "Search tickets" },
    },
    {
      type: "ellipse" as const,
      id: "results",
      x: 330,
      y: 26,
      width: 210,
      height: 112,
      strokeColor: "#1971c2",
      label: { text: "12 results" },
    },
    { type: "arrow" as const, x: 200, y: 82, width: 130, height: 0, start: { id: "query" }, end: { id: "results" } },
    { type: "text" as const, x: 372, y: 170, text: "sorted by age", fontSize: 18, strokeColor: "#e03131" },
  ],
};

/** The bar keeps what one draws with; the rest stays on Excalidraw's keys. */
const DRAWING = whiteboardTools.filter((t) => !["image", "frame", "line"].includes(t.tool));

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
          <WhiteboardTools tools={DRAWING} />
          <WhiteboardToolbarSeparator />
          <WhiteboardStrokeColors />
          <WhiteboardToolbarSeparator />
          <WhiteboardStrokeWidths />
          <WhiteboardToolbarSeparator />
          <ClearButton />
        </WhiteboardToolbar>
      </WhiteboardOverlay>
    </Whiteboard>
  );
}

const SKETCH = whiteboardTools.filter((t) => ["selection", "hand", "freedraw", "text", "eraser"].includes(t.tool));

export const variants = {
  "Every tool": () => (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} nativeToolbar={false} className="h-[420px]">
      <WhiteboardCanvas />
      <WhiteboardOverlay position="bottom">
        <WhiteboardToolbar>
          <WhiteboardTools />
        </WhiteboardToolbar>
      </WhiteboardOverlay>
    </Whiteboard>
  ),
  "Vertical, a few tools": () => (
    <Whiteboard assetPath={ASSETS} nativeToolbar={false} defaultScene={SCENE} className="h-[420px]">
      <WhiteboardCanvas />
      <WhiteboardOverlay position="left">
        <WhiteboardToolbar orientation="vertical">
          <WhiteboardTools tools={SKETCH} />
          <WhiteboardToolbarSeparator />
          <WhiteboardStrokeColors colors={whiteboardStrokeColors.slice(0, 3)} />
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
  {
    name: "colors",
    type: "WhiteboardStrokeColor[]",
    default: "whiteboardStrokeColors",
    description: "WhiteboardStrokeColors: { value, label }; for the next shape and the selected ones.",
  },
  {
    name: "widths",
    type: "WhiteboardStrokeWidth[]",
    default: "whiteboardStrokeWidths",
    description: "WhiteboardStrokeWidths: { value, label }.",
  },
  { name: "tooltip", type: "string", description: "WhiteboardToolbarButton: tooltip and accessible name." },
];
