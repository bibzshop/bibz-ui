import * as React from "react";

import { KeyChord } from "@/registry/base/ui/kbd";
import { ShortcutRecorder } from "@/registry/base/ui/shortcut-recorder";

const TAKEN: Record<string, string> = {
  "Mod+KeyK": "Open the command palette",
  "Mod+KeyS": "Save",
  "Mod+Shift+KeyP": "Print",
};

export default function ShortcutRecorderDemo() {
  const [chord, setChord] = React.useState("Mod+Shift+KeyF");
  const clash = TAKEN[chord];
  return (
    <div className="grid w-80 gap-2">
      <span className="text-sm font-medium" id="search-shortcut">
        Search everywhere
      </span>
      <ShortcutRecorder
        aria-labelledby="search-shortcut"
        value={chord}
        onValueChange={setChord}
        defaultChord="Mod+Shift+KeyF"
        requireModifier
        conflict={
          clash ? (
            <>
              <KeyChord chord={chord} /> is already used by “{clash}”.
            </>
          ) : null
        }
      />
      <code data-testid="shortcut-value" className="text-xs text-muted-foreground">
        {chord || "(none)"}
      </code>
    </div>
  );
}

export const variants = {
  "Two-step chord": () => <ShortcutRecorder steps={2} defaultValue="Mod+KeyK Mod+KeyS" />,
  Empty: () => <ShortcutRecorder />,
  "Key chord display": () => (
    <div className="grid gap-2 text-sm">
      <span>
        Mac: <KeyChord platform="mac" chord="Ctrl+Alt+Shift+Mod+KeyZ" />
      </span>
      <span>
        Other: <KeyChord platform="other" chord="Mod+Shift+Comma" />
      </span>
      <span>
        Two steps: <KeyChord platform="mac" chord="Mod+KeyK Mod+ArrowUp" />
      </span>
    </div>
  ),
  Disabled: () => <ShortcutRecorder defaultValue="F5" disabled />,
};

export const props = [
  {
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  { name: "value / defaultValue / onValueChange", type: "string", description: '"Mod+Shift+KeyK"; "" is none.' },
  { name: "defaultChord", type: "string", description: "Shows a reset button when the value differs." },
  { name: "steps", type: "1 | 2", default: "1", description: "A second key within stepTimeout joins the chord." },
  { name: "requireModifier", type: "boolean", default: "false", description: "Ctrl or ⌘ required, except F1–F12." },
  { name: "validate", type: "(chord) => string | undefined", description: "Return a message to refuse." },
  { name: "conflict", type: "ReactNode", description: "Message slot under the field." },
  { name: "recording / onRecordingChange", type: "boolean / (recording) => void" },
  { name: "platform", type: '"mac" | "other"', description: "Detected by default." },
  { name: "labels", type: "Partial<ShortcutRecorderLabels>" },
];
