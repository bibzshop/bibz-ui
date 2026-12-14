import { Kbd, KbdShortcut } from "@/registry/base/ui/kbd";

const shortcuts: { label: string; keys: string[] }[] = [
  { label: "Open command palette", keys: ["mod", "K"] },
  { label: "Quick search", keys: ["mod", "P"] },
  { label: "New issue", keys: ["C"] },
  { label: "Toggle sidebar", keys: ["mod", "B"] },
  { label: "Save and close", keys: ["mod", "enter"] },
];

export default function KbdDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <ul className="divide-y divide-border text-sm">
        {shortcuts.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-4 py-2">
            <span className="min-w-0 truncate">{s.label}</span>
            <KbdShortcut keys={s.keys} />
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground text-pretty">
        Shown as <Kbd>⌘</Kbd> on a Mac and <Kbd>Ctrl</Kbd> everywhere else.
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
