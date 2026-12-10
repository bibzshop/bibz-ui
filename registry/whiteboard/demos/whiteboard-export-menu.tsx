import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { Button } from "@/registry/base/ui/button";
import { Share } from "@/registry/core/lib/icons";
import { Whiteboard, WhiteboardCanvas } from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import { WhiteboardExportMenu } from "@/registry/whiteboard/ui/whiteboard-export-menu";

export const layout = "padded";

/** The site serves Excalidraw's fonts here (no CDN); in your app, wherever you copy them. */
const ASSETS = "/excalidraw/";

const SCENE = {
  skeleton: [
    { type: "ellipse" as const, x: 0, y: 0, width: 160, height: 100, label: { text: "Export me" } },
    { type: "text" as const, x: 200, y: 36, text: "PNG · SVG · JSON", fontSize: 20 },
  ],
};

export default function WhiteboardExportMenuDemo() {
  return (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} name="export-demo" className="h-[420px]">
      <WhiteboardCanvas topRight={<WhiteboardExportMenu />} />
    </Whiteboard>
  );
}

export const variants = {
  "Custom trigger, dark images": () => (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} className="h-[420px]">
      <WhiteboardCanvas
        topRight={
          <WhiteboardExportMenu formats={["png", "svg"]} dark fileName="sketch">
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
