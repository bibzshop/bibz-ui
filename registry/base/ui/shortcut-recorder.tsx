"use client";

/**
 * ShortcutRecorder — click, then press keys to record a chord. Esc cancels,
 * Backspace or Delete clears. Labels follow the platform (⌘ on macOS, Ctrl
 * elsewhere) through `KeyChord` from `kbd`. The value is a chord string:
 * `Mod+Shift+KeyK` (`Mod` is ⌘ on a Mac and Ctrl elsewhere, so a stored chord
 * travels between platforms); two steps are split by a space.
 *
 * Props: `value` / `defaultValue` / `onValueChange` (`""` is no shortcut),
 * `defaultChord` (shows a reset button when the value differs), `steps` (1 or
 * 2: a second key pressed within `stepTimeout` ms joins the chord),
 * `requireModifier` (refuse a step without Ctrl or ⌘, except F1–F12),
 * `validate(chord)` (return a message to refuse it), `conflict` (a message
 * slot under the field, e.g. "Already used by Search"), `recording` /
 * `onRecordingChange`, `platform`, `labels`, `disabled`.
 *
 * Parts: ShortcutRecorder, ShortcutRecorderTrigger, ShortcutRecorderClear,
 * ShortcutRecorderReset, ShortcutRecorderMessage, `useShortcutRecorder()`;
 * `chordFromEvent(event, platform)`.
 *
 *   <ShortcutRecorder value={keys.search} onValueChange={(k) => bind("search", k)} conflict={clashOf(keys.search)} />
 *
 * From Maestro (`shortcuts/use-shortcut-recorder.ts`: capture on the window in
 * the capture phase, Esc and Backspace; `shortcut-row.tsx`, `conflict-panel.tsx`,
 * `commands/chords.ts` for the chord format). The keybindings API, scopes,
 * layout map and i18n are left out: the conflict is a slot the app fills.
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { type FieldStateProps, fieldHeight, fieldTrigger } from "@/registry/base/lib/field-styles";
import { IconButton } from "@/registry/base/ui/icon-button";
import { detectPlatform, type KbdPlatform, KeyChord } from "@/registry/base/ui/kbd";
import { RotateCcw, TriangleAlert, X } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const MODIFIER_CODES = new Set([
  "ControlLeft",
  "ControlRight",
  "AltLeft",
  "AltRight",
  "ShiftLeft",
  "ShiftRight",
  "MetaLeft",
  "MetaRight",
  "OSLeft",
  "OSRight",
  "CapsLock",
  "Fn",
  "FnLock",
]);

type StepEvent = Pick<KeyboardEvent, "code" | "key" | "ctrlKey" | "altKey" | "shiftKey" | "metaKey">;

/**
 * One step of a chord from a key event; `undefined` for a modifier alone. A
 * letter is read from `key` (so ⌘Z is ⌘Z on AZERTY too), anything else from `code`.
 */
function chordFromEvent(event: StepEvent, platform: KbdPlatform = detectPlatform()): string | undefined {
  if (!event.code || event.code === "Unidentified" || MODIFIER_CODES.has(event.code)) return undefined;
  const mac = platform === "mac";
  const code = event.key.length === 1 && /^[a-z]$/i.test(event.key) ? `Key${event.key.toUpperCase()}` : event.code;
  const parts: string[] = [];
  const primary = mac ? event.metaKey : event.ctrlKey;
  if (mac ? event.ctrlKey : false) parts.push("Ctrl");
  if (event.altKey) parts.push("Alt");
  if (event.shiftKey) parts.push("Shift");
  if (!mac && event.metaKey) parts.push("Meta");
  if (primary) parts.push("Mod");
  parts.push(code);
  return parts.join("+");
}

const FUNCTION_KEY = /\+?F([1-9]|1[0-2])$/;
const hasPrimary = (step: string) => /(^|\+)(Mod|Ctrl|Meta)\+/.test(step);

const DEFAULT_LABELS = {
  empty: "No shortcut",
  record: "Record a shortcut",
  change: "Change shortcut",
  recording: "Press keys…",
  hint: "Press the new shortcut. Esc cancels, Backspace clears.",
  needsModifier: "Add Ctrl or ⌘ (F1–F12 work alone).",
  clear: "Clear shortcut",
  reset: "Reset to default",
};
export type ShortcutRecorderLabels = Omit<typeof DEFAULT_LABELS, "change"> & {
  /** Read after the keycaps; a function receives the chord (`Mod+Shift+KeyK`). */
  change: string | ((chord: string) => string);
};

export interface ShortcutRecorderProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange" | keyof FieldStateProps>,
    FieldStateProps {
  value?: string;
  defaultValue?: string;
  onValueChange?(chord: string): void;
  defaultChord?: string;
  steps?: 1 | 2;
  stepTimeout?: number;
  requireModifier?: boolean;
  validate?(chord: string): string | undefined | null;
  conflict?: React.ReactNode;
  recording?: boolean;
  onRecordingChange?(recording: boolean): void;
  platform?: KbdPlatform;
  labels?: Partial<ShortcutRecorderLabels>;
  disabled?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

interface ShortcutRecorderContextValue {
  chord: string;
  setChord(chord: string): void;
  recording: boolean;
  setRecording(recording: boolean): void;
  partial: string;
  refusal: string | null;
  platform: KbdPlatform;
  labels: ShortcutRecorderLabels;
  messageId: string;
  props: ShortcutRecorderProps;
}

const ShortcutRecorderContext = React.createContext<ShortcutRecorderContextValue | null>(null);

function useShortcutRecorder() {
  const context = React.useContext(ShortcutRecorderContext);
  if (!context) throw new Error("ShortcutRecorder parts must be inside <ShortcutRecorder>.");
  return context;
}

function ShortcutRecorder(props: ShortcutRecorderProps) {
  const {
    value,
    defaultValue = "",
    onValueChange,
    steps = 1,
    stepTimeout = 1200,
    requireModifier = false,
    validate,
    recording: recordingProp,
    onRecordingChange,
    platform: platformProp,
    labels: labelsProp,
    className,
    children,
    // Consumed by the parts.
    defaultChord: _defaultChord,
    conflict: _conflict,
    disabled: _disabled,
    effect: _effect,
    size: _size,
    "aria-invalid": _invalid,
    "aria-describedby": _describedBy,
    ...rest
  } = props;
  const [chord, setChord] = useControllableState({ value, defaultValue, onChange: onValueChange });
  const [recording, setRecordingState] = useControllableState({
    value: recordingProp,
    defaultValue: false,
    onChange: onRecordingChange,
  });
  const [partial, setPartial] = React.useState("");
  const [refusal, setRefusal] = React.useState<string | null>(null);
  const [platform, setPlatform] = React.useState<KbdPlatform>(platformProp ?? "other");
  React.useEffect(() => setPlatform(platformProp ?? detectPlatform()), [platformProp]);
  const labels: ShortcutRecorderLabels = { ...DEFAULT_LABELS, ...labelsProp };
  const root = React.useRef<HTMLDivElement>(null);
  const messageId = React.useId();

  const setRecording = (next: boolean) => {
    setPartial("");
    if (next) setRefusal(null);
    setRecordingState(next && !props.disabled);
  };

  // The latest decisions, read by the window listener without re-subscribing.
  const latest = React.useRef({ partial, steps, stepTimeout, requireModifier, validate, platform, labels, setChord });
  latest.current = { partial, steps, stepTimeout, requireModifier, validate, platform, labels, setChord };

  React.useEffect(() => {
    if (!recording) return;
    const target = root.current?.ownerDocument.defaultView;
    if (!target) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const commit = (next: string) => {
      clearTimeout(timer);
      const l = latest.current;
      const invalid = l.validate?.(next);
      if (invalid) {
        setRefusal(invalid);
        setPartial("");
        return;
      }
      setRefusal(null);
      setPartial("");
      l.setChord(next);
      setRecordingState(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return;
      const l = latest.current;
      const step = chordFromEvent(event, l.platform);
      if (step === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      if (step === "Escape" && !l.partial) {
        setRecordingState(false);
        return;
      }
      if ((step === "Backspace" || step === "Delete") && !l.partial) {
        commit("");
        return;
      }
      if (l.requireModifier && !hasPrimary(step) && !FUNCTION_KEY.test(step)) {
        setRefusal(l.labels.needsModifier);
        return;
      }
      if (l.steps === 2 && !l.partial) {
        setPartial(step);
        clearTimeout(timer);
        timer = setTimeout(() => commit(step), l.stepTimeout);
        return;
      }
      commit(l.partial ? `${l.partial} ${step}` : step);
    };
    target.addEventListener("keydown", onKeyDown, true);
    return () => {
      clearTimeout(timer);
      target.removeEventListener("keydown", onKeyDown, true);
    };
  }, [recording, setRecordingState]);

  return (
    <ShortcutRecorderContext.Provider
      value={{ chord, setChord, recording, setRecording, partial, refusal, platform, labels, messageId, props }}
    >
      <div
        ref={root}
        data-slot="shortcut-recorder"
        data-recording={recording || undefined}
        className={cn("inline-grid gap-1.5", className)}
        {...rest}
      >
        {children ?? (
          <>
            <div className="flex items-center gap-1">
              <ShortcutRecorderTrigger />
              <ShortcutRecorderClear />
              <ShortcutRecorderReset />
            </div>
            <ShortcutRecorderMessage />
          </>
        )}
      </div>
    </ShortcutRecorderContext.Provider>
  );
}

/** The field: the chord in keycaps, or "Press keys…" while recording. */
function ShortcutRecorderTrigger({ className, onClick, onBlur, ...props }: React.ComponentProps<"button">) {
  const {
    chord,
    recording,
    setRecording,
    partial,
    platform,
    labels,
    messageId,
    refusal,
    props: root,
  } = useShortcutRecorder();
  const shown = partial || chord;
  // The keys land when they are caught, not when the page loads.
  const live = React.useRef(false);
  if (recording) live.current = true;
  const change = typeof labels.change === "function" ? labels.change(shown) : labels.change;
  return (
    <button
      type="button"
      data-slot="shortcut-recorder-trigger"
      data-recording={recording || undefined}
      aria-pressed={recording}
      aria-describedby={
        [recording || refusal || root.conflict ? messageId : undefined, root["aria-describedby"]]
          .filter(Boolean)
          .join(" ") || undefined
      }
      aria-invalid={refusal ? true : root["aria-invalid"]}
      data-field=""
      data-size={root.size ?? "default"}
      disabled={root.disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setRecording(!recording);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (recording) setRecording(false);
      }}
      {...effectProps(root.effect)}
      className={cn(
        fieldTrigger,
        fieldHeight[root.size ?? "default"],
        "inline-flex min-w-32 justify-center text-sm data-recording:border-ring data-recording:ring-[3px] data-recording:ring-ring/50",
        effectClass(root.effect),
        className,
      )}
      {...props}
    >
      {recording && !partial ? (
        <span className="inline-flex items-center gap-2 text-muted-foreground">
          <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-primary motion-reduced:animate-none" />
          {labels.recording}
        </span>
      ) : shown ? (
        // Remounted per chord: the keys land as they are caught.
        <KeyChord
          key={shown}
          chord={shown}
          platform={platform}
          className={cn(
            live.current && "animate-in duration-fast ease-enter zoom-in-90 fade-in-0 motion-reduced:animate-none",
          )}
        />
      ) : (
        <span className="text-muted-foreground">{labels.empty}</span>
      )}
      {recording ? null : <span className="sr-only">{shown ? change : labels.record}</span>}
    </button>
  );
}

/** Removes the shortcut; hidden when there is none. */
function ShortcutRecorderClear(props: Omit<React.ComponentProps<typeof IconButton>, "label">) {
  const { chord, setChord, labels, props: root } = useShortcutRecorder();
  if (!chord || root.disabled) return null;
  return (
    <IconButton
      data-slot="shortcut-recorder-clear"
      label={labels.clear}
      size="sm"
      className="text-muted-foreground hover:text-foreground"
      onClick={() => setChord("")}
      {...props}
    >
      <X />
    </IconButton>
  );
}

/** Back to `defaultChord`; shown only when the value differs from it. */
function ShortcutRecorderReset(props: Omit<React.ComponentProps<typeof IconButton>, "label">) {
  const { chord, setChord, labels, props: root } = useShortcutRecorder();
  if (root.defaultChord === undefined || chord === root.defaultChord || root.disabled) return null;
  return (
    <IconButton
      data-slot="shortcut-recorder-reset"
      label={labels.reset}
      size="sm"
      className="text-muted-foreground hover:text-foreground"
      onClick={() => setChord(root.defaultChord ?? "")}
      {...props}
    >
      <RotateCcw />
    </IconButton>
  );
}

/** The hint while recording, a refusal, or the `conflict` slot. */
function ShortcutRecorderMessage({ className, children, ...props }: React.ComponentProps<"div">) {
  const { recording, refusal, labels, messageId, props: root } = useShortcutRecorder();
  const conflict = children ?? root.conflict;
  return (
    <div
      id={messageId}
      data-slot="shortcut-recorder-message"
      aria-live="polite"
      className={cn("text-xs", className)}
      {...props}
    >
      {refusal ? (
        <p className="text-destructive">{refusal}</p>
      ) : recording ? (
        <p className="text-muted-foreground">{labels.hint}</p>
      ) : conflict ? (
        <div
          role="alert"
          data-slot="shortcut-recorder-conflict"
          className="flex items-start gap-2 rounded-(--card-radius) border border-warning/30 bg-warning/15 px-2.5 py-2 text-foreground [&>svg]:mt-px [&>svg]:size-3.5 [&>svg]:shrink-0 [&>svg]:text-warning dark:[&>svg]:text-warning"
        >
          <TriangleAlert aria-hidden />
          <div className="min-w-0 flex-1">{conflict}</div>
        </div>
      ) : null}
    </div>
  );
}

export {
  chordFromEvent,
  ShortcutRecorder,
  ShortcutRecorderClear,
  ShortcutRecorderMessage,
  ShortcutRecorderReset,
  ShortcutRecorderTrigger,
  useShortcutRecorder,
};
