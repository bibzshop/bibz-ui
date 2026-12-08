"use client";

/**
 * Turn actions — what you can do with an answer: copy, listen (when you pass
 * `onSpeak`), and an info popover with what the turn cost (tokens, duration).
 * Always visible under the last turn (`pinned`); under older ones they appear on
 * hover of a `group/turn` ancestor — and stay visible on touch screens and while
 * focused, where there is no hover.
 * Props: `answer`, `meta`, `onSpeak(text, signal)`, `pinned`, `labels`.
 */
import * as React from "react";

import { formatDuration } from "@/registry/ai/ui/activity-thread";
import { MessageAction, MessageActions } from "@/registry/ai/ui/message";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Check, Copy, Info, Square, Volume2 } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

/** What a turn cost. */
export interface TurnMeta {
  readonly usage?: { readonly tokensIn: number; readonly tokensOut: number } | undefined;
  readonly durationMs?: number | undefined;
}

export interface TurnActionsLabels {
  readonly copy: string;
  readonly copied: string;
  readonly copyAnswer: string;
  readonly listen: string;
  readonly stop: string;
  readonly listenAnswer: string;
  readonly stopListening: string;
  readonly details: string;
  readonly tokensIn: string;
  readonly tokensOut: string;
  readonly duration: string;
}

const defaultLabels: TurnActionsLabels = {
  copy: "Copy",
  copied: "Copied",
  copyAnswer: "Copy the answer",
  listen: "Listen",
  stop: "Stop",
  listenAnswer: "Listen to the answer",
  stopListening: "Stop reading",
  details: "Answer details",
  tokensIn: "Tokens sent",
  tokensOut: "Tokens generated",
  duration: "Duration",
};

const fmt = new Intl.NumberFormat("en-US");

const actionClass =
  "size-7 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:size-11 pointer-coarse:-my-2";

export interface TurnActionsProps {
  readonly answer: string;
  readonly meta?: TurnMeta | undefined;
  /** Speak `text`, resolve when playback ends; `signal` aborts it. Absent: no listen action. */
  readonly onSpeak?: ((text: string, signal: AbortSignal) => Promise<void>) | undefined;
  /** The last turn: actions always shown rather than on hover. */
  readonly pinned?: boolean | undefined;
  readonly labels?: Partial<TurnActionsLabels> | undefined;
  readonly className?: string | undefined;
}

export function TurnActions({ answer, meta, onSpeak, pinned = false, labels, className }: TurnActionsProps) {
  const l = { ...defaultLabels, ...labels };
  const [copied, setCopied] = React.useState(false);
  const [speaking, setSpeaking] = React.useState(false);
  const speech = React.useRef<AbortController | null>(null);

  // Leaving the conversation stops the voice — it must not outlive its answer.
  React.useEffect(() => () => speech.current?.abort(), []);

  const copy = () => {
    void navigator.clipboard?.writeText(answer).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => {},
    );
  };

  const speak = async () => {
    if (!onSpeak) return;
    if (speech.current) {
      speech.current.abort();
      return;
    }
    const ctl = new AbortController();
    speech.current = ctl;
    setSpeaking(true);
    try {
      await onSpeak(answer, ctl.signal);
    } catch {
      // The caller reports its own playback errors.
    } finally {
      if (speech.current === ctl) speech.current = null;
      setSpeaking(false);
    }
  };

  const usage = meta?.usage;
  const hasInfo = usage !== undefined || meta?.durationMs !== undefined;

  return (
    <MessageActions
      className={cn(
        "gap-0.5 transition-opacity duration-fast",
        !pinned && "opacity-0 focus-within:opacity-100 group-hover/turn:opacity-100 [@media(hover:none)]:opacity-100",
        // Playing keeps the stop button reachable whatever the hover says.
        speaking && "opacity-100",
        className,
      )}
    >
      <MessageAction label={l.copyAnswer} tooltip={copied ? l.copied : l.copy} onClick={copy} className={actionClass}>
        {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
      </MessageAction>
      {onSpeak ? (
        <MessageAction
          label={speaking ? l.stopListening : l.listenAnswer}
          tooltip={speaking ? l.stop : l.listen}
          onClick={() => void speak()}
          aria-pressed={speaking}
          className={cn(actionClass, speaking && "bg-primary/10 text-primary")}
        >
          {speaking ? <Square className="size-3 fill-current" /> : <Volume2 className="size-3.5" />}
        </MessageAction>
      ) : null}
      {speaking ? (
        <span aria-hidden className="flex h-3 items-end gap-px px-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-0.5 animate-pulse rounded-full bg-primary motion-reduce:animate-none"
              style={{ height: `${6 + i * 3}px`, animationDelay: `${i * 150}ms` }}
            />
          ))}
        </span>
      ) : null}
      {hasInfo ? (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={l.details}
              className={cn(
                actionClass,
                "inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <Info className="size-3.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-56 p-3 text-xs">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
              {usage ? (
                <>
                  <dt className="text-muted-foreground">{l.tokensIn}</dt>
                  <dd className="text-right tabular-nums">{fmt.format(usage.tokensIn)}</dd>
                  <dt className="text-muted-foreground">{l.tokensOut}</dt>
                  <dd className="text-right tabular-nums">{fmt.format(usage.tokensOut)}</dd>
                </>
              ) : null}
              {meta?.durationMs !== undefined ? (
                <>
                  <dt className="text-muted-foreground">{l.duration}</dt>
                  <dd className="text-right tabular-nums">{formatDuration(meta.durationMs)}</dd>
                </>
              ) : null}
            </dl>
          </PopoverContent>
        </Popover>
      ) : null}
    </MessageActions>
  );
}
