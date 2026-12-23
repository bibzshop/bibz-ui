import * as React from "react";

import { KeyChord } from "@/registry/base/ui/kbd";
import { ShortcutRecorder } from "@/registry/base/ui/shortcut-recorder";

const ACTIONS = [
  { id: "search", label: "Search everywhere", hint: "From any page", chord: "Mod+Shift+KeyF" },
  { id: "palette", label: "Command palette", hint: "Every action, by name", chord: "Mod+KeyK" },
  { id: "issue", label: "New issue", hint: "In the current project", chord: "Mod+KeyI" },
  { id: "sidebar", label: "Toggle the sidebar", hint: "Not set yet", chord: "" },
] as const;

const DEFAULTS: Record<string, string> = Object.fromEntries(ACTIONS.map((action) => [action.id, action.chord]));

export default function ShortcutRecorderDemo() {
  // One of them already clashes, so the message shows.
  const [chords, setChords] = React.useState<Record<string, string>>({ ...DEFAULTS, issue: "Mod+KeyK" });
  return (
    <ul className="w-full max-w-lg divide-y divide-line rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow) surface-card">
      {ACTIONS.map((action) => {
        const chord = chords[action.id] ?? "";
        const clash = ACTIONS.find((other) => other.id !== action.id && chord !== "" && chords[other.id] === chord);
        return (
          <li key={action.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-4 py-3">
            <div className="grid min-h-8 content-center">
              <span className="text-sm font-medium" id={`shortcut-${action.id}`}>
                {action.label}
              </span>
              <span className="text-xs text-muted-foreground">{action.hint}</span>
            </div>
            <ShortcutRecorder
              size="sm"
              className="justify-items-end"
              aria-labelledby={`shortcut-${action.id}`}
              value={chord}
              onValueChange={(next) => setChords((all) => ({ ...all, [action.id]: next }))}
              defaultChord={action.chord}
              requireModifier
              // The first of the two keeps it: only the later one is told.
              conflict={
                clash && ACTIONS.indexOf(clash) < ACTIONS.indexOf(action) ? (
                  <>
                    <KeyChord chord={chord} /> already opens “{clash.label}”.
                  </>
                ) : null
              }
            />
          </li>
        );
      })}
    </ul>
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
