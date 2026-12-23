import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Monitor,
  Moon,
  Sun,
  Underline,
} from "@/registry/core/lib/icons";

export default function ToggleGroupDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ToggleGroup type="multiple" variant="outline" defaultValue={["bold"]} aria-label="Text style">
        <ToggleGroupItem value="bold" aria-label="Bold">
          <Bold />
        </ToggleGroupItem>
        <ToggleGroupItem value="italic" aria-label="Italic">
          <Italic />
        </ToggleGroupItem>
        <ToggleGroupItem value="underline" aria-label="Underline">
          <Underline />
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup type="single" variant="outline" defaultValue="left" aria-label="Alignment">
        <ToggleGroupItem value="left" aria-label="Left">
          <AlignLeft />
        </ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Centre">
          <AlignCenter />
        </ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Right">
          <AlignRight />
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

export const variants = {
  "One choice": () => (
    <ToggleGroup type="single" defaultValue="system" aria-label="Theme">
      <ToggleGroupItem value="light">
        <Sun /> Light
      </ToggleGroupItem>
      <ToggleGroupItem value="dark">
        <Moon /> Dark
      </ToggleGroupItem>
      <ToggleGroupItem value="system">
        <Monitor /> System
      </ToggleGroupItem>
    </ToggleGroup>
  ),
  Spaced: () => (
    <ToggleGroup type="single" defaultValue="grid" spacing={1} aria-label="Layout">
      <ToggleGroupItem value="list">List</ToggleGroupItem>
      <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
      <ToggleGroupItem value="board">Board</ToggleGroupItem>
    </ToggleGroup>
  ),
  Sizes: () => (
    <div className="flex flex-col items-start gap-3">
      {(["sm", "default", "lg"] as const).map((size) => (
        <ToggleGroup
          key={size}
          type="single"
          variant="outline"
          size={size}
          defaultValue="week"
          aria-label={`Range, ${size}`}
        >
          <ToggleGroupItem value="day">Day</ToggleGroupItem>
          <ToggleGroupItem value="week">Week</ToggleGroupItem>
          <ToggleGroupItem value="month">Month</ToggleGroupItem>
        </ToggleGroup>
      ))}
    </div>
  ),
};

export const props = [
  { name: "type", type: '"single" | "multiple"' },
  { name: "variant", type: '"default" | "outline"', default: '"default"' },
  { name: "size", type: '"default" | "sm" | "lg"', default: '"default"' },
  {
    name: "spacing",
    type: "number",
    default: "0",
    description: "Gap between items; 0 joins them: one choice then sits in a tray.",
  },
];
