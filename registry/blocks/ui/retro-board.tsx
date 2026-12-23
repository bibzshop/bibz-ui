"use client";

/**
 * Retro board — a sprint retrospective on a whiteboard: three columns (went
 * well, to improve, actions) of sticky notes, one "add a note" button per
 * column that stacks the note under the others, the team and an export. On a
 * phone the columns become full-width bands, notes two across. On the
 * `whiteboard` family (Excalidraw).
 * Props: `title`, `columns` (id, title, note colours, notes), `team`, `onSceneChange`.
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";

import { Download, Plus } from "@/registry/core/lib/icons";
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

/** The first scene is drawn once, for the screen it opens on. */
const opensOnPhone = () => typeof window !== "undefined" && window.innerWidth < 768;

/** Where a column and its notes sit: side by side, or stacked in bands on a phone. */
interface RetroGeometry {
  width: number;
  height: number;
  note: { width: number; height: number };
  origin: (column: number) => { x: number; y: number };
  slot: (row: number) => { x: number; y: number };
}

function retroGeometry(columns: readonly RetroColumn[], bands: boolean): RetroGeometry {
  const most = Math.max(...columns.map((c) => c.notes.length + 1));
  if (bands) {
    const note = { width: 180, height: 80 };
    const height = 64 + Math.ceil(most / 2) * (note.height + 12) + 4;
    return {
      width: 404,
      height,
      note,
      origin: (column) => ({ x: 0, y: column * (height + 20) }),
      slot: (row) => ({ x: 16 + (row % 2) * (note.width + 12), y: 60 + Math.floor(row / 2) * (note.height + 12) }),
    };
  }
  const note = { width: 220, height: 110 };
  return {
    width: 260,
    height: Math.max(4, most) * 130 + 80,
    note,
    origin: (column) => ({ x: column * 300, y: 0 }),
    slot: (row) => ({ x: 20, y: 80 + row * 130 }),
  };
}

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

function noteAt(
  geometry: RetroGeometry,
  column: RetroColumn,
  index: number,
  row: number,
  text: string,
): ExcalidrawElementSkeleton {
  const origin = geometry.origin(index);
  const slot = geometry.slot(row);
  return {
    type: "rectangle",
    x: origin.x + slot.x,
    y: origin.y + slot.y,
    ...geometry.note,
    backgroundColor: column.fill,
    strokeColor: column.stroke,
    fillStyle: "solid",
    roundness: { type: 3 },
    customData: { column: column.id },
    // Dark text on every colour: the note's own outline colour is too faint to read.
    label: { text, fontSize: 18, strokeColor: "#1e1e1e" },
  };
}

function boardScene(columns: readonly RetroColumn[], geometry: RetroGeometry): WhiteboardScene {
  return {
    skeleton: columns.flatMap((column, index) => {
      const { x, y } = geometry.origin(index);
      return [
        {
          type: "rectangle" as const,
          x,
          y,
          width: geometry.width,
          height: geometry.height,
          strokeStyle: "dashed" as const,
          roundness: { type: 3 as const },
          locked: true,
        },
        { type: "text" as const, x: x + 20, y: y + 18, text: column.title, fontSize: 24, locked: true },
        ...column.notes.map((note, row) => noteAt(geometry, column, index, row, note)),
      ];
    }),
  };
}

function AddNoteButtons({ columns, geometry }: { columns: readonly RetroColumn[]; geometry: RetroGeometry }) {
  const { api } = useWhiteboard();
  const insert = useWhiteboardInsert();
  return columns.map((column, index) => (
    <WhiteboardToolbarButton
      key={column.id}
      tooltip={`Add to “${column.title}”`}
      className="w-auto gap-1.5 px-2 max-sm:gap-1 max-sm:px-1.5"
      onClick={() => {
        if (!api) return;
        const row = api
          .getSceneElements()
          .filter((el) => el.type === "rectangle" && el.customData?.column === column.id).length;
        const origin = geometry.origin(index);
        const slot = geometry.slot(row);
        insert([noteAt(geometry, column, index, row, "New note")], {
          at: { x: origin.x + slot.x + geometry.note.width / 2, y: origin.y + slot.y + geometry.note.height / 2 },
          select: false,
        });
      }}
    >
      <Plus className="max-sm:hidden" />
      <span
        aria-hidden
        className="size-3 shrink-0 rounded-pill border border-line-strong"
        style={{ backgroundColor: column.fill }}
      />
      <span className="whitespace-nowrap text-xs">{column.title}</span>
    </WhiteboardToolbarButton>
  ));
}

const SAMPLE_TEAM: WhiteboardPresence[] = [
  { id: "sam", name: "Sam Rivera" },
  { id: "noor", name: "Noor Ali" },
  { id: "jonas", name: "Jonas Berg" },
  { id: "ines", name: "Inès Duval" },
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
  const [geometry] = React.useState(() => retroGeometry(columns, opensOnPhone()));
  const [scene] = React.useState(() => boardScene(columns, geometry));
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
        className="flex h-[clamp(28rem,calc(100dvh-9rem),52rem)] flex-col rounded-none border-0 max-sm:h-[36rem] [&_.App-bottom-bar]:hidden [&_.default-sidebar-trigger]:hidden"
      >
        <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <h2 className="type-display truncate text-base">{title}</h2>
            <p className="text-xs text-muted-foreground max-sm:hidden">Retrospective · drag notes to regroup them</p>
          </div>
          <WhiteboardCollaborators collaborators={team} cursors={false} />
          <WhiteboardExportMenu>
            <Button variant="outline" size="sm" className="max-sm:w-8 max-sm:px-0">
              <Download />
              <span className="max-sm:sr-only">Export</span>
            </Button>
          </WhiteboardExportMenu>
        </header>
        <div className="relative flex-1">
          <WhiteboardCanvas />
          <WhiteboardOverlay position="bottom">
            <WhiteboardToolbar aria-label="Add a note">
              <span className="px-2 text-xs text-muted-foreground max-sm:hidden">Add a note</span>
              <WhiteboardToolbarSeparator className="max-sm:hidden" />
              <AddNoteButtons columns={columns} geometry={geometry} />
            </WhiteboardToolbar>
          </WhiteboardOverlay>
        </div>
      </Whiteboard>
    </section>
  );
}

export { RetroBoard };
