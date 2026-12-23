import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Shuffle } from "@/registry/core/lib/icons";
import { Whiteboard, WhiteboardCanvas, WhiteboardOverlay } from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import { WhiteboardCollaborators, type WhiteboardPresence } from "@/registry/whiteboard/ui/whiteboard-collaborators";

export const layout = "padded";

/** The site serves Excalidraw's fonts here (no CDN); in your app, wherever you copy them. */
const ASSETS = "/excalidraw/";

const TEAM: WhiteboardPresence[] = [
  { id: "ada", name: "Ines Souza", pointer: { x: 204, y: 118 } },
  { id: "alan", name: "Marcus Boyd", pointer: { x: 512, y: 196 } },
  { id: "grace", name: "Yuna Park", pointer: { x: 318, y: 262 }, idle: true },
  { id: "linus", name: "Camille Ferrari" },
  { id: "margaret", name: "Idris Okafor" },
  { id: "ken", name: "Theo Lindqvist" },
];

/** The path of a parcel, drawn during a review. */
const SCENE = {
  skeleton: [
    {
      type: "rectangle" as const,
      id: "sorted",
      x: 40,
      y: 50,
      width: 190,
      height: 84,
      roundness: { type: 3 as const },
      label: { text: "Sorted in Lyon" },
    },
    {
      type: "rectangle" as const,
      id: "van",
      x: 350,
      y: 130,
      width: 190,
      height: 84,
      roundness: { type: 3 as const },
      label: { text: "On the van" },
    },
    { type: "arrow" as const, x: 230, y: 92, width: 120, height: 80, start: { id: "sorted" }, end: { id: "van" } },
    {
      type: "text" as const,
      x: 60,
      y: 210,
      text: "Why do 4% wait a night here?",
      fontSize: 20,
      strokeColor: "#e03131",
    },
  ],
};

export default function WhiteboardCollaboratorsDemo() {
  return (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} className="h-[440px]">
      <WhiteboardCanvas topRight={<WhiteboardCollaborators collaborators={TEAM} />} />
    </Whiteboard>
  );
}

/** What a socket would send: a new position for whoever is moving. */
function MovingDemo() {
  const [people, setPeople] = React.useState(TEAM);
  const move = () =>
    setPeople((now) =>
      now.map((p) =>
        p.pointer && !p.idle ? { ...p, pointer: { x: 60 + Math.random() * 480, y: 40 + Math.random() * 200 } } : p,
      ),
    );
  return (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} className="h-[400px]">
      <WhiteboardCanvas topRight={<WhiteboardCollaborators collaborators={people} max={3} />} />
      <WhiteboardOverlay position="bottom">
        <Button size="sm" variant="outline" onClick={move}>
          <Shuffle />
          Move everyone
        </Button>
      </WhiteboardOverlay>
    </Whiteboard>
  );
}

export const variants = {
  "Pointers that move": MovingDemo,
  "Stack only, no cursors": () => (
    <Whiteboard assetPath={ASSETS} defaultScene={SCENE} className="h-[360px]">
      <WhiteboardCanvas />
      <WhiteboardOverlay position="bottom">
        <WhiteboardCollaborators collaborators={TEAM} cursors={false} size="default" max={3} />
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
