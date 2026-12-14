"use client";

/**
 * Retro board — a sprint retrospective on a whiteboard: three columns (went
 * well, to improve, actions) of sticky notes, one "add a note" button per
 * column that stacks the note under the others, the team and an export. On the
 * `whiteboard` family (Excalidraw).
 * Props: `title`, `columns` (id, title, note colours, notes), `team`, `onSceneChange`.
 */
import * as React from "react";

import { Plus } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import {
  type ExcalidrawElementSkeleton,
  useWhiteboard,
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
} from "@/registry/whiteboard/ui/whiteboard-toolbar";

export interface RetroColumn {
  id: string;
  title: string;
  /** Note fill and outline: any colour Excalidraw can paint (drawing content, not UI). */
  fill: string;
  stroke: string;
  notes: readonly string[];
}

const COLUMN_WIDTH = 260;
const GAP = 40;
const NOTE = { width: 220, height: 110, step: 130, top: 80 };

const sampleColumns: readonly RetroColumn[] = [
  {
    id: "well",
    title: "Went well",
    fill: "#b2f2bb",
    stroke: "#2f9e44",
    notes: ["Release on time", "Pairing on the\nmigration", "Fewer flaky tests"],
  },
  {
    id: "improve",
    title: "To improve",
    fill: "#ffc9c9",
    stroke: "#e03131",
    notes: ["Reviews wait\ntoo long", "Unclear specs\nfor search"],
  },
  { id: "actions", title: "Actions", fill: "#a5d8ff", stroke: "#1971c2", notes: ["Review slot\nevery morning"] },
];

const columnX = (index: number) => index * (COLUMN_WIDTH + GAP);

function noteAt(column: RetroColumn, index: number, row: number, text: string): ExcalidrawElementSkeleton {
  return {
    type: "rectangle",
    x: columnX(index) + (COLUMN_WIDTH - NOTE.width) / 2,
    y: NOTE.top + row * NOTE.step,
    width: NOTE.width,
    height: NOTE.height,
    backgroundColor: column.fill,
    strokeColor: column.stroke,
    fillStyle: "solid",
    roundness: { type: 3 },
    customData: { column: column.id },
    label: { text, fontSize: 18 },
  };
}

function boardScene(columns: readonly RetroColumn[]): WhiteboardScene {
  const height = Math.max(4, ...columns.map((c) => c.notes.length + 1)) * NOTE.step + NOTE.top;
  return {
    skeleton: columns.flatMap((column, index) => [
      {
        type: "rectangle" as const,
        x: columnX(index),
        y: 0,
        width: COLUMN_WIDTH,
        height,
        strokeStyle: "dashed" as const,
        roundness: { type: 3 as const },
        locked: true,
      },
      { type: "text" as const, x: columnX(index) + 20, y: 20, text: column.title, fontSize: 24, locked: true },
      ...column.notes.map((note, row) => noteAt(column, index, row, note)),
    ]),
  };
}

function AddNoteButtons({ columns }: { columns: readonly RetroColumn[] }) {
  const { api } = useWhiteboard();
  const insert = useWhiteboardInsert();
  return columns.map((column, index) => (
    <WhiteboardToolbarButton
      key={column.id}
      tooltip={`Add to “${column.title}”`}
      className="w-auto gap-1.5 px-2"
      onClick={() => {
        if (!api) return;
        const row = api
          .getSceneElements()
          .filter((el) => el.type === "rectangle" && el.customData?.column === column.id).length;
        insert([noteAt(column, index, row, "New note")], {
          at: { x: columnX(index) + COLUMN_WIDTH / 2, y: NOTE.top + row * NOTE.step + NOTE.height / 2 },
          select: false,
        });
      }}
    >
      <Plus />
      <span
        aria-hidden
        className="size-3 rounded-full border border-line-strong"
        style={{ backgroundColor: column.fill }}
      />
      <span className="text-xs">{column.title}</span>
    </WhiteboardToolbarButton>
  ));
}

const SAMPLE_TEAM: WhiteboardPresence[] = [
  { id: "sam", name: "Sam Rivera" },
  { id: "noor", name: "Noor Ali" },
  { id: "jonas", name: "Jonas Berg" },
  { id: "ines", name: "Inès Duval", idle: true },
];

export interface RetroBoardProps extends React.ComponentProps<"section"> {
  /** Where Excalidraw's `fonts/` folder is served (see `whiteboard`); otherwise a CDN. */
  assetPath?: string;
  title?: string;
  columns?: readonly RetroColumn[];
  team?: readonly WhiteboardPresence[];
  onSceneChange?: (scene: WhiteboardScene) => void;
}

function RetroBoard({
  assetPath,
  title = "Sprint 24 retro",
  columns = sampleColumns,
  team = SAMPLE_TEAM,
  onSceneChange,
  className,
  ...props
}: RetroBoardProps) {
  const [scene] = React.useState(() => boardScene(columns));
  return (
    <section
      data-slot="retro-board"
      className={cn(
        "overflow-hidden rounded-(--card-radius) border border-line bg-card surface-card text-card-foreground shadow-(--card-shadow)",
        className,
      )}
      {...props}
    >
      <Whiteboard
        assetPath={assetPath}
        defaultScene={scene}
        onSceneChange={onSceneChange}
        nativeToolbar={false}
        name={title}
        className="flex h-[clamp(28rem,calc(100dvh-9rem),52rem)] flex-col rounded-none border-0"
      >
        <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-sm font-semibold">{title}</h2>
            <p className="text-xs text-muted-foreground">Retrospective · drag notes to regroup them</p>
          </div>
          <WhiteboardCollaborators collaborators={team} cursors={false} />
          <WhiteboardExportMenu />
        </header>
        <div className="relative flex-1">
          <WhiteboardCanvas />
          <WhiteboardOverlay position="bottom">
            <WhiteboardToolbar aria-label="Add a note">
              <span className="px-2 text-xs text-muted-foreground max-sm:hidden">Add a note</span>
              <WhiteboardToolbarSeparator />
              <AddNoteButtons columns={columns} />
            </WhiteboardToolbar>
          </WhiteboardOverlay>
        </div>
      </Whiteboard>
    </section>
  );
}

export { RetroBoard };
