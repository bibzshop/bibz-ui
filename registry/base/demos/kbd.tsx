import { Kbd, KbdGroup, KbdShortcut } from "@/registry/base/ui/kbd";

export default function KbdDemo() {
  return (
    <div className="flex flex-col items-center gap-4">
      <KbdGroup>
        <Kbd>⌘</Kbd>
        <Kbd>⇧</Kbd>
        <Kbd>⌥</Kbd>
        <Kbd>⌃</Kbd>
      </KbdGroup>
      <p className="text-sm text-muted-foreground">
        Open the palette with <KbdShortcut keys={["mod", "K"]} />
      </p>
    </div>
  );
}

export const variants = {
  Platforms: () => (
    <div className="flex flex-col gap-2 text-sm">
      <span>
        Mac: <KbdShortcut platform="mac" keys={["mod", "shift", "enter"]} />
      </span>
      <span>
        Other: <KbdShortcut platform="other" keys={["mod", "shift", "enter"]} />
      </span>
      <span>
        Arrows: <KbdShortcut keys={["alt", "up"]} platform="other" />
      </span>
    </div>
  ),
};

export const props = [
  { name: "keys", type: "string[]", description: 'KbdShortcut: e.g. ["mod", "K"]; mod is ⌘ on a Mac, Ctrl elsewhere.' },
  { name: "platform", type: '"mac" | "other"', description: "KbdShortcut: detected by default." },
  {
    name: "labels",
    type: "Partial<Record<NamedKey, string>>",
    description: "KbdShortcut: names of named keys off a Mac.",
  },
];
