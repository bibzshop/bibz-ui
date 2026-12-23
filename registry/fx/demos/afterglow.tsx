import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { Afterglow, type AfterglowTone } from "@/registry/fx/ui/afterglow";

const CARD = "border border-line bg-surface-raised shadow-(--card-shadow)";

/** The light arrives when the work is done: press Deploy. */
export default function AfterglowDemo() {
  const [state, setState] = useState<"ready" | "busy" | "live">("ready");
  const [done, setDone] = useState(0);
  const deploy = () => {
    setState("busy");
    setTimeout(() => {
      setState("live");
      setDone((n) => n + 1);
    }, 1100);
  };
  return (
    <Afterglow tone="success" pulseKey={done} active={state === "live"} className={`w-full max-w-md ${CARD}`}>
      <div className="p-6">
        <p className="text-sm text-muted-foreground">Production</p>
        <h3 className="mt-1 text-4xl tabular-nums type-display">{done ? "2.42" : "2.41"}</h3>
        <div className="mt-10 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {state === "live"
              ? "Live just now, everywhere"
              : state === "busy"
                ? "Sending to 12 regions"
                : "2.42 is ready to go"}
          </p>
          <Button loading={state === "busy"} onClick={deploy}>
            {state === "live" ? "Deploy again" : "Deploy"}
          </Button>
        </div>
      </div>
    </Afterglow>
  );
}

export const layout = "center";

const TONES: readonly { tone: AfterglowTone; title: string; note: string }[] = [
  { tone: "info", title: "Syncing", note: "3 of 8 folders" },
  { tone: "success", title: "Paid", note: "Invoice 204" },
  { tone: "warning", title: "Nearly full", note: "91% of 200 GB" },
  { tone: "destructive", title: "Stopped", note: "The card was refused" },
];

export const variants = {
  "The light follows the hand": () => (
    <div className="grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
      {TONES.map(({ tone, title, note }) => (
        <Afterglow key={tone} tone={tone} className={CARD}>
          <div className="p-5">
            <p className="type-display">{title}</p>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">{note}</p>
          </div>
        </Afterglow>
      ))}
    </div>
  ),
  "On click, in a button": () => (
    <Afterglow trigger="click" tone="info" intensity={1.4} asChild>
      <Button variant="outline" size="lg">
        Send a test event
      </Button>
    </Afterglow>
  ),
};

export const props = [
  {
    name: "trigger",
    type: '"hover" | "click" | "manual"',
    default: '"hover"',
    description: "The light follows the pointer, sweeps on click, or waits for `active` and `pulseKey`.",
  },
  { name: "active", type: "boolean", default: "false", description: "Keeps the light on." },
  {
    name: "pulseKey",
    type: "string | number",
    description: "Changing this value sends the light once across the box.",
  },
  {
    name: "tone",
    type: '"primary" | "success" | "info" | "warning" | "destructive"',
    default: '"primary"',
    description: "The colour of the light.",
  },
  { name: "intensity", type: "number", default: "1", description: "Brightness, 0–2." },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Lights the single child itself instead of wrapping it.",
  },
];
