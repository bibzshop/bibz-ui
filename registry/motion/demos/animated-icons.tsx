import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Pause, Play, Search } from "@/registry/core/lib/icons";
import {
  ANIMATED_ICON_NAMES,
  AnimatedGlyph,
  type AnimatedIconName,
  BellMotionIcon,
  CopyMotionIcon,
  DownloadMotionIcon,
  SendMotionIcon,
  SparklesMotionIcon,
  TrashMotionIcon,
} from "@/registry/motion/ui/animated-icons";

export default function AnimatedIconsDemo() {
  const [query, setQuery] = React.useState("");
  const [playAll, setPlayAll] = React.useState(false);
  const [hovered, setHovered] = React.useState<AnimatedIconName | null>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ANIMATED_ICON_NAMES;
    return ANIMATED_ICON_NAMES.filter((name) => name.includes(q));
  }, [query]);

  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-44">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Filter ${ANIMATED_ICON_NAMES.length} icons…`}
            className="pl-9"
          />
        </div>
        <Button variant={playAll ? "default" : "outline"} size="sm" onClick={() => setPlayAll((v) => !v)}>
          {playAll ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          {playAll ? "Stop all" : "Play all"}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {filtered.map((name) => (
          <button
            key={name}
            type="button"
            onMouseEnter={() => setHovered(name)}
            onMouseLeave={() => setHovered((cur) => (cur === name ? null : cur))}
            onFocus={() => setHovered(name)}
            onBlur={() => setHovered((cur) => (cur === name ? null : cur))}
            className="group flex flex-col items-center justify-center gap-2 rounded-(--card-radius) border border-line bg-surface-raised px-2 py-3 text-foreground transition-colors hover:border-line-strong hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <AnimatedGlyph
              name={name}
              trigger={playAll ? "loop" : "active"}
              active={playAll || hovered === name}
              size={22}
            />
            <span className="truncate font-mono text-[11px] text-muted-foreground">{name}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No icon matches “{query}”.</p>
      ) : null}
    </div>
  );
}

function TriggersVariant() {
  const [active, setActive] = React.useState(false);

  return (
    <div className="grid w-full max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="flex flex-col items-center gap-2 rounded-(--card-radius) border border-line bg-surface-raised p-4">
        <AnimatedGlyph name="bell" trigger="hover" size={26} className="cursor-pointer text-foreground" />
        <span className="font-mono text-xs text-muted-foreground">hover</span>
      </div>
      <div className="flex flex-col items-center gap-2 rounded-(--card-radius) border border-line bg-surface-raised p-4">
        <AnimatedGlyph name="heart" trigger="click" size={26} className="cursor-pointer text-destructive" />
        <span className="font-mono text-xs text-muted-foreground">click</span>
      </div>
      <button
        type="button"
        onClick={() => setActive((v) => !v)}
        className="flex flex-col items-center gap-2 rounded-(--card-radius) border border-line bg-surface-raised p-4 transition-colors hover:border-line-strong"
      >
        <AnimatedGlyph name="lock" trigger="active" active={active} size={26} className="text-primary" />
        <span className="font-mono text-xs text-muted-foreground">active: {active ? "on" : "off"}</span>
      </button>
      <div className="flex flex-col items-center gap-2 rounded-(--card-radius) border border-line bg-surface-raised p-4">
        <AnimatedGlyph name="sparkles" trigger="loop" size={26} className="text-warning-ink dark:text-warning" />
        <span className="font-mono text-xs text-muted-foreground">loop</span>
      </div>
    </div>
  );
}

function InButtonsVariant() {
  const [hovered, setHovered] = React.useState<string | null>(null);

  const actions = [
    { id: "notify", label: "Notify", Icon: BellMotionIcon, variant: "outline" as const },
    { id: "copy", label: "Copy link", Icon: CopyMotionIcon, variant: "outline" as const },
    { id: "send", label: "Send", Icon: SendMotionIcon, variant: "default" as const },
    { id: "enhance", label: "Enhance", Icon: SparklesMotionIcon, variant: "secondary" as const },
    { id: "export", label: "Export", Icon: DownloadMotionIcon, variant: "outline" as const },
    { id: "delete", label: "Delete", Icon: TrashMotionIcon, variant: "destructive" as const },
  ];

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      {actions.map(({ id, label, Icon, variant }) => (
        <Button
          key={id}
          variant={variant}
          size="sm"
          onMouseEnter={() => setHovered(id)}
          onMouseLeave={() => setHovered((cur) => (cur === id ? null : cur))}
        >
          <Icon trigger="active" active={hovered === id} size={16} />
          {label}
        </Button>
      ))}
    </div>
  );
}

export const variants = {
  Triggers: TriggersVariant,
  InButtons: InButtonsVariant,
};

export const props = [
  {
    name: "name",
    type: "AnimatedIconName | string",
    description: "Icon identifier on AnimatedGlyph; unknown names render the fallback or Circle.",
  },
  { name: "trigger", type: '"hover" | "click" | "active" | "loop"', default: '"hover"' },
  { name: "active", type: "boolean", default: "false", description: "Drives the animation externally." },
  { name: "size", type: "number | string", default: "20" },
  { name: "strokeWidth", type: "number", default: "2" },
  {
    name: "fallback",
    type: "ComponentType | ReactNode",
    description: "Static fallback when AnimatedGlyph receives an unknown name.",
  },
  { name: "label", type: "string", description: "Accessible name; omits aria-hidden when provided." },
  { name: "className", type: "string" },
];
