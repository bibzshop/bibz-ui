import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import * as React from "react";

import { Whiteboard, WhiteboardCanvas, type WhiteboardScene } from "@/registry/whiteboard/ui/whiteboard/whiteboard";

export const layout = "padded";

/** The site serves Excalidraw's fonts here (no CDN); in your app, wherever you copy them. */
const ASSETS = "/excalidraw/";

const FLOW: WhiteboardScene = {
  skeleton: [
    {
      type: "rectangle",
      id: "asked",
      x: 0,
      y: 0,
      width: 180,
      height: 80,
      roundness: { type: 3 },
      label: { text: "Refund asked" },
    },
    { type: "diamond", id: "check", x: 270, y: -25, width: 190, height: 130, label: { text: "Under 50 €?" } },
    {
      type: "rectangle",
      id: "paid",
      x: 560,
      y: 0,
      width: 180,
      height: 80,
      roundness: { type: 3 },
      backgroundColor: "#b2f2bb",
      fillStyle: "solid",
      label: { text: "Pay at once" },
    },
    { type: "arrow", x: 180, y: 40, width: 100, height: 0, start: { id: "asked" }, end: { id: "check" } },
    {
      type: "arrow",
      x: 450,
      y: 40,
      width: 110,
      height: 0,
      start: { id: "check" },
      end: { id: "paid" },
      label: { text: "yes" },
    },
    { type: "text", x: 300, y: 150, text: "Above it, a person looks first.", fontSize: 18 },
  ],
};

export default function WhiteboardDemo() {
  return (
    <Whiteboard assetPath={ASSETS} defaultScene={FLOW} name="refund-flow" className="h-[520px]">
      <WhiteboardCanvas />
    </Whiteboard>
  );
}

function ControlledDemo() {
  const [scene, setScene] = React.useState<WhiteboardScene>(FLOW);
  const count = scene.elements?.length ?? scene.skeleton?.length ?? 0;
  return (
    <div className="flex flex-col gap-2">
      <Whiteboard assetPath={ASSETS} scene={scene} onSceneChange={setScene} grid className="h-[440px]">
        <WhiteboardCanvas />
      </Whiteboard>
      <p className="text-xs text-muted-foreground">{count} elements in the scene</p>
    </div>
  );
}

export const variants = {
  "Read-only": () => (
    <Whiteboard assetPath={ASSETS} defaultScene={FLOW} viewMode className="h-[400px]">
      <WhiteboardCanvas />
    </Whiteboard>
  ),
  "Controlled, with grid": ControlledDemo,
  Zen: () => (
    <Whiteboard assetPath={ASSETS} defaultScene={FLOW} zen className="h-[400px]">
      <WhiteboardCanvas />
    </Whiteboard>
  ),
};

export const props = [
  {
    name: "scene",
    type: "WhiteboardScene",
    description: "Controlled scene: { elements?, skeleton?, appState?, files? }.",
  },
  { name: "defaultScene", type: "WhiteboardScene", description: "Uncontrolled initial scene." },
  {
    name: "onSceneChange",
    type: "(scene: WhiteboardScene) => void",
    description: "Called when elements, files or background change.",
  },
  { name: "viewMode", type: "boolean", description: "Read-only: pan and zoom only." },
  { name: "grid", type: "boolean", description: "Show the grid." },
  { name: "zen", type: "boolean", description: "Zen mode: hide most of the UI." },
  { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', description: "`auto` follows `.dark`." },
  {
    name: "nativeToolbar",
    type: "boolean",
    default: "true",
    description: "`false` hides Excalidraw's shape bar (use WhiteboardToolbar).",
  },
  { name: "assetPath", type: "string", description: "Where Excalidraw's `fonts/` folder is served (self-hosting)." },
  { name: "name", type: "string", description: "Drawing name, used for exported files." },
];
