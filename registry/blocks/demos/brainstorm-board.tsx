import "@/registry/whiteboard/ui/whiteboard/whiteboard.css";

import { BrainstormBoard } from "@/registry/blocks/ui/brainstorm-board";

export const layout = "padded";

export default function BrainstormBoardDemo() {
  return <BrainstormBoard assetPath="/excalidraw/" />;
}

export const variants = {
  "Another topic, alone": () => (
    <BrainstormBoard assetPath="/excalidraw/" topic="Names for the new app" collaborators={[]} />
  ),
};

export const props = [
  { name: "assetPath", type: "string", description: "Where Excalidraw's fonts are served (self-hosting)." },
  {
    name: "topic",
    type: "string",
    default: '"Q3 growth ideas"',
    description: "The subject, in the header and the centre.",
  },
  { name: "scene", type: "WhiteboardScene", description: "Initial board; defaults to a sample around the topic." },
  { name: "collaborators", type: "WhiteboardPresence[]", description: "People on the board, with their cursors." },
  { name: "onSceneChange", type: "(scene) => void", description: "Every change to the board." },
];
