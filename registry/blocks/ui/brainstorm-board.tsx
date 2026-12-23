"use client";

/**
 * Brainstorm board — a topic in the middle, sticky notes around it, a Bibz
 * toolbar with the sketching tools and one button per note colour, the people
 * on the board and an export menu. On the `whiteboard` family (Excalidraw).
 * On a phone the sample board opens in portrait, two notes across.
 * Props: `topic`, `scene` (defaults to a sample board), `collaborators`, `onSceneChange`.
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";

import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { Download } from "@/registry/core/lib/icons";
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
    // Dark text on every colour: the note's own outline colour is too faint to read.
    label: { text, fontSize: 18, strokeColor: "#1e1e1e" },
  };
}

/** The first scene is drawn once, for the screen it opens on. */
const opensOnPhone = () => typeof window !== "undefined" && window.innerWidth < 768;

/** Two notes across, the topic in the middle. */
const phoneScene = (topic: string): WhiteboardScene => ({
  skeleton: [
    {
      type: "ellipse",
      id: "topic",
      x: 60,
      y: 290,
      width: 260,
      height: 120,
      strokeWidth: 2,
      label: { text: topic, fontSize: 24 },
    },
    note(0, 0, "Referral\ncredits"),
    note(210, 0, "Onboarding\nemails", "blue"),
    note(0, 140, "Annual plan\ndiscount", "green"),
    note(210, 140, "Partner\nintegrations"),
    note(0, 440, "Template\ngallery", "pink"),
    note(210, 440, "Student\npricing", "green"),
  ],
});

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
    note(345, 400, "Student\npricing", "green"),
    { type: "arrow", x: 190, y: 120, width: 120, height: 120, end: { id: "topic" }, strokeStyle: "dashed" },
    { type: "arrow", x: 670, y: 160, width: -110, height: 90, end: { id: "topic" }, strokeStyle: "dashed" },
  ],
});

const SKETCH_TOOLS = whiteboardTools.filter((t) =>
  ["hand", "selection", "freedraw", "arrow", "text", "eraser"].includes(t.tool),
);

/** Two fingers move the board on a phone: the hand and the arrow leave their place to the notes. */
const PHONE_TOOLS = SKETCH_TOOLS.filter((t) => t.tool !== "hand" && t.tool !== "arrow");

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
        className="size-4 shrink-0 rounded-(--shape-sm) border border-line-strong"
        style={{ backgroundColor: c.fill }}
      />
    </WhiteboardToolbarButton>
  ));
}

const SAMPLE_PEOPLE: WhiteboardPresence[] = [
  { id: "mia", name: "Mia Chen", pointer: { x: 580, y: 170 } },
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
  const [initial] = React.useState(() => scene ?? (opensOnPhone() ? phoneScene(topic) : sampleScene(topic)));
  const phone = useIsMobile();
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
      <Whiteboard
        assetPath={assetPath}
        defaultScene={initial}
        nativeToolbar={false}
        name={topic}
        onSceneChange={(next) => {
          setIdeas(next.elements?.filter((el) => !el.isDeleted && el.customData?.kind === "note").length ?? 0);
          onSceneChange?.(next);
        }}
        className="flex flex-col h-[clamp(28rem,calc(100dvh-9rem),52rem)] rounded-none border-0 max-sm:h-[38rem] [&_.App-bottom-bar]:hidden [&_.default-sidebar-trigger]:hidden"
      >
        <header className="flex items-center gap-3 border-b border-line px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <h2 className="type-display truncate text-base">{topic}</h2>
            <p className="text-xs text-muted-foreground">
              {ideas} {ideas === 1 ? "idea" : "ideas"}
              <span className="max-sm:hidden"> · double-click a note to edit it</span>
            </p>
          </div>
          <WhiteboardCollaborators collaborators={collaborators} cursors={!phone} />
          <WhiteboardExportMenu>
            <Button variant="outline" size="sm" className="max-sm:w-8 max-sm:px-0">
              <Download />
              <span className="max-sm:sr-only">Export</span>
            </Button>
          </WhiteboardExportMenu>
        </header>
        <div className="relative min-h-0 flex-1">
          <WhiteboardCanvas />
          <WhiteboardOverlay position="bottom">
            <WhiteboardToolbar>
              <WhiteboardTools tools={phone ? PHONE_TOOLS : SKETCH_TOOLS} />
              <WhiteboardToolbarSeparator />
              <NoteButtons />
            </WhiteboardToolbar>
          </WhiteboardOverlay>
        </div>
      </Whiteboard>
    </section>
  );
}

export { BrainstormBoard };
