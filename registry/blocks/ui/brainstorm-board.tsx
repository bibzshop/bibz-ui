"use client";

/**
 * Brainstorm board — a topic in the middle, sticky notes around it, a Bibz
 * toolbar with the sketching tools and one button per note colour, the people
 * on the board and an export menu. On the `whiteboard` family (Excalidraw).
 * Props: `topic`, `scene` (defaults to a sample board), `collaborators`, `onSceneChange`.
 */
import * as React from "react";

import { Lightbulb } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import {
  type ExcalidrawElementSkeleton,
  useWhiteboardInsert,
  Whiteboard,
  WhiteboardCanvas,
  WhiteboardOverlay,
  type WhiteboardScene,
} from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import { WhiteboardCollaborators, type WhiteboardPresence } from "@/registry/whiteboard/ui/whiteboard-collaborators";
import { WhiteboardExportMenu } from "@/registry/whiteboard/ui/whiteboard-export-menu";
import {
  WhiteboardToolbar,
  WhiteboardToolbarButton,
  WhiteboardToolbarSeparator,
  WhiteboardTools,
  whiteboardTools,
} from "@/registry/whiteboard/ui/whiteboard-toolbar";

/** Note colours: Excalidraw's palette, painted on the canvas (drawing content, not UI). */
const NOTES = [
  { id: "yellow", label: "Yellow note", fill: "#ffec99", stroke: "#f08c00" },
  { id: "pink", label: "Pink note", fill: "#ffc9c9", stroke: "#e03131" },
  { id: "green", label: "Green note", fill: "#b2f2bb", stroke: "#2f9e44" },
  { id: "blue", label: "Blue note", fill: "#a5d8ff", stroke: "#1971c2" },
] as const;

type NoteColor = (typeof NOTES)[number]["id"];

function note(x: number, y: number, text: string, color: NoteColor = "yellow"): ExcalidrawElementSkeleton {
  const c = NOTES.find((n) => n.id === color) ?? NOTES[0];
  return {
    type: "rectangle",
    x,
    y,
    width: 170,
    height: 120,
    backgroundColor: c.fill,
    strokeColor: c.stroke,
    fillStyle: "solid",
    roundness: { type: 3 },
    customData: { kind: "note" },
    label: { text, fontSize: 18 },
  };
}

const sampleScene = (topic: string): WhiteboardScene => ({
  skeleton: [
    {
      type: "ellipse",
      id: "topic",
      x: 300,
      y: 230,
      width: 260,
      height: 130,
      strokeWidth: 2,
      label: { text: topic, fontSize: 24 },
    },
    note(20, 40, "Referral\ncredits"),
    note(330, -10, "Annual plan\ndiscount", "green"),
    note(640, 40, "Onboarding\nemails", "blue"),
    note(-20, 300, "Template\ngallery", "pink"),
    note(680, 320, "Partner\nintegrations"),
    note(320, 450, "Student\npricing", "green"),
    { type: "arrow", x: 190, y: 120, width: 120, height: 120, end: { id: "topic" }, strokeStyle: "dashed" },
    { type: "arrow", x: 670, y: 160, width: -110, height: 90, end: { id: "topic" }, strokeStyle: "dashed" },
  ],
});

const SKETCH_TOOLS = whiteboardTools.filter((t) =>
  ["hand", "selection", "freedraw", "arrow", "text", "eraser"].includes(t.tool),
);

function NoteButtons() {
  const insert = useWhiteboardInsert();
  return NOTES.map((c) => (
    <WhiteboardToolbarButton
      key={c.id}
      tooltip={`Add a ${c.label.toLowerCase()}`}
      onClick={() => insert([note(0, 0, "New idea", c.id)])}
    >
      <span
        aria-hidden
        className="size-4 rounded-(--shape-sm) border border-line-strong"
        style={{ backgroundColor: c.fill }}
      />
    </WhiteboardToolbarButton>
  ));
}

const SAMPLE_PEOPLE: WhiteboardPresence[] = [
  { id: "mia", name: "Mia Chen", pointer: { x: 560, y: 120 } },
  { id: "omar", name: "Omar Haddad", pointer: { x: 120, y: 420 } },
  { id: "lea", name: "Léa Martin" },
];

export interface BrainstormBoardProps extends React.ComponentProps<"section"> {
  /** Where Excalidraw's `fonts/` folder is served (see `whiteboard`); otherwise a CDN. */
  assetPath?: string;
  topic?: string;
  scene?: WhiteboardScene;
  collaborators?: readonly WhiteboardPresence[];
  onSceneChange?: (scene: WhiteboardScene) => void;
}

function BrainstormBoard({
  assetPath,
  topic = "Q3 growth ideas",
  scene,
  collaborators = SAMPLE_PEOPLE,
  onSceneChange,
  className,
  ...props
}: BrainstormBoardProps) {
  const [initial] = React.useState(() => scene ?? sampleScene(topic));
  const [ideas, setIdeas] = React.useState(
    () => initial.skeleton?.filter((s) => s.customData?.kind === "note").length ?? 0,
  );

  return (
    <section
      data-slot="brainstorm-board"
      className={cn(
        "flex flex-col overflow-hidden rounded-(--card-radius) border border-line bg-card surface-card text-card-foreground shadow-(--card-shadow)",
        className,
      )}
      {...props}
    >
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="flex size-8 items-center justify-center rounded-(--shape-md) bg-fill-selected text-fill-selected-text">
          <Lightbulb className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="truncate font-display text-sm font-semibold">{topic}</h2>
          <p className="text-xs text-muted-foreground">
            {ideas} {ideas === 1 ? "idea" : "ideas"} · double-click a note to edit it
          </p>
        </div>
      </header>
      <Whiteboard
        assetPath={assetPath}
        defaultScene={initial}
        nativeToolbar={false}
        name={topic}
        onSceneChange={(next) => {
          setIdeas(next.elements?.filter((el) => !el.isDeleted && el.customData?.kind === "note").length ?? 0);
          onSceneChange?.(next);
        }}
        className="h-[clamp(28rem,calc(100dvh-9rem),52rem)] rounded-none border-0"
      >
        <WhiteboardCanvas
          topRight={
            <>
              <WhiteboardCollaborators collaborators={collaborators} />
              <WhiteboardExportMenu />
            </>
          }
        />
        <WhiteboardOverlay position="bottom">
          <WhiteboardToolbar>
            <WhiteboardTools tools={SKETCH_TOOLS} />
            <WhiteboardToolbarSeparator />
            <NoteButtons />
          </WhiteboardToolbar>
        </WhiteboardOverlay>
      </Whiteboard>
    </section>
  );
}

export { BrainstormBoard };
