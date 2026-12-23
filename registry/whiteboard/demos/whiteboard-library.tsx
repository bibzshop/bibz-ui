import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { Whiteboard, WhiteboardCanvas, WhiteboardOverlay } from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import { WhiteboardLibrary, type WhiteboardLibraryEntry } from "@/registry/whiteboard/ui/whiteboard-library";

export const layout = "padded";

/** The site serves Excalidraw's fonts here (no CDN); in your app, wherever you copy them. */
const ASSETS = "/excalidraw/";

/** Two shapes placed from the library. */
const SCENE = {
  skeleton: [
    { type: "rectangle" as const, x: 40, y: 120, width: 180, height: 90, label: { text: "Sign up" } },
    { type: "ellipse" as const, x: 320, y: 110, width: 180, height: 110, label: { text: "Welcome" } },
    { type: "arrow" as const, x: 224, y: 165, width: 90, height: 0 },
  ],
};

export default function WhiteboardLibraryDemo() {
  return (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} className="h-[520px]">
      <WhiteboardCanvas />
      <WhiteboardOverlay position="right">
        <WhiteboardLibrary />
      </WhiteboardOverlay>
    </Whiteboard>
  );
}

const UI_KIT: WhiteboardLibraryEntry[] = [
  {
    id: "button",
    name: "Button",
    skeleton: [
      { type: "rectangle", x: 0, y: 0, width: 140, height: 44, roundness: { type: 3 }, label: { text: "Button" } },
    ],
  },
  {
    id: "input",
    name: "Input",
    skeleton: [
      { type: "rectangle", x: 0, y: 0, width: 240, height: 44 },
      { type: "text", x: 12, y: 12, text: "Placeholder", fontSize: 16, strokeColor: "#868e96" },
    ],
  },
  {
    id: "avatar",
    name: "Avatar",
    skeleton: [{ type: "ellipse", x: 0, y: 0, width: 64, height: 64 }],
  },
];

export const variants = {
  "Custom items, one column": () => (
    <Whiteboard assetPath={ASSETS} className="h-[420px]">
      <WhiteboardCanvas />
      <WhiteboardOverlay position="right">
        <WhiteboardLibrary title="UI kit" items={UI_KIT} columns={1} className="w-40" />
      </WhiteboardOverlay>
    </Whiteboard>
  ),
};

export const props = [
  {
    name: "items",
    type: "WhiteboardLibraryEntry[]",
    default: "whiteboardShapes",
    description: "{ id, name, skeleton }.",
  },
  { name: "title", type: "ReactNode", default: '"Shapes"', description: "Panel heading; null hides it." },
  { name: "columns", type: "1 | 2 | 3", default: "2", description: "Grid columns." },
  { name: "preview", type: "ReactNode", description: "WhiteboardLibraryItem: replaces the drawn preview." },
];
