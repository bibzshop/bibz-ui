import * as React from "react";

import { IconButton } from "@/registry/base/ui/icon-button";
import { Copy, Pause, Pencil, Play, Plus, Settings, SkipBack, SkipForward, Trash2 } from "@/registry/core/lib/icons";

/** One loud button between quiet ones: what an icon row should look like. */
function Transport() {
  const [playing, setPlaying] = React.useState(true);
  return (
    <div className="flex items-center gap-2">
      <IconButton label="Previous" shape="pill">
        <SkipBack />
      </IconButton>
      <IconButton
        label={playing ? "Pause" : "Play"}
        size="lg"
        shape="pill"
        variant="default"
        onClick={() => setPlaying(!playing)}
      >
        {playing ? <Pause /> : <Play />}
      </IconButton>
      <IconButton label="Next" shape="pill">
        <SkipForward />
      </IconButton>
    </div>
  );
}

export default function IconButtonDemo() {
  return (
    <div className="grid justify-items-center gap-6">
      <Transport />
      <div className="flex w-72 items-center gap-1 rounded-(--card-radius) border border-line bg-card py-2 ps-4 pe-2 shadow-(--card-shadow) surface-card">
        <span className="min-w-0 flex-1 truncate text-sm font-medium">Q4 roadmap</span>
        <IconButton label="Edit" size="sm">
          <Pencil />
        </IconButton>
        <IconButton label="Copy the link" size="sm">
          <Copy />
        </IconButton>
        <IconButton label="Delete" size="sm">
          <Trash2 />
        </IconButton>
      </div>
    </div>
  );
}

export const variants = {
  Variants: () => (
    <div className="flex flex-wrap items-center gap-2">
      {(["default", "gradient", "inverse", "soft", "secondary", "outline", "elevated", "keycap", "ghost"] as const).map(
        (variant) => (
          <IconButton key={variant} label={`Add (${variant})`} variant={variant}>
            <Plus />
          </IconButton>
        ),
      )}
    </div>
  ),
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
