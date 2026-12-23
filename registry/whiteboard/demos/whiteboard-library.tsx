import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { Whiteboard, WhiteboardCanvas, WhiteboardOverlay } from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import { WhiteboardLibrary, type WhiteboardLibraryEntry } from "@/registry/whiteboard/ui/whiteboard-library";

export const layout = "padded";

/** The site serves Excalidraw's fonts here (no CDN); in your app, wherever you copy them. */
const ASSETS = "/excalidraw/";

/** Two shapes from the library, and room for the next. */
const SCENE = {
  skeleton: [
    {
      type: "rectangle" as const,
      id: "form",
      x: 10,
      y: 0,
      width: 170,
      height: 80,
      roundness: { type: 3 as const },
      label: { text: "Sign up" },
    },
    { type: "diamond" as const, id: "check", x: 0, y: 170, width: 190, height: 128, label: { text: "Invited?" } },
    { type: "arrow" as const, x: 95, y: 80, width: 0, height: 90, start: { id: "form" }, end: { id: "check" } },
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
      { type: "rectangle", x: 0, y: 0, width: 140, height: 44, roundness: { type: 3 }, label: { text: "Save" } },
    ],
  },
  {
    id: "input",
    name: "Input",
    skeleton: [
      { type: "rectangle", x: 0, y: 0, width: 240, height: 44 },
      { type: "text", x: 12, y: 12, text: "name@company.com", fontSize: 16, strokeColor: "#868e96" },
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
