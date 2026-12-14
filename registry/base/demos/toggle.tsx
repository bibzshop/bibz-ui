import { Toggle } from "@/registry/base/ui/toggle";
import { Bold, Italic, Underline } from "@/registry/core/lib/icons";

export default function ToggleDemo() {
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex items-center gap-2">
        <Toggle aria-label="Bold" defaultPressed>
          <Bold />
        </Toggle>
        <Toggle aria-label="Italic">
          <Italic />
        </Toggle>
        <Toggle aria-label="Underline" disabled>
          <Underline />
        </Toggle>
      </div>
      <div className="flex items-center gap-2">
        <Toggle aria-label="Bold" variant="outline" defaultPressed>
          <Bold />
        </Toggle>
        <Toggle aria-label="Italic" variant="outline">
          <Italic />
        </Toggle>
        <Toggle aria-label="Underline" variant="outline" size="sm">
          <Underline /> Underline
        </Toggle>
      </div>
    </div>
  );
}

export const props = [
  { name: "variant", type: '"default" | "outline"', default: '"default"' },
  { name: "size", type: '"default" | "sm" | "lg"', default: '"default"' },
  { name: "pressed / onPressedChange", type: "boolean / (pressed: boolean) => void" },
];
