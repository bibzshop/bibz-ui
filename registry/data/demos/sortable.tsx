import * as React from "react";
import { Sortable, SortableHandle, SortableItem, SortableList, SortableOverlay } from "@/registry/data/ui/sortable";

export const layout = "center";

const STEPS = [
  { id: "brief", name: "Write the brief", owner: "Product" },
  { id: "design", name: "Design review", owner: "Design" },
  { id: "build", name: "Build the feature", owner: "Engineering" },
  { id: "qa", name: "QA pass", owner: "Quality" },
  { id: "ship", name: "Ship and announce", owner: "Marketing" },
];

export default function SortableDemo() {
  const [steps, setSteps] = React.useState(STEPS);
  return (
    <Sortable value={steps} onValueChange={setSteps} getItemLabel={(s) => s.name}>
      <SortableList className="w-[min(28rem,calc(100vw-2rem))]">
        {steps.map((step, index) => (
          <SortableItem
            key={step.id}
            id={step.id}
            index={index}
            className="flex items-center gap-3 rounded-(--card-radius) bg-surface-raised surface-raised shadow-[0_0_0_1px_var(--color-line)] px-3 py-2.5 text-sm data-dragging:opacity-40"
          >
            <SortableHandle />
            <span className="font-mono text-xs text-muted-foreground tabular-nums">{index + 1}</span>
            <span className="min-w-0 flex-1 truncate font-medium">{step.name}</span>
            <span className="text-xs text-muted-foreground">{step.owner}</span>
          </SortableItem>
        ))}
      </SortableList>
      <SortableOverlay>
        {(id) => (
          <div className="w-72 max-w-[calc(100vw-2rem)] rounded-(--card-radius) bg-surface-raised surface-raised px-3 py-2 text-sm font-medium shadow-[0_0_0_1px_var(--color-line)] shadow-overlay">
            {steps.find((s) => s.id === id)?.name}
          </div>
        )}
      </SortableOverlay>
    </Sortable>
  );
}

const COLOURS = ["Coral", "Amber", "Lime", "Teal", "Sky", "Indigo", "Violet", "Rose"].map((name) => ({
  id: name.toLowerCase(),
  name,
}));

function Grid() {
  const [tiles, setTiles] = React.useState(COLOURS);
  return (
    <Sortable value={tiles} onValueChange={setTiles} getItemLabel={(t) => t.name}>
      <SortableList orientation="grid">
        {tiles.map((tile, index) => (
          <SortableItem
            key={tile.id}
            id={tile.id}
            index={index}
            className="grid aspect-square cursor-grab place-items-center rounded-(--card-radius) border border-line bg-surface-sunken text-sm font-medium data-dragging:opacity-40"
          >
            {tile.name}
          </SortableItem>
        ))}
      </SortableList>
    </Sortable>
  );
}

export const variants = { Grid };

export const props = [
  { name: "Sortable.value", type: "T[]", description: "Items with an id." },
  { name: "Sortable.onValueChange", type: "(value: T[]) => void", description: "The new order, on drop." },
  { name: "Sortable.getItemLabel", type: "(item: T) => string", description: "Read aloud while dragging." },
  { name: "SortableList.orientation", type: '"vertical" | "horizontal" | "grid"', default: '"vertical"' },
  { name: "SortableItem.id / index", type: "string | number / number" },
  { name: "SortableItem.group / type / accept", type: "id / string", description: "Several lists, kinds of items." },
  { name: "SortableItem.asChild", type: "boolean", description: "Render the child element." },
  { name: "SortableHandle", type: "button", description: "Drag by this grip only." },
  { name: "SortableOverlay.children", type: "(id) => ReactNode", description: "Follows the pointer." },
];
