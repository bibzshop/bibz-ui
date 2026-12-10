import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { Whiteboard, WhiteboardCanvas, WhiteboardOverlay } from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import { type WhiteboardPresence, WhiteboardCollaborators } from "@/registry/whiteboard/ui/whiteboard-collaborators";

export const layout = "padded";

/** The site serves Excalidraw's fonts here (no CDN); in your app, wherever you copy them. */
const ASSETS = "/excalidraw/";

const PEOPLE: WhiteboardPresence[] = [
  { id: "ada", name: "Ada Lovelace", pointer: { x: 120, y: 60 } },
  { id: "alan", name: "Alan Turing", pointer: { x: 420, y: 180 } },
  { id: "grace", name: "Grace Hopper", pointer: { x: 260, y: 300 }, idle: true },
  { id: "linus", name: "Linus Torvalds" },
  { id: "margaret", name: "Margaret Hamilton" },
  { id: "ken", name: "Ken Thompson" },
];

const SCENE = {
  skeleton: [
    { type: "rectangle" as const, x: 40, y: 40, width: 200, height: 90, label: { text: "Draft" } },
    { type: "rectangle" as const, x: 340, y: 160, width: 200, height: 90, label: { text: "Review" } },
  ],
};

export default function WhiteboardCollaboratorsDemo() {
  return (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} className="h-[440px]">
      <WhiteboardCanvas topRight={<WhiteboardCollaborators collaborators={PEOPLE} />} />
    </Whiteboard>
  );
}

export const variants = {
  "Stack only, no cursors": () => (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} className="h-[360px]">
      <WhiteboardCanvas />
      <WhiteboardOverlay position="bottom">
        <WhiteboardCollaborators collaborators={PEOPLE} cursors={false} size="default" max={3} />
      </WhiteboardOverlay>
    </Whiteboard>
  ),
};

export const props = [
  {
    name: "collaborators",
    type: "WhiteboardPresence[]",
    description: "{ id, name, avatarUrl?, pointer? (scene x, y), idle? }.",
  },
  { name: "max", type: "number", default: "4", description: "Avatars before the +N." },
  { name: "size", type: '"sm" | "default" | "lg"', default: '"sm"', description: "Avatar size." },
  { name: "cursors", type: "boolean", default: "true", description: "Draw each pointer on the canvas." },
];
