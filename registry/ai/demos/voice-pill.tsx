import { useEffect, useState } from "react";

import { VoicePill, type VoicePillState } from "@/registry/ai/ui/voice-pill";
import { Button } from "@/registry/base/ui/button";

const SAMPLE_PHRASES = [
  "Summarize the PR…",
  "Summarize the PR diff and highlight…",
  "Summarize the PR diff and highlight any breaking API changes.",
];

const STATIC_LEVELS = [0.22, 0.45, 0.72, 0.94, 0.62, 0.85, 0.98, 0.76, 0.54, 0.82, 0.66, 0.41, 0.28, 0.18];

export default function VoicePillDemo() {
  const [state, setState] = useState<VoicePillState>("listening");
  const [step, setStep] = useState(0);
  const [lastResult, setLastResult] = useState<string | null>(null);

  useEffect(() => {
    if (state !== "listening") return;
    setStep(0);
    const id = window.setInterval(() => {
      setStep((s) => Math.min(SAMPLE_PHRASES.length - 1, s + 1));
    }, 1500);
    return () => window.clearInterval(id);
  }, [state]);

  useEffect(() => {
    if (state !== "processing") return;
    const id = window.setTimeout(() => {
      setLastResult(SAMPLE_PHRASES[SAMPLE_PHRASES.length - 1] ?? "");
      setState("done");
    }, 1100);
    return () => window.clearTimeout(id);
  }, [state]);

  useEffect(() => {
    if (state !== "done") return;
    const id = window.setTimeout(() => setState("idle"), 1500);
    return () => window.clearTimeout(id);
  }, [state]);

  return (
    <div className="flex flex-col items-center gap-4">
      <VoicePill
        state={state}
        mode="simulated"
        variant="floating"
        idleLabel="Speak"
        transcript={
          state === "listening" ? SAMPLE_PHRASES[step] : state === "done" ? (lastResult ?? undefined) : undefined
        }
        onStart={() => setState("listening")}
        onCancel={() => setState("idle")}
        onStop={() => setState("processing")}
      />

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {(["idle", "listening", "processing", "done"] as const).map((next) => (
          <Button
            key={next}
            type="button"
            size="xs"
            variant={state === next ? "secondary" : "ghost"}
            onClick={() => setState(next)}
          >
            {next}
          </Button>
        ))}
      </div>
    </div>
  );
}

export const variants = {
  Listening: () => (
    <VoicePill
      state="listening"
      levels={STATIC_LEVELS}
      elapsedMs={14_000}
      transcript="Check latency spikes on payments-api…"
    />
  ),
  Processing: () => <VoicePill state="processing" />,
  Done: () => <VoicePill state="done" transcript="Opened incident report #412." />,
  Compact: () => <VoicePill defaultState="idle" mode="simulated" size="sm" />,
};

export const props = [
  {
    name: "state / defaultState / onStateChange",
    type: '"idle" | "listening" | "processing" | "done"',
    default: '"idle"',
    description: "Controlled or uncontrolled lifecycle state of the capsule.",
  },
  {
    name: "mode",
    type: '"live" | "simulated"',
    default: '"live"',
    description: "Use live Web Audio + MediaRecorder capture or deterministic synthetic levels.",
  },
  {
    name: "levels",
    type: "readonly number[]",
    description: "Normalized bar heights (0..1) for deterministic testing or an external audio analyser.",
  },
  { name: "barCount", type: "number", default: "14", description: "Number of equalizer bars inside the pill." },
  { name: "elapsedMs", type: "number", description: "Controlled elapsed recording duration in milliseconds." },
  {
    name: "transcript",
    type: "string",
    description: "Live partial or final transcript shown in a chip above the pill.",
  },
  { name: "variant", type: '"inline" | "floating"', default: '"inline"' },
  { name: "size", type: '"sm" | "md"', default: '"md"' },
  {
    name: "onAudioRecorded",
    type: "(blob: Blob, durationMs: number) => Promise<string | void> | string | void",
    description: "Called in live mode with the recorded audio clip; a returned string forwards to onTranscript.",
  },
];
