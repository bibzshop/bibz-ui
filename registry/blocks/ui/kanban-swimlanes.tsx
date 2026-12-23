"use client";
/**
 * Kanban swimlanes — a sprint board with one lane per epic: column headers
 * on top, each epic folding, its progress beside its name. Stories move
 * between columns inside their epic; set `crossLanes` to let them change epic.
 * The fixtures at the top are the only data; pass yours through `stories`/`epics`.
 *
 *   <KanbanSwimlanes stories={byStatus} epics={epics} />
 */
import * as React from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Progress } from "@/registry/base/ui/progress";
import { personInitials, personTone } from "@/registry/blocks/lib/person-tone";
import { Circle, CircleCheck, CircleDot } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import {
  Kanban,
  KanbanBoard,
  KanbanCard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHeader,
  type KanbanDensity,
  KanbanLane,
  KanbanLaneHeaders,
  KanbanOverlay,
  type KanbanValue,
} from "@/registry/data/ui/kanban";

// ── Data ────────────────────────────────────────────────────────────────────

export interface Epic {
  id: string;
  title: string;
}

export interface Story {
  id: string;
  title: string;
  epic: string;
  assignee: string;
  points: number;
}

const EPICS: Epic[] = [
  { id: "checkout", title: "One-page checkout" },
  { id: "search", title: "Search v2" },
  { id: "mobile", title: "Mobile offline mode" },
];

const STORIES: KanbanValue<Story> = {
  todo: [
    { id: "s1", title: "Address autocomplete", epic: "checkout", assignee: "Mei Lin", points: 3 },
    { id: "s2", title: "Typo-tolerant matching", epic: "search", assignee: "Sam Okafor", points: 5 },
    { id: "s3", title: "Conflict resolution on sync", epic: "mobile", assignee: "Tom Becker", points: 8 },
    { id: "s4", title: "Saved payment methods", epic: "checkout", assignee: "Ana Ruiz", points: 5 },
    { id: "s9", title: "Synonyms and stop words", epic: "search", assignee: "Sam Okafor", points: 3 },
    { id: "s10", title: "Background sync scheduler", epic: "mobile", assignee: "Lea Martin", points: 5 },
  ],
  doing: [
    { id: "s5", title: "Apple Pay and Google Pay", epic: "checkout", assignee: "Ana Ruiz", points: 5 },
    { id: "s6", title: "Facets in the sidebar", epic: "search", assignee: "Lea Martin", points: 3 },
    { id: "s11", title: "Offline banner and retry", epic: "mobile", assignee: "Tom Becker", points: 2 },
  ],
  done: [
    { id: "s7", title: "Order summary panel", epic: "checkout", assignee: "Mei Lin", points: 2 },
    { id: "s8", title: "Local database schema", epic: "mobile", assignee: "Tom Becker", points: 3 },
    { id: "s12", title: "Index 1M products", epic: "search", assignee: "Sam Okafor", points: 5 },
    { id: "s13", title: "Guest checkout flow", epic: "checkout", assignee: "Mei Lin", points: 3 },
  ],
};

// ── Presentation ────────────────────────────────────────────────────────────

const COLUMNS: Record<string, { title: string; icon: React.ReactNode }> = {
  todo: { title: "To do", icon: <Circle className="text-info" /> },
  doing: { title: "In progress", icon: <CircleDot className="text-warning" /> },
  done: { title: "Done", icon: <CircleCheck className="text-success" /> },
};

function StoryTile({ story }: { story: Story }) {
  return (
    <div className="flex items-center gap-3">
      <p className="m-0 min-w-0 flex-1 leading-snug font-medium">{story.title}</p>
      <span className="flex shrink-0 items-center gap-2">
        <span className="text-xs text-muted-foreground tabular-nums" title={`${story.points} points`}>
          {story.points}
          <span aria-hidden> pt</span>
          <span className="sr-only"> points</span>
        </span>
        <Avatar size="sm" title={story.assignee}>
          <AvatarFallback className={personTone(story.assignee)}>{personInitials(story.assignee)}</AvatarFallback>
        </Avatar>
      </span>
    </div>
  );
}

export interface KanbanSwimlanesProps {
  stories?: KanbanValue<Story>;
  epics?: Epic[];
  /** Let a story be dropped into another epic. */
  crossLanes?: boolean;
  density?: KanbanDensity;
  effect?: EffectProp;
  className?: string;
}

export function KanbanSwimlanes({
  stories = STORIES,
  epics = EPICS,
  crossLanes = false,
  density = "default",
  effect = "inherit",
  className,
}: KanbanSwimlanesProps) {
  const [value, setValue] = React.useState(stories);
  const [folded, setFolded] = React.useState<Set<string>>(new Set());
  const columns = Object.keys(value);
  const title = (c: string) => COLUMNS[c]?.title ?? c;
  const progress = (epic: string) => {
    const all = Object.values(value)
      .flat()
      .filter((s) => s.epic === epic);
    const done = (value.done ?? []).filter((s) => s.epic === epic);
    return (
      <span className="flex items-center gap-2.5">
        <Progress
          size="sm"
          tone={all.length > 0 && done.length === all.length ? "success" : "default"}
          value={all.length ? (done.length / all.length) * 100 : 0}
          aria-label="Stories done"
          className="w-20"
        />
        {done.length} of {all.length}
      </span>
    );
  };
  return (
    <Kanban
      value={value}
      onValueChange={setValue}
      lanes={epics.map((e) => e.id)}
      getLane={(s) => s.epic}
      setLane={crossLanes ? (s, epic) => ({ ...s, epic }) : undefined}
      density={density}
      effect={effect}
      getItemLabel={(s) => s.title}
      getColumnLabel={title}
    >
      <KanbanBoard data-slot="kanban-swimlanes" label="Sprint by epic" className={cn("gap-4", className)}>
        <KanbanLaneHeaders>
          {columns.map((c) => (
            <KanbanColumnHeader
              key={c}
              column={c}
              title={title(c)}
              icon={COLUMNS[c]?.icon}
              className="rounded-(--card-radius) border border-line bg-surface-sunken/60 surface-sunken"
            />
          ))}
        </KanbanLaneHeaders>
        {epics.map((epic) => (
          <KanbanLane
            key={epic.id}
            id={epic.id}
            // Stacked on a phone, the cells take the whole width.
            className="min-w-0"
            title={epic.title}
            meta={progress(epic.id)}
            collapsed={folded.has(epic.id)}
            onCollapsedChange={(fold) =>
              setFolded((s) => {
                const next = new Set(s);
                if (fold) next.add(epic.id);
                else next.delete(epic.id);
                return next;
              })
            }
          >
            {columns.map((c) => (
              <KanbanColumn key={c} id={c} label={title(c)} className="w-full">
                <KanbanColumnContent empty="—">
                  {(value[c] ?? [])
                    .filter((s) => s.epic === epic.id)
                    .map((story) => (
                      <KanbanCard key={story.id} id={story.id}>
                        <StoryTile story={story} />
                      </KanbanCard>
                    ))}
                </KanbanColumnContent>
              </KanbanColumn>
            ))}
          </KanbanLane>
        ))}
      </KanbanBoard>
      <KanbanOverlay<Story>>
        {(story) => (
          <div className="rounded-(--card-radius) border border-line bg-card surface-card p-3 text-sm text-card-foreground">
            <StoryTile story={story} />
          </div>
        )}
      </KanbanOverlay>
    </Kanban>
  );
}
