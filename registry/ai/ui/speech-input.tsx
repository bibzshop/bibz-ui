"use client";

/**
 * Speech input — a mic button for dictation. Uses the browser's SpeechRecognition
 * when there is one; with `onAudioRecorded` it records the clip and hands it to your
 * transcriber instead; with `onLiveDictation` words stream in while the user talks.
 * Props: `onTranscriptionChange(text)`, `onAudioRecorded(blob) => Promise<text>`,
 * `onLiveDictation`, `onPartialTranscription`, `preferServerTranscription`, `lang`.
 */
import type { ComponentProps } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { Spinner } from "@/registry/base/ui/spinner";
import { MicIcon, SquareIcon } from "@/registry/core/lib/icons";
import { cn, useActiveEffect } from "@/registry/core/lib/utils";

/** A realtime transcription session over the recording stream. */
export interface LiveDictation {
  /** Ends the session and resolves with the final text (`null`: fall back to the clip). */
  finish(): Promise<string | null>;
  cancel(): void;
}

/** Opens a live session for a stream; `onPartial` receives the whole text heard so far. */
export type LiveDictationStarter = (stream: MediaStream, onPartial: (text: string) => void) => Promise<LiveDictation>;

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => void) | null;
  onend: ((this: SpeechRecognition, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null;
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

type SpeechInputMode = "speech-recognition" | "media-recorder" | "none";

export type SpeechInputProps = ComponentProps<typeof Button> & {
  onTranscriptionChange?: (text: string) => void;
  /**
   * Called with the recorded clip when the component runs in `media-recorder`
   * mode — the path that reaches your transcription service. Return the
   * transcript; it is forwarded to `onTranscriptionChange`.
   */
  onAudioRecorded?: (audioBlob: Blob) => Promise<string>;
  /**
   * Realtime dictation: while recording, the words stream to
   * `onPartialTranscription` as they are heard, and the final text replaces the upload.
   * The recorder keeps running underneath — a live session that is unavailable or
   * fails falls back to `onAudioRecorded` with the same clip.
   */
  onLiveDictation?: LiveDictationStarter;
  /** The running transcript of a live dictation (the whole text so far, not a delta). */
  onPartialTranscription?: (text: string) => void;
  /**
   * Prefer recording + `onAudioRecorded` over the browser's built-in
   * SpeechRecognition, even where the latter exists.
   *
   * Default `true` whenever `onAudioRecorded` is given, and that default is the
   * point: Chrome's `webkitSpeechRecognition` ships audio to Google's own
   * recognizer, not to your model. A caller that wires a transcriber wants ITS
   * model. Pass `false` to opt back into browser recognition (no round-trip, no
   * cost, interim results).
   */
  preferServerTranscription?: boolean;
  lang?: string;
  startLabel?: string;
  stopLabel?: string;
};

export const detectSpeechInputMode = (
  opts: { hasTranscriber?: boolean; preferServer?: boolean } = {},
): SpeechInputMode => {
  if (typeof window === "undefined") {
    return "none";
  }

  const canRecord = "MediaRecorder" in window && "mediaDevices" in navigator;
  const preferServer = opts.preferServer ?? opts.hasTranscriber ?? false;

  if (opts.hasTranscriber && preferServer && canRecord) {
    return "media-recorder";
  }

  if ("SpeechRecognition" in window || "webkitSpeechRecognition" in window) {
    return "speech-recognition";
  }

  if (canRecord) {
    return "media-recorder";
  }

  return "none";
};

export const SpeechInput = ({
  className,
  onTranscriptionChange,
  onAudioRecorded,
  onLiveDictation,
  onPartialTranscription,
  preferServerTranscription,
  lang = "en-US",
  startLabel = "Start dictation",
  stopLabel = "Stop dictation",
  ...props
}: SpeechInputProps) => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  // Resolved once on mount: the browser's capabilities do not change mid-session,
  // and re-resolving would tear down a live recognizer.
  const [mode] = useState<SpeechInputMode>(() =>
    detectSpeechInputMode({
      hasTranscriber: onAudioRecorded !== undefined,
      ...(preferServerTranscription !== undefined ? { preferServer: preferServerTranscription } : {}),
    }),
  );
  const [isRecognitionReady, setIsRecognitionReady] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // `getUserMedia` resolves after the permission prompt. A stop or an unmount in
  // between found no recorder to stop, then the stream arrived and was never
  // released — the browser kept the microphone after the user turned it off.
  // `wantedRef` is checked when the stream arrives; `acquiringRef` keeps a second
  // click from opening a second stream (the first one leaked the same way).
  const wantedRef = useRef(false);
  const acquiringRef = useRef(false);
  const audioChunksRef = useRef<Blob[]>([]);
  const onTranscriptionChangeRef = useRef<SpeechInputProps["onTranscriptionChange"]>(onTranscriptionChange);
  const onAudioRecordedRef = useRef<SpeechInputProps["onAudioRecorded"]>(onAudioRecorded);
  const onLiveDictationRef = useRef(onLiveDictation);
  const onPartialRef = useRef(onPartialTranscription);
  /** The live session of this recording, once minted (null = buffered only). */
  const liveRef = useRef<Promise<LiveDictation | null> | null>(null);

  // Keep refs in sync
  onTranscriptionChangeRef.current = onTranscriptionChange;
  onAudioRecordedRef.current = onAudioRecorded;
  onLiveDictationRef.current = onLiveDictation;
  onPartialRef.current = onPartialTranscription;

  // Initialize Speech Recognition when mode is speech-recognition
  useEffect(() => {
    if (mode !== "speech-recognition") {
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const speechRecognition = new SpeechRecognition();

    speechRecognition.continuous = true;
    speechRecognition.interimResults = true;
    speechRecognition.lang = lang;

    const handleStart = () => {
      setIsListening(true);
    };

    const handleEnd = () => {
      setIsListening(false);
    };

    const handleResult = (event: Event) => {
      const speechEvent = event as SpeechRecognitionEvent;
      let finalTranscript = "";

      for (let i = speechEvent.resultIndex; i < speechEvent.results.length; i += 1) {
        const result = speechEvent.results[i];
        if (result?.isFinal) {
          finalTranscript += result[0]?.transcript ?? "";
        }
      }

      if (finalTranscript) {
        onTranscriptionChangeRef.current?.(finalTranscript);
      }
    };

    const handleError = () => {
      setIsListening(false);
    };

    speechRecognition.addEventListener("start", handleStart);
    speechRecognition.addEventListener("end", handleEnd);
    speechRecognition.addEventListener("result", handleResult);
    speechRecognition.addEventListener("error", handleError);

    recognitionRef.current = speechRecognition;
    setIsRecognitionReady(true);

    return () => {
      speechRecognition.removeEventListener("start", handleStart);
      speechRecognition.removeEventListener("end", handleEnd);
      speechRecognition.removeEventListener("result", handleResult);
      speechRecognition.removeEventListener("error", handleError);
      speechRecognition.stop();
      recognitionRef.current = null;
      setIsRecognitionReady(false);
    };
  }, [mode, lang]);

  // Cleanup MediaRecorder and stream on unmount
  useEffect(
    () => () => {
      wantedRef.current = false;
      void liveRef.current?.then((live) => live?.cancel());
      liveRef.current = null;
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
      }
    },
    [],
  );

  // Start MediaRecorder recording
  const startMediaRecorder = useCallback(async () => {
    if (!onAudioRecordedRef.current || acquiringRef.current) {
      return;
    }
    wantedRef.current = true;
    acquiringRef.current = true;
    // Listening from the click, not from the permission answer: a second click
    // during the prompt then reads as "stop", which is what the user means.
    setIsListening(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      acquiringRef.current = false;
      if (!wantedRef.current) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }
      streamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      const startLive = onLiveDictationRef.current;
      const live = startLive ? startLive(stream, (text) => onPartialRef.current?.(text)).catch(() => null) : null;
      liveRef.current = live;

      const handleDataAvailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      const handleStop = async () => {
        // The live text, when there is one, IS the transcript: no upload. Finished
        // before the tracks stop, so the last words still reach the socket.
        if (live) {
          setIsProcessing(true);
          const session = await live;
          const said = session ? await session.finish() : null;
          liveRef.current = null;
          if (said !== null) {
            for (const track of stream.getTracks()) {
              track.stop();
            }
            streamRef.current = null;
            setIsProcessing(false);
            // Even empty: it closes the dictation the partials opened.
            onTranscriptionChangeRef.current?.(said);
            return;
          }
          setIsProcessing(false);
        }
        for (const track of stream.getTracks()) {
          track.stop();
        }
        streamRef.current = null;

        // Tag the blob with what the recorder ACTUALLY produced. Hardcoding
        // "audio/webm" mislabels Safari's mp4 output, and the container name is
        // what the transcription service dispatches on.
        const audioBlob = new Blob(audioChunksRef.current, {
          type: mediaRecorder.mimeType || "audio/webm",
        });

        if (audioBlob.size > 0 && onAudioRecordedRef.current) {
          setIsProcessing(true);
          try {
            const transcript = await onAudioRecordedRef.current(audioBlob);
            if (transcript) {
              onTranscriptionChangeRef.current?.(transcript);
            }
          } catch {
            // Error handling delegated to the onAudioRecorded caller
          } finally {
            setIsProcessing(false);
          }
        }
      };

      const handleError = () => {
        setIsListening(false);
        void live?.then((session) => session?.cancel());
        for (const track of stream.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      };

      mediaRecorder.addEventListener("dataavailable", handleDataAvailable);
      mediaRecorder.addEventListener("stop", () => {
        void handleStop();
      });
      mediaRecorder.addEventListener("error", handleError);

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
    } catch {
      acquiringRef.current = false;
      setIsListening(false);
    }
  }, []);

  // Stop MediaRecorder recording
  const stopMediaRecorder = useCallback(() => {
    wantedRef.current = false;
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (mode === "speech-recognition" && recognitionRef.current) {
      if (isListening) {
        recognitionRef.current.stop();
      } else {
        recognitionRef.current.start();
      }
    } else if (mode === "media-recorder") {
      if (isListening) {
        stopMediaRecorder();
      } else {
        void startMediaRecorder();
      }
    }
  }, [mode, isListening, startMediaRecorder, stopMediaRecorder]);

  // Determine if button should be disabled
  const isDisabled =
    mode === "none" ||
    (mode === "speech-recognition" && !isRecognitionReady) ||
    (mode === "media-recorder" && !onAudioRecorded) ||
    isProcessing;

  const fx = useActiveEffect();
  const trame = fx === "dot" ? "trame-dot" : fx === "dither" ? "dither-mask-50" : "";

  return (
    <div data-slot="speech-input" className="relative inline-flex shrink-0 items-center justify-center">
      {/* A soft ring breathes while it listens (a trame under `dot` and `dither`). */}
      {isListening ? (
        <span
          aria-hidden
          className={cn(
            "absolute -inset-1 animate-ping rounded-full bg-destructive/25 [animation-duration:1.8s] motion-reduced:hidden",
            trame && cn(trame, "bg-destructive/60"),
          )}
        />
      ) : null}

      {/* Main record button */}
      <Button
        className={cn(
          "relative z-10 rounded-full transition-[background-color,color,scale] duration-base ease-standard active:scale-95",
          // `icon-sm` is the composer's size: the toolbar's 32px, 40px under a coarse pointer.
          props.size === "icon-sm" && "size-8 pointer-coarse:size-10",
          isListening
            ? "bg-destructive text-destructive-foreground hover:bg-destructive/85 hover:text-destructive-foreground"
            : // Idle used to be a filled primary circle, which read as the
              // composer's main action and out-shouted the send button sitting
              // beside it. Toned down here rather than via a caller `className`,
              // because that would land after the `bg-destructive` above and
              // silently kill the recording state too.
              "bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
          className,
        )}
        disabled={isDisabled}
        onClick={toggleListening}
        aria-label={isListening ? stopLabel : startLabel}
        aria-pressed={isListening}
        title={isListening ? stopLabel : startLabel}
        {...props}
      >
        {isProcessing && <Spinner />}
        {!isProcessing && isListening && <SquareIcon className="size-3 fill-current" />}
        {!(isProcessing || isListening) && <MicIcon className="size-4" />}
      </Button>
    </div>
  );
};
