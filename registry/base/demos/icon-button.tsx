import { IconButton } from "@/registry/base/ui/icon-button";
import { Copy, Pencil, Settings, Trash2 } from "@/registry/core/lib/icons";

export default function IconButtonDemo() {
  return (
    <div className="flex items-center gap-2">
      <IconButton label="Edit">
        <Pencil />
      </IconButton>
      <IconButton label="Copy" variant="outline">
        <Copy />
      </IconButton>
      <IconButton label="Delete" variant="destructive">
        <Trash2 />
      </IconButton>
    </div>
  );
}

export const variants = {
  Sizes: () => (
    <div className="flex items-center gap-2">
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <IconButton key={size} label={`Settings (${size})`} size={size} variant="outline">
          <Settings />
        </IconButton>
      ))}
    </div>
  ),
};

export const props = [
  { name: "label", type: "string", description: "Required: the aria-label and tooltip." },
  { name: "variant", type: "Button variant", default: '"ghost"' },
  { name: "size", type: '"xs" | "sm" | "md" | "lg"', default: '"md"' },
];
