import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { Button } from "@/registry/base/ui/button";
import { Share } from "@/registry/core/lib/icons";
import { Whiteboard, WhiteboardCanvas } from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import { WhiteboardExportMenu } from "@/registry/whiteboard/ui/whiteboard-export-menu";

export const layout = "padded";

/** The site serves Excalidraw's fonts here (no CDN); in your app, wherever you copy them. */
const ASSETS = "/excalidraw/";

/** The floor plan someone wants out of the board. */
const SCENE = {
  skeleton: [
    { type: "rectangle" as const, x: 0, y: 0, width: 420, height: 200, strokeWidth: 4 },
    {
      type: "line" as const,
      x: 250,
      y: 0,
      points: [
        [0, 0],
        [0, 130],
      ] as never,
      strokeWidth: 4,
    },
    { type: "text" as const, x: 72, y: 84, text: "Workshop", fontSize: 24 },
    { type: "text" as const, x: 296, y: 50, text: "Kiln room", fontSize: 20 },
    { type: "arrow" as const, x: 340, y: 260, width: -60, height: -90, strokeColor: "#1971c2" },
    { type: "text" as const, x: 350, y: 250, text: "door opens inward", fontSize: 16, strokeColor: "#1971c2" },
  ],
};

export default function WhiteboardExportMenuDemo() {
  return (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} name="workshop-plan" className="h-[420px]">
      <WhiteboardCanvas topRight={<WhiteboardExportMenu />} />
    </Whiteboard>
  );
}

export const variants = {
  "Custom trigger, dark images": () => (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} className="h-[420px]">
      <WhiteboardCanvas
        topRight={
          <WhiteboardExportMenu formats={["png", "svg"]} dark fileName="workshop-plan-dark">
            <Button size="sm">
              <Share />
              Share
            </Button>
          </WhiteboardExportMenu>
        }
      />
    </Whiteboard>
  ),
};

export const props = [
  {
    name: "formats",
    type: '("png" | "svg" | "json")[]',
    default: '["png", "svg", "json"]',
    description: "Items offered.",
  },
  { name: "fileName", type: "string", description: "Without extension; defaults to the whiteboard's name." },
  { name: "dark", type: "boolean", default: "false", description: "Export the dark rendering." },
  { name: "background", type: "boolean", default: "true", description: "Paint the background." },
  {
    name: "onExport",
    type: "(blob, format, fileName) => void",
    description: "Receive the file instead of downloading it.",
  },
  { name: "children", type: "ReactElement", description: "Replaces the trigger." },
];
