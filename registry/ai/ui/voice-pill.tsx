"use client";

/**
 * Voice pill — a compact microphone trigger that morphs into an inline or floating
 * recording capsule with live equalizer bars, an elapsed timer, an optional partial
 * transcript chip, and cancel / send controls. Works with live Web Audio + MediaRecorder
 * or in deterministic controlled / simulated mode (`state`, `levels`, `elapsedMs`).
 * Props: `state`, `defaultState`, `onStateChange`, `mode`, `levels`, `barCount`,
 * `elapsedMs`, `transcript`, `variant`, `size`, `onAudioRecorded`, `onTranscript`,
 * `onStart`, `onStop`, `onCancel`, `onError`, `labels`, `effect` (the capsule's material; under `dot` and
 * `dither` the bars become a trame).
 */
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { Spinner } from "@/registry/base/ui/spinner";
import { ArrowUpIcon, CheckIcon, MicIcon, XIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export type VoicePillState = "idle" | "listening" | "processing" | "done";
export type VoicePillMode = "live" | "simulated";

export interface VoicePillLabels {
  readonly start: string;
  readonly stop: string;
  readonly cancel: string;
  readonly listening: string;
  readonly processing: string;
  readonly done: string;
  readonly region: string;
}

const defaultLabels: VoicePillLabels = {
  start: "Start voice recording",
  stop: "Stop and send recording",
  cancel: "Cancel recording",
  listening: "Listening",
  processing: "Transcribing…",
  done: "Transcribed",
  region: "Voice input",
};

/** Formats milliseconds as `MM:SS` (`00:14`). */
export function formatVoiceDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function normalizeLevels(input: readonly number[], count: number): number[] {
  if (count <= 0) return [];
  if (input.length === 0) return Array.from({ length: count }, () => 0.16);
  return Array.from({ length: count }, (_, i) => {
    const mapped = input[Math.floor((i * input.length) / count)] ?? 0.16;
    const clamped = Number.isFinite(mapped) ? Math.min(1, Math.max(0, mapped)) : 0.16;
    return 0.14 + clamped * 0.86;
  });
}

function syntheticLevels(count: number, phase: number): number[] {
  return Array.from({ length: count }, (_, i) => {
    const center = (count - 1) / 2;
    const distance = Math.abs(i - center) / Math.max(1, center);
    const envelope = 1 - distance * 0.55;
    const wave = 0.5 + 0.32 * Math.sin(phase * 1.9 + i * 0.65) + 0.18 * Math.cos(phase * 3.1 - i * 1.05);
    return Math.min(1, Math.max(0.14, wave * envelope));
  });
}

export interface VoicePillEqualizerProps extends React.ComponentProps<"div"> {
  /** Normalized bar heights in `0..1`. */
  levels: readonly number[];
  /** Active recording animation flag. */
  active?: boolean;
  size?: "sm" | "md";
  /** `dot` and `dither` draw the bars as a trame; the page's effect by default. */
  effect?: EffectProp;
}

function VoicePillEqualizer({
  levels,
  active = true,
  size = "md",
  effect,
  className,
  ...props
}: VoicePillEqualizerProps) {
  const fx = useActiveEffect(effect);
  const trame = fx === "dot" ? "trame-dot" : fx === "dither" ? "dither-mask-50" : "";
  const maxHeight = size === "sm" ? 16 : 20;
  return (
    <div
      aria-hidden
      data-slot="voice-pill-equalizer"
      data-active={active || undefined}
      className={cn("flex items-center gap-0.5", size === "sm" ? "h-4" : "h-5", className)}
      {...props}
    >
      {levels.map((level, index) => {
        const clamped = Math.min(1, Math.max(0.14, level));
        const px = Math.max(3, Math.round(clamped * maxHeight));
        return (
          <span
            key={index}
            data-slot="voice-pill-bar"
            className={cn(
              "w-0.5 rounded-full transition-[height,opacity] duration-instant ease-standard motion-reduced:transition-none",
              active ? "bg-foreground" : "bg-line-strong",
              // A trame needs a few pixels of width to read.
              trame && cn(trame, "w-1 rounded-none", active && "bg-foreground"),
            )}
            style={{ height: `${px}px` }}
          />
        );
      })}
    </div>
  );
}

export interface VoicePillProps extends Omit<React.ComponentProps<"div">, "onError"> {
  /** Controlled state. Omit for uncontrolled usage. */
  state?: VoicePillState;
  defaultState?: VoicePillState;
  onStateChange?: (state: VoicePillState) => void;
  /** `"live"` uses Web Audio + MediaRecorder when available; `"simulated"` runs synthetic levels. */
  mode?: VoicePillMode;
  /** Controlled audio levels (`0..1`) for deterministic rendering or an external audio analyser. */
  levels?: readonly number[];
  /** Number of equalizer bars in the listening capsule. */
  barCount?: number;
  /** Controlled elapsed duration in milliseconds. */
  elapsedMs?: number;
  /** Optional partial or final transcript rendered in a chip above the capsule. */
  transcript?: string;
  /** Optional idle trigger label next to the microphone icon. */
  idleLabel?: string;
  /** Visual surface treatment. */
  variant?: "inline" | "floating";
  size?: "sm" | "md";
  disabled?: boolean;
  /** How long uncontrolled `"done"` stays visible before returning to `"idle"` (ms). */
  doneDurationMs?: number;
  /** Custom icon inside the stop/send button. */
  submitIcon?: React.ReactNode;
  /** Called in live mode when recording finishes with the captured audio blob. */
  // biome-ignore lint/suspicious/noConfusingVoidType: an async handler that returns nothing must fit.
  onAudioRecorded?: (blob: Blob, durationMs: number) => Promise<string | void> | string | void;
  /** Called when a final transcript is produced by `onAudioRecorded`. */
  onTranscript?: (text: string) => void;
  onStart?: () => void;
  onStop?: (durationMs: number) => void;
  onCancel?: () => void;
  onError?: (error: Error) => void;
  labels?: Partial<VoicePillLabels>;
  /** The capsule's material; defaults to the page's effect (`dot` and `dither` also draw the bars). */
  effect?: EffectProp;
}

function VoicePill({
  state: stateProp,
  defaultState = "idle",
  onStateChange,
  mode = "live",
  levels: levelsProp,
  barCount = 14,
  elapsedMs: elapsedMsProp,
  transcript,
  idleLabel,
  variant = "inline",
  size = "md",
  disabled = false,
  doneDurationMs = 1400,
  submitIcon,
  onAudioRecorded,
  onTranscript,
  onStart,
  onStop,
  onCancel,
  onError,
  labels: labelsProp,
  effect,
  className,
  ...props
}: VoicePillProps) {
  const m = useMotionPreset();
  const fx = useActiveEffect(effect);
  const labels = useMemo(() => ({ ...defaultLabels, ...labelsProp }), [labelsProp]);

  const [innerState, setInnerState] = useState<VoicePillState>(defaultState);
  const currentState = stateProp ?? innerState;
  const isControlled = stateProp !== undefined;

  const setState = useCallback(
    (next: VoicePillState) => {
      if (!isControlled) setInnerState(next);
      onStateChange?.(next);
    },
    [isControlled, onStateChange],
  );

  const [innerElapsedMs, setInnerElapsedMs] = useState(0);
  const [liveLevels, setLiveLevels] = useState<number[]>(() => syntheticLevels(barCount, 0));
  const [hasLiveAnalyser, setHasLiveAnalyser] = useState(false);

  const elapsedMs = elapsedMsProp ?? innerElapsedMs;

  // Live Web Audio / MediaRecorder refs
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const wantedRef = useRef(false);
  const acquiringRef = useRef(false);
  const cancelledRef = useRef(false);
  const startedAtRef = useRef<number>(0);
  const doneTimerRef = useRef<number | null>(null);

  const onAudioRecordedRef = useRef(onAudioRecorded);
  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);
  onAudioRecordedRef.current = onAudioRecorded;
  onTranscriptRef.current = onTranscript;
  onErrorRef.current = onError;

  const teardownAudio = useCallback(() => {
    wantedRef.current = false;
    if (rafRef.current !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    analyserRef.current = null;
    setHasLiveAnalyser(false);
    if (audioContextRef.current) {
      const ctx = audioContextRef.current;
      audioContextRef.current = null;
      void ctx.close().catch(() => {});
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
      cancelledRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore stop errors during teardown
        }
      }
      mediaRecorderRef.current = null;
      teardownAudio();
    };
  }, [teardownAudio]);

  // Internal elapsed timer while listening (uncontrolled elapsedMs)
  useEffect(() => {
    if (elapsedMsProp !== undefined) return;
    if (currentState !== "listening") return;
    const start = Date.now();
    startedAtRef.current = start;
    setInnerElapsedMs(0);
    const id = window.setInterval(() => {
      setInnerElapsedMs(Date.now() - start);
    }, 250);
    return () => window.clearInterval(id);
  }, [currentState, elapsedMsProp]);

  // Synthetic equalizer animation when listening without controlled levels or live analyser
  useEffect(() => {
    if (levelsProp !== undefined || hasLiveAnalyser) return;
    if (currentState !== "listening") return;
    if (m.reduced) {
      setLiveLevels(syntheticLevels(barCount, 0.8));
      return;
    }
    let phase = 0.4;
    setLiveLevels(syntheticLevels(barCount, phase));
    const id = window.setInterval(() => {
      phase += 0.35;
      setLiveLevels(syntheticLevels(barCount, phase));
    }, 110);
    return () => window.clearInterval(id);
  }, [currentState, levelsProp, hasLiveAnalyser, barCount, m.reduced]);

  // Auto-return from uncontrolled "done" back to "idle"
  useEffect(() => {
    if (isControlled || currentState !== "done" || doneDurationMs <= 0) return;
    doneTimerRef.current = window.setTimeout(() => {
      setInnerState("idle");
      onStateChange?.("idle");
    }, doneDurationMs);
    return () => {
      if (doneTimerRef.current !== null) {
        window.clearTimeout(doneTimerRef.current);
        doneTimerRef.current = null;
      }
    };
  }, [currentState, isControlled, doneDurationMs, onStateChange]);

  const startLiveCapture = useCallback(async () => {
    if (acquiringRef.current) return;
    if (typeof window === "undefined" || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      const error = new Error("Microphone capture is unavailable in this environment.");
      onErrorRef.current?.(error);
      setState("idle");
      return;
    }

    wantedRef.current = true;
    acquiringRef.current = true;
    cancelledRef.current = false;
    startedAtRef.current = Date.now();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      acquiringRef.current = false;
      if (!wantedRef.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      streamRef.current = stream;

      // Setup Web Audio analyser if supported
      const AudioCtx =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          analyser.smoothingTimeConstant = 0.72;
          source.connect(analyser);
          audioContextRef.current = ctx;
          analyserRef.current = analyser;
          setHasLiveAnalyser(true);

          const bins = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            if (!analyserRef.current || !wantedRef.current) return;
            analyserRef.current.getByteFrequencyData(bins);
            const sampled = Array.from({ length: barCount }, (_, i) => {
              const binIndex = Math.min(bins.length - 1, Math.floor((i * bins.length) / barCount));
              return (bins[binIndex] ?? 0) / 255;
            });
            setLiveLevels(sampled);
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        } catch {
          // Fall back silently to synthetic animation while MediaRecorder still records
        }
      }

      // Setup MediaRecorder if supported
      if ("MediaRecorder" in window) {
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.addEventListener("dataavailable", (event: BlobEvent) => {
          if (event.data.size > 0) chunksRef.current.push(event.data);
        });
        recorder.addEventListener("stop", () => {
          const duration = Math.max(0, Date.now() - startedAtRef.current);
          const wasCancelled = cancelledRef.current;
          const mimeType = recorder.mimeType || "audio/webm";
          const blob = new Blob(chunksRef.current, { type: mimeType });
          chunksRef.current = [];
          mediaRecorderRef.current = null;
          teardownAudio();

          if (wasCancelled) return;
          const handler = onAudioRecordedRef.current;
          if (handler && blob.size > 0) {
            setState("processing");
            void Promise.resolve(handler(blob, duration))
              .then((result) => {
                if (typeof result === "string" && result.length > 0) {
                  onTranscriptRef.current?.(result);
                }
                setState("done");
              })
              .catch((err: unknown) => {
                onErrorRef.current?.(err instanceof Error ? err : new Error(String(err)));
                setState("idle");
              });
          } else {
            setState("done");
          }
        });
        mediaRecorderRef.current = recorder;
        recorder.start();
      }
    } catch (err: unknown) {
      acquiringRef.current = false;
      wantedRef.current = false;
      teardownAudio();
      onErrorRef.current?.(err instanceof Error ? err : new Error(String(err)));
      setState("idle");
    }
  }, [barCount, setState, teardownAudio]);

  const handleStart = useCallback(() => {
    if (disabled) return;
    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
    onStart?.();
    setState("listening");
    if (!isControlled && mode === "live") {
      void startLiveCapture();
    }
  }, [disabled, isControlled, mode, onStart, setState, startLiveCapture]);

  const handleCancel = useCallback(() => {
    cancelledRef.current = true;
    wantedRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore recorder stop race
      }
    }
    teardownAudio();
    onCancel?.();
    setState("idle");
  }, [onCancel, setState, teardownAudio]);

  const handleStop = useCallback(() => {
    cancelledRef.current = false;
    wantedRef.current = false;
    const duration = elapsedMs;
    onStop?.(duration);
    if (!isControlled && mode === "live" && mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
      return;
    }
    teardownAudio();
    if (!isControlled) {
      setState("done");
    } else {
      onStateChange?.("processing");
    }
  }, [elapsedMs, isControlled, mode, onStateChange, onStop, setState, teardownAudio]);

  const resolvedLevels = useMemo(
    () => (levelsProp !== undefined ? normalizeLevels(levelsProp, barCount) : normalizeLevels(liveLevels, barCount)),
    [levelsProp, liveLevels, barCount],
  );

  const showTranscriptChip = Boolean(transcript) && currentState !== "idle";
  const surfaceClasses =
    variant === "floating"
      ? "bg-surface-floating shadow-floating surface-floating"
      : "bg-surface-raised shadow-raised surface-raised";

  return (
    <div
      role="region"
      aria-label={labels.region}
      data-slot="voice-pill"
      data-state={currentState}
      data-variant={variant}
      data-size={size}
      className={cn("relative inline-flex flex-col items-center gap-2", className)}
      {...props}
    >
      <AnimatePresence>
        {showTranscriptChip && (
          <motion.div
            key="transcript-chip"
            data-slot="voice-pill-transcript"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: m.distance * 0.75, scale: m.scaleEnter }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: m.distance * 0.5, scale: m.scaleEnter }}
            transition={m.transition.enter}
            className={cn(
              "flex max-w-[min(20rem,calc(100vw-2rem))] items-center gap-2 rounded-pill border border-line bg-surface-floating px-3 py-1 text-foreground text-xs shadow-floating surface-floating",
              fx === "glass" && effectClass("glass"),
            )}
          >
            <span
              aria-hidden
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                currentState === "listening" && "animate-pulse bg-destructive motion-reduced:animate-none",
                currentState === "processing" && "bg-warning",
                currentState === "done" && "bg-success",
              )}
            />
            <span className="truncate">{transcript}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        layout={!m.reduced}
        transition={m.spring.snappy}
        data-slot="voice-pill-capsule"
        {...effectProps(effect)}
        className={cn(
          "inline-flex items-center overflow-hidden rounded-pill border border-line text-foreground",
          surfaceClasses,
          effectClass(fx),
          size === "sm" ? "h-9 px-1" : "h-11 px-1.5",
          currentState === "listening" && "border-line-strong",
          disabled && "opacity-50",
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {currentState === "idle" && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: m.scaleEnter }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.scaleEnter }}
              transition={m.transition.fast}
              className="inline-flex items-center"
            >
              <Button
                type="button"
                variant="ghost"
                size={idleLabel ? (size === "sm" ? "xs" : "sm") : size === "sm" ? "icon-xs" : "icon-sm"}
                disabled={disabled}
                aria-label={labels.start}
                title={labels.start}
                data-slot="voice-pill-trigger"
                className={cn(
                  "rounded-pill text-foreground hover:bg-accent/70",
                  idleLabel && (size === "sm" ? "h-7 px-2.5" : "h-8 px-3"),
                )}
                onClick={handleStart}
              >
                <MicIcon className="size-4" />
                {idleLabel && <span>{idleLabel}</span>}
              </Button>
            </motion.div>
          )}

          {currentState === "listening" && (
            <motion.div
              key="listening"
              initial={{ opacity: 0, scale: m.scaleEnter }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.scaleEnter }}
              transition={m.transition.enter}
              className="inline-flex items-center gap-2.5 pr-0.5 pl-0.5"
            >
              <Button
                type="button"
                variant="ghost"
                size={size === "sm" ? "icon-xs" : "icon-sm"}
                aria-label={labels.cancel}
                title={labels.cancel}
                data-slot="voice-pill-cancel"
                className="rounded-full text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:size-9"
                onClick={handleCancel}
              >
                <XIcon className="size-3.5" />
              </Button>

              <div className="flex items-center gap-2">
                <span
                  role="status"
                  aria-label={labels.listening}
                  className="size-2 shrink-0 animate-pulse rounded-full bg-destructive motion-reduced:animate-none"
                />
                <VoicePillEqualizer levels={resolvedLevels} active size={size} effect={fx} />
                <span
                  data-slot="voice-pill-timer"
                  className="min-w-[3.1rem] text-right font-mono text-muted-foreground text-xs tabular-nums"
                >
                  {formatVoiceDuration(elapsedMs)}
                </span>
              </div>

              <Button
                type="button"
                variant="default"
                size={size === "sm" ? "icon-xs" : "icon-sm"}
                aria-label={labels.stop}
                title={labels.stop}
                data-slot="voice-pill-stop"
                className="rounded-full pointer-coarse:size-9"
                onClick={handleStop}
              >
                {submitIcon ?? <ArrowUpIcon className="size-3.5" />}
              </Button>
            </motion.div>
          )}

          {currentState === "processing" && (
            <motion.div
              key="processing"
              initial={{ opacity: 0, scale: m.scaleEnter }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.scaleEnter }}
              transition={m.transition.fast}
              role="status"
              aria-live="polite"
              data-slot="voice-pill-processing"
              className="inline-flex items-center gap-2 px-3 text-muted-foreground text-xs"
            >
              <Spinner className="size-3.5" />
              <span className="font-medium text-foreground">{labels.processing}</span>
            </motion.div>
          )}

          {currentState === "done" && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: m.scaleEnter }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.scaleEnter }}
              transition={m.transition.fast}
              role="status"
              aria-live="polite"
              data-slot="voice-pill-done"
              className="inline-flex items-center gap-1.5 px-3 text-xs"
            >
              <CheckIcon className="size-3.5 text-success" />
              <span className="font-medium text-foreground">{labels.done}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export { VoicePill, VoicePillEqualizer };
