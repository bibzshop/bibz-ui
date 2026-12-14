import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import { Bold, Italic, Underline } from "@/registry/core/lib/icons";

export default function ToggleGroupDemo() {
  return (
    <div className="flex flex-col items-center gap-5">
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
      <ToggleGroup type="single" variant="outline" defaultValue="week" aria-label="Range">
        <ToggleGroupItem value="day">Day</ToggleGroupItem>
        <ToggleGroupItem value="week">Week</ToggleGroupItem>
        <ToggleGroupItem value="month">Month</ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

export const variants = {
  "Single, spaced": () => (
    <ToggleGroup type="single" defaultValue="grid" spacing={2} aria-label="Layout">
      <ToggleGroupItem value="list">List</ToggleGroupItem>
      <ToggleGroupItem value="grid">Grid</ToggleGroupItem>
      <ToggleGroupItem value="board">Board</ToggleGroupItem>
    </ToggleGroup>
  ),
};

export const props = [
  { name: "type", type: '"single" | "multiple"' },
  { name: "variant", type: '"default" | "outline"', default: '"default"' },
  { name: "size", type: '"default" | "sm" | "lg"', default: '"default"' },
  { name: "spacing", type: "number", default: "0", description: "Gap between items; 0 joins them." },
];
