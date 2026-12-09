import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import { Bold, Italic, Underline } from "@/registry/core/lib/icons";

export default function ToggleGroupDemo() {
  return (
    <ToggleGroup type="multiple" variant="outline" defaultValue={["bold"]}>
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
  );
}

export const variants = {
  "Single, spaced": () => (
    <ToggleGroup type="single" defaultValue="week" spacing={2}>
      <ToggleGroupItem value="day">Day</ToggleGroupItem>
      <ToggleGroupItem value="week">Week</ToggleGroupItem>
      <ToggleGroupItem value="month">Month</ToggleGroupItem>
    </ToggleGroup>
  ),
};

export const props = [
  { name: "type", type: '"single" | "multiple"' },
  { name: "variant", type: '"default" | "outline"', default: '"default"' },
  { name: "size", type: '"default" | "sm" | "lg"', default: '"default"' },
  { name: "spacing", type: "number", default: "0", description: "Gap between items; 0 joins them." },
];
